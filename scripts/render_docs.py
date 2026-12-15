"""Render the published research pages with the same typography as the site."""
from pathlib import Path
import subprocess
from html import escape
import re

p=Path(__file__).resolve().parents[1]
out=p/"dist/docs"
out.mkdir(exist_ok=True)
for f in (p/"docs").glob("*.md"):
    html=subprocess.check_output(["pandoc","--from=gfm","--to=html5",str(f)],text=True)
    html=re.sub(r'href="([A-Za-z-]+)\.md"',r'href="\1.html"',html)
    title=escape(f.read_text().splitlines()[0].lstrip("# "))
    (out/(f.stem+".html")).write_text(f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Hype Ledger</title>
<link rel="icon" href="../media/mark.svg?v=press3">
<link rel="stylesheet" href="../style.css?v=press3">
<link rel="stylesheet" href="../edition.css?v=press3">
</head>
<body>
<div class="shell">
<header class="mast"><a class="logo" href="../index.html"><img width="35" height="29" src="../media/mark.svg?v=press3" alt="">Hype Ledger</a>
<a class="read allresearch" href="../index.html#research">All research</a></header>
<article>{html}</article>
<footer><a class="logo" href="../index.html">Hype Ledger</a><div class="footlinks"><a href="../brief.pdf">Analyst brief (PDF)</a><a href="../index.html#research">Sources &amp; methods</a></div></footer>
</div>
</body>
</html>
""")
