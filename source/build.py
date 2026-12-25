"""Build the exhibit with Python 3. No servers or third-party packages.

python3 source/build.py            # hosted page with external assets
python3 source/build.py --offline  # self-contained copy for offline sharing
"""
from argparse import ArgumentParser
from base64 import b64encode
from html import escape
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent

def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def uri(name, mime):
    data = b64encode((ROOT / name).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"

def include(template, values):
    for key, value in values.items():
        marker = "{{" + key + "}}"
        if marker not in template:
            raise ValueError("Unmatched template variable: " + key)
        template = template.replace(marker, value)
    return template

def icon(name):
    return f'<svg aria-hidden="true" class="symbol"><use href="#{name}"/></svg>'

def build(offline=False):
    output = (ROOT.parent / "offline" / "assembly-line-offline.html"
              if offline else ROOT.parent / "index.html")
    asset_root = "" if offline else ROOT.relative_to(output.parent).as_posix() + "/"
    photos = json.loads(read("photos.json"))
    # Photo order determines the reading sequence, never the chapter number.
    ids = [meta["id"] for meta in photos]
    labels = {"opening": "Opening", "henry-ford": "Henry Ford"}
    labels.update({f"chapter-{i}": f"Chapter {i:02}" for i in range(1, 5)})
    sections, progress, menu, sources, strip = [], [], [], [], []
    for i, (key, meta) in enumerate(zip(ids, photos)):
        label = labels[key]
        photo = {k:escape(v) for k,v in meta.items()}
        link = "#" + key
        mark = ' aria-current="step"' if not i else ""
        progress.append(f'<a href="{link}" aria-label="{label}"{mark}><span></span></a>')
        menu.append(f'<a href="{link}"{mark}><span>{label}</span>{icon("arrow-right")}</a>')
        note = f'{label}, {photo["date"]}'
        strip.append(f'<button type="button" aria-label="{note}" data-frame="{i}"><img alt=""></button>')
        sources.append(f'''<article class="record" data-entry="{i}" hidden>
            <p class="record-date">{photo["date"]}</p>
            <h3>{photo["title"]}</h3>
            <p>{photo["byline"]}<br>{photo["holding"]}<br>{photo["record"]}</p>
            <a href="{photo["link"]}" target="_blank" rel="noopener noreferrer">View source{icon("external")}<span class="sr"> for {photo["title"]} (opens in a new tab)</span></a>
          </article>''')
        image_source = (uri("media/"+meta["file"], "image/jpeg")
                        if offline else asset_root + "media/" + meta["file"])
        image = f'<img class="negative" src="{image_source}" alt="{photo["alt"]}" fetchpriority="{"high" if not i else "auto"}" draggable="false">'
        if key == "opening":
            sections.append(read("opening.html").replace("{{image}}", image))
            continue
        next_id = ids[(i+1) % len(ids)]
        if key == "henry-ford":
            sections.append(include(read("henry-ford.html"), {
                "image": image, "id": key, "index": str(i), "label": label,
                "photo_button": icon("expand"), "external": icon("external"),
                "next": next_id, "arrow": icon("arrow-down")
            }))
            continue
        action = {"opening": "Back to beginning", "henry-ford": "Henry Ford"}.get(next_id, "Next chapter")
        direction = "arrow-up" if next_id == "opening" else "arrow-down"
        sections.append(include(read("chapter.html"), {
            "image": image, "id": key, "index":str(i), "number":label.split()[-1],
            "label":label, "next":next_id, "action":action, "arrow":icon(direction),
            "photo_button":icon("expand"),
            "content":read(f"chapters/{key}.html").strip() if (ROOT / "chapters" / f"{key}.html").exists() else ""
        }))
    fonts = ["anton", "barlow-medium", "barlow-semibold"]
    font_sources = ({font: uri(f"type/{font}.ttf", "font/ttf") for font in fonts}
                    if offline else
                    {font: f"{asset_root}type/{font}.ttf" for font in fonts})
    css = include("\n".join(read(name) for name in ("exhibit.css", "responsive.css", "profile.css")), font_sources)
    html = include(read("layout.html"), {
        "styles":css, "icons":read("icons.svg"), "sections":"\n".join(sections),
        "progress":"\n".join(progress), "menu":"\n".join(menu),
        "records":"\n".join(sources), "strip":"\n".join(strip),
        "script":read("exhibit.js"),
        "licenses":"\n\n".join(read("type/"+n+"-OFL.txt") for n in ["anton","barlowcondensed"])
    })
    if "{{" in html:
        raise ValueError("Unresolved template key")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html,encoding="utf-8")
    print(f"{output} ({output.stat().st_size:,} bytes)")

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true",
                        help="write the self-contained copy to offline/assembly-line-offline.html")
    build(offline=parser.parse_args().offline)
