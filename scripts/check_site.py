#!/usr/bin/env python3
"""Check the portable static snapshot without network access or dependencies."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json,re,sys

root=Path(__file__).resolve().parents[1]/"dist"
issues=[]
pages=sorted(root.rglob("index.html"))
class Check(HTMLParser):
    def __init__(self,path):
        super().__init__();self.path=path
    def handle_starttag(self,tag,attrs):
        for key,val in attrs:
            if key not in {"href","src"} or not val or not val.startswith("/") or val.startswith("//"): continue
            url=urlparse(val).path
            target=root/url.lstrip("/")
            if url.endswith("/"): target=target/"index.html"
            if not target.is_file(): issues.append(f"{self.path.relative_to(root)}: missing {val}")
for p in pages:
    content=p.read_text(encoding="utf-8")
    Check(p).feed(content)
    if p!=root/"index.html" and ("/home.css" in content or "/home.js" in content):
        issues.append(f"Home-only asset included on {p.relative_to(root)}")
    if "<meta" not in content or "noindex,nofollow" not in content:
        issues.append(f"Missing demo noindex: {p.relative_to(root)}")
for name in ["styles.css","home.css","app.js","home.js","data.js"]:
    if not (root/name).is_file():issues.append(f"Missing {name}")
for name in ["styles.css","home.css"]:
    for url in re.findall(r"url\(['\"]?(/[^'\")]+)",(root/name).read_text(encoding="utf-8")):
        if not (root/url.lstrip("/")).exists():issues.append(f"{name}: missing {url}")
data_text=(root/"data.js").read_text(encoding="utf-8").strip()
assert data_text.startswith("window.CLUB_DATA=")
data=json.loads(data_text.removeprefix("window.CLUB_DATA=").removesuffix(";"))
for program in data["progs"]:
    if not (root/"programs"/program["id"]/"index.html").is_file():issues.append("Missing program "+program["id"])
    if not (root/"assets"/f"club-{program['pic']:02}.webp").is_file():issues.append("Missing program photo "+program["id"])
for event in data["events"]:
    if not (root/"assets"/f"club-{event['pic']:02}.webp").is_file():issues.append("Missing event photo "+event["id"])
if len(data["progs"])!=9:issues.append("Expected 9 programs in current snapshot")
if len(data["rows"])!=22:issues.append("Expected 22 tariffs in current snapshot")
if len(pages)!=18:issues.append("Expected 18 pages in current snapshot")
if not (root/"assets/katalog.pdf").read_bytes().startswith(b"%PDF-"):issues.append("Invalid PDF catalog")
if issues:
    print("\n".join(issues),file=sys.stderr);sys.exit(1)
print(f"OK: {len(pages)} pages, {len(data['progs'])} programs, {len(data['rows'])} tariffs, links, local assets, isolated home files, PDF.")
