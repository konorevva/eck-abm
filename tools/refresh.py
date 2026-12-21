"""Rebuild site/sw.js after editing the static files in site/."""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'site'
worker = (HERE / 'worker.js').read_text()
digest = hashlib.sha256(worker.encode())
paths = []
for asset in sorted(p for p in OUT.rglob('*') if p.is_file() and p != OUT / 'sw.js' and not any(s.startswith('.') for s in p.relative_to(OUT).parts)):
    path = '/' + asset.relative_to(OUT).as_posix()
    paths.append(path)
    digest.update(path.encode() + b'\0' + hashlib.sha256(asset.read_bytes()).digest())
version = digest.hexdigest()[:16]
(OUT / 'sw.js').write_text(worker.replace('__VERSION__', version).replace('__FILES__', json.dumps(paths)))
print(version, len(paths), 'files', OUT)
