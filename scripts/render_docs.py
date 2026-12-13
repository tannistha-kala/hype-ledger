from pathlib import Path
import subprocess
from html import escape
p=Path(__file__).resolve().parents[1];out=p/"dist/docs";out.mkdir(exist_ok=True)
for f in (p/"docs").glob("*.md"):
    html=subprocess.check_output(["pandoc","--from=gfm","--to=html5",str(f)],text=True)
    import re
    html=re.sub(r'href="([A-Za-z-]+)\.md"',r'href="\1.html"',html)
    title=escape(f.read_text().splitlines()[0].lstrip("# "))
    (out/(f.stem+".html")).write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} · Hype Ledger</title><link rel="stylesheet" href="../style.css"><style>article{{max-width:85ch;margin:30px auto}}article h1{{font-size:clamp(45px,5vw,80px)}}article p{{margin:12px 0}}article table,pre{{display:block;overflow:auto}}article a{{overflow-wrap:anywhere}}</style></head><body><div class="shell"><header><a href="../index.html">Hype Ledger.</a><a style="font:16px Arial;letter-spacing:0" href="../index.html#research">Research desk</a></header><article>{html}</article></div></body></html>')
