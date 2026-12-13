"""Build a portable snapshot without host configuration or local caches."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
target = root / "dist/hype-ledger-source.zip"
files = [root / name for name in ("README.md", "PROJECT_LOG.md", ".gitignore")]
for folder in ("data", "dist", "docs", "scripts", "tests", "ledger"):
    files.extend((root / folder).rglob("*"))
with ZipFile(target, "w") as archive:
    for path in sorted(files):
        if not path.is_file() or path == target or path.is_symlink():
            continue
        if "__pycache__" in path.parts or path.name.startswith(".") and path.name != ".gitignore":
            continue
        entry = ZipInfo(path.relative_to(root).as_posix())
        archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
