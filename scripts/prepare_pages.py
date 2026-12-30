#!/usr/bin/env python3
"""Build a public review copy for GitHub Pages; never expose project documents."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
import argparse, re, shutil

project = Path(__file__).resolve().parents[1]
src = project / "dist"
parser = argparse.ArgumentParser()
parser.add_argument("--base-path", default="")
parser.add_argument("--output", default="_site")
args = parser.parse_args()
base = args.base_path.rstrip("/")
if base and not re.fullmatch(r"/[A-Za-z0-9._-]+(?:/[A-Za-z0-9._-]+)*", base):
    raise SystemExit("Unexpected GitHub Pages base path")
out = (project / args.output).resolve()
if out.parent != project or out.name != "_site":
    raise SystemExit("Output must be the project's _site directory")
if out.exists():
    shutil.rmtree(out)
# Only visitor-facing site output. The private repo's docs, XLSX and demo admin
# are not copied into the published artifact.
shutil.copytree(src, out, ignore=shutil.ignore_patterns("admin", ".git", "*.map"))
shutil.copytree(project / "licenses", out / "font-licenses")
(out / ".nojekyll").touch()
(out / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")

# Root-relative static paths were written for the original site at /. Pages uses
# /<repository>/ on its default domain. Apply the prefix to the output only.
absolute = re.compile(r"""(?P<quote>["'])(?P<path>/(?:assets/|programs/|prices/|events/|team/|gallery/|contacts/|privacy/|admin/|(?:styles|home)\.css(?=["'])|(?:app|data|home)\.js(?=["'])|(?=["'])))""")
for p in sorted(out.rglob("*")):
    if p.suffix.lower() not in {".html", ".css", ".js"} or not p.is_file():
        continue
    text = p.read_text(encoding="utf-8")
    if p.suffix == ".html":
        text = re.sub(r'<a\b[^>]*\bhref="/admin/"[^>]*>.*?</a>', "", text, flags=re.DOTALL)
        # Keep a visible, non-indexed review site; do not collect real leads.
        # The existing private demo warning already tells visitors to use fake data.
    if p.name == "app.js":
        text = text.replace("Посмотреть её можно в демо-CRM.", "Заявка не отправлена в клуб.")
    text = absolute.sub(lambda m: m.group("quote") + base + m.group("path"), text)
    p.write_text(text, encoding="utf-8")

class Links(HTMLParser):
    def __init__(self, path): super().__init__(); self.path = path
    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k not in {"href", "src", "data-photo"} or not v or not v.startswith("/") or v.startswith("//"):
                continue
            url = urlparse(v).path
            if base and not url.startswith(base + "/"):
                raise ValueError(f"{self.path}: unprefixed local URL: {v}")
            rel = url[len(base):].lstrip("/")
            target = out / rel
            if url.endswith("/"):
                target = target / "index.html"
            if not target.is_file():
                raise ValueError(f"{self.path}: missing {v}")

pages = sorted(out.rglob("index.html"))
for p in pages:
    text = p.read_text(encoding="utf-8")
    Links(p).feed(text)
    if "noindex,nofollow" not in text:
        raise ValueError(f"{p}: missing review noindex")
for name in ("source-materials", "docs", "admin", ".git"):
    assert not (out / name).exists(), name
assert not list(out.rglob("*.xlsx"))
assert (out / "index.html").is_file()
print(f"Prepared {len(pages)} visitor-facing pages, base path {base or '/'}.")
