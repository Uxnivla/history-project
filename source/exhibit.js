(() => {
  'use strict';

  const get = (selector, scope = document) => scope.querySelector(selector);
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const panels = all('main .panel');
  const photographs = panels.map(panel => get('.negative', panel));
  const steps = all('#progress a');
  const readOn = get('.profile .read-on');
  const leaveProfile = get('.profile .advance');
  const number = get('#position');
  const menu = get('#menu');
  const toggle = get('#menu-toggle');
  const chapters = all('.index a', menu);
  const credits = get('#credits');
  const records = all('.record', credits);
  const frames = all('.strip button', credits);
  const full = get('#full-photo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canFrame = matchMedia('(min-height: 340px) and (min-width: 310px)');
  const shortChapters = all('.chapter-text').every(element => !element.textContent.trim());
  let active = -1;
  let shown = 0;
  let pending = false;
  let positions = [];
  let previewPhotos = [];

  function currentItem(links, selected, value) {
    links.forEach((el, i) => {
      if (i === selected) el.setAttribute('aria-current', value);
      else el.removeAttribute('aria-current');
    });
  }

  function measure() {
    // The profile always flows in the document, even between full-screen slides.
    document.documentElement.classList.toggle('slides', shortChapters && canFrame.matches);
    positions = panels.map(el => ({top:el.offsetTop, height:el.offsetHeight}));
    queue();
  }

  function paint() {
    pending = false;
    const y = window.scrollY;
    const h = window.innerHeight;
    let current = 0;
    positions.forEach(({top, height}, i) => {
      if (y + h * .5 >= top) current = i;
      const delta = y - top;
      if (delta < -h - 4 || delta > height + 4) return;
      if (panels[i].classList.contains('profile')) {
        panels[i].style.setProperty('--reading-y', delta + 'px');
        const done = delta + h >= height - 2;
        const focus = document.activeElement;
        panels[i].classList.toggle('finished', done);
        if (done && focus === readOn) leaveProfile.focus({preventScroll:true});
        if (!done && focus === leaveProfile) readOn.focus({preventScroll:true});
        return;
      }
      const fraction = Math.max(-1, Math.min(1, delta / h));
      const still = reduced.matches || !shortChapters || !canFrame.matches;
      const zoom = still ? 1 : 1 + Math.abs(fraction) * .095;
      panels[i].style.setProperty('--zoom', zoom.toFixed(4));
      panels[i].style.setProperty('--travel', (still ? 0 : (-fraction*h*.046).toFixed(2)) + 'px');
      panels[i].style.setProperty('--fade', still ? 1 : (1 - Math.abs(fraction)*.25).toFixed(3));
    });
    if (current !== active) {
      active = current;
      panels.forEach((el,i)=>el.classList.toggle('active', i===active));
      number.hidden = active !== 0;
      currentItem(steps, active, 'step');
      currentItem(chapters, active, 'step');
    }
  }

  function queue() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }

  function readPage(direction) {
    // Leave some overlap so lines near either navigation bar remain easy to follow.
    const {top,height} = positions[active];
    const step = Math.min(innerHeight * .7, innerHeight - 180) * direction;
    const y = Math.max(top, Math.min(top + height - innerHeight, scrollY + step));
    window.scrollTo({top:y, behavior:reduced.matches ? 'instant' : 'smooth'});
  }

  readOn.addEventListener('click', () => readPage(1));

  function go(index) {
    const target = panels[index];
    if (!target) return;
    if (menu.open) menu.close();
    const hash = '#' + target.id;
    if (location.hash !== hash) history.pushState(null, '', hash);
    const far = Math.abs(index - active) > 1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start', behavior:(reduced.matches || far) ? 'instant' : 'smooth'});
    queue();
  }

  all('a[href^="#"]').forEach(anchor => {
    const index = panels.findIndex(panel => '#' + panel.id === anchor.hash);
    if (index < 0) return;
    anchor.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      go(index);
    });
  });

  function preview(index) {
    previewPhotos.forEach((image,i) => image.toggleAttribute('data-show', i === index));
  }

  function showMenu() {
    if (!previewPhotos.length) {
      previewPhotos = photographs.map((photo,i) => {
        const img = new Image();
        img.alt = '';
        if (panels[i].classList.contains('profile')) img.className = 'portrait';
        img.src = photo.src;
        get('.menu-art', menu).append(img);
        return img;
      });
    }
    preview(active);
    menu.showModal();
    menu.scrollTop = 0;
    toggle.setAttribute('aria-expanded','true');
  }

  toggle.addEventListener('click', showMenu);
  menu.addEventListener('close', () => toggle.setAttribute('aria-expanded','false'));
  chapters.forEach((link, i) => {
    link.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') preview(i);
    });
    link.addEventListener('focus', () => preview(i));
  });
  get('.index').addEventListener('pointerleave', () => preview(active));
  all('[data-close]').forEach(button => {
    button.addEventListener('click', () => button.closest('dialog').close());
  });

  function view(index) {
    shown = (index + photographs.length) % photographs.length;
    full.src = photographs[shown].src;
    full.alt = photographs[shown].alt;
    records.forEach((record,i) => record.hidden = i !== shown);
    currentItem(frames, shown, 'true');
    if (credits.open && full.animate && !reduced.matches) {
      full.animate([{opacity:.45},{opacity:1}], {duration:230, easing:'ease-out'});
    }
  }

  function gallery(index) {
    if (!frames[0].querySelector('img').hasAttribute('src')) {
      frames.forEach((button,i) => get('img',button).src = photographs[i].src);
    }
    view(index);
    credits.showModal();
    credits.scrollTop = 0;
  }

  get('#credits-toggle').addEventListener('click', () => gallery(active));
  all('.photo-open').forEach(button => {
    button.addEventListener('click', () => gallery(Number(button.dataset.photo)));
  });
  frames.forEach((button,i) => button.addEventListener('click', () => view(i)));
  get('.previous',credits).addEventListener('click', () => view(shown-1));
  get('.next',credits).addEventListener('click', () => view(shown+1));

  let contact;
  const print = get('.print',credits);
  print.addEventListener('touchstart', e => {
    contact = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  print.addEventListener('touchend', e => {
    if (!contact || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - contact.clientX;
    const dy = e.changedTouches[0].clientY - contact.clientY;
    contact = null;
    if (Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.4) view(shown + (dx<0 ? 1 : -1));
  }, {passive:true});

  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
    const key = event.key;
    if (credits.open) {
      if (key === 'ArrowRight' || key === 'ArrowLeft') {
        event.preventDefault();
        view(shown + (key === 'ArrowRight' ? 1 : -1));
        if (frames.includes(document.activeElement)) frames[shown].focus();
      }
      return;
    }
    if (menu.open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        const now = chapters.indexOf(document.activeElement);
        const anchor = now < 0 ? active : (now + (key === 'ArrowDown' ? 1 : -1) + panels.length) % panels.length;
        chapters[anchor].focus();
      }
      return;
    }
    const keys = {Home:0, End:panels.length-1, ArrowRight:active+1, ArrowLeft:active-1};
    const {top,height} = positions[active];
    const tall = height > innerHeight + 2;
    if (!tall || scrollY + innerHeight >= top + height - 2) {
      keys.ArrowDown = keys.PageDown = active + 1;
    }
    if (!tall || scrollY <= top + 2) {
      keys.ArrowUp = keys.PageUp = active - 1;
    }
    if (tall && !(key in keys) && (key === 'PageDown' || key === 'PageUp')) {
      event.preventDefault();
      readPage(key === 'PageDown' ? 1 : -1);
      return;
    }
    if (Object.hasOwn(keys,key) && panels[keys[key]]) {
      event.preventDefault();
      if (!event.repeat) go(keys[key]);
    }
  });

  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',measure);
  window.addEventListener('pageshow',measure);
  reduced.addEventListener('change',queue);
  const observer = new ResizeObserver(measure);
  panels.forEach(el=>observer.observe(el));
  measure();
  paint();
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
})();
