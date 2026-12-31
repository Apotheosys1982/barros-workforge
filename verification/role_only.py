"""Offline prepublication screen. Independent visual and semantic review is still required."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
import zipfile

def require(value):
    if not value:
        raise SystemExit("Publication held. Missing or invalid review inputs.")

def normalized(text):
    return ''.join(c for c in unicodedata.normalize("NFKD",text).casefold() if c.isalnum())

root = Path.cwd().resolve()
key = Path(os.environ.get("WF_REVIEW_TERMS","")).resolve()
require(key.is_file() and not key.is_relative_to(root))
words = [normalized(line) for line in key.read_text().splitlines() if line.strip()]
require(len(words)>=5 and all(len(w)>=5 for w in words))
seen = {}
def screen(name,data):
    identity = hashlib.sha256(data).hexdigest()
    label = normalized(name)
    if any(w in label for w in words):
        raise SystemExit("Publication held. Restricted filename.")
    if name.lower().endswith('.xlsx'):
        # Screen decoded worksheet text, metadata and relationships too.
        with zipfile.ZipFile(io.BytesIO(data)) as book:
            require(len(book.namelist()) == len(set(book.namelist())) <= 80)
            require(sum(f.file_size for f in book.infolist()) < 4000000)
            for f in book.infolist():
                require(not Path(f.filename).is_absolute() and '..' not in Path(f.filename).parts)
                require(f.filename.lower().endswith(('.xml','.rels')))
                chunk=book.read(f)
                require(b'TargetMode="External"' not in chunk)
                screen(name+'/'+f.filename,chunk)
    if name.lower().endswith('.zip'):
        # Only locally generated, single-directory teaching kits belong here.
        with zipfile.ZipFile(io.BytesIO(data)) as kit:
            require(len(kit.namelist()) == len(set(kit.namelist())) <= 25)
            require(sum(f.file_size for f in kit.infolist()) < 4000000)
            for f in kit.infolist():
                require(Path(f.filename).name == f.filename and not f.filename.lower().endswith('.zip'))
                screen(name+'/'+f.filename,kit.read(f))
    image = name.lower().endswith((".png",".jpg",".jpeg",".webp"))
    if (identity,image) in seen:
        return
    if image:
        data += subprocess.run(["tesseract","stdin","stdout"],input=data,check=True,
                capture_output=True,env={**os.environ,"OMP_THREAD_LIMIT":"1"}).stdout
    text = data.decode("utf8","ignore")
    value = normalized(text)
    if any(w in value for w in words) or re.search(r'https?://[^/\s]+/(?:share|session|conversation)/[a-zA-Z0-9-]{12,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----',text):
        raise SystemExit("Publication held. Restricted material in "+name)
    seen[identity,image]=True

def inventory(paths):
    result={}
    for f in paths:
        require(f.is_file() and not f.is_symlink() and f.resolve().is_relative_to(root))
        data=f.read_bytes()
        screen(str(f),data)
        result[str(f)]=hashlib.sha256(data).hexdigest()
    return result

def tree(folder):
    require((Path(folder)/'index.html').is_file() or folder!='dist')
    return inventory(sorted(f for f in Path(folder).rglob('*') if not f.is_dir()))

names=subprocess.check_output(['git','ls-files','-z','--cached','--others','--exclude-standard']).decode().split('\0')
sources=inventory([Path(f) for f in names if f])
built=tree('dist')
generated=tree('public')
for f in Path('src').glob('*.local.*'):
    screen(str(f),f.read_bytes())
for archive in sys.argv[1:]:
    with zipfile.ZipFile(archive) as z:
        entries=[f for f in z.infolist() if not f.is_dir()]
        require(len(entries)==len(sources) and {f.filename for f in entries}==set(sources))
        for f in entries:
            require(hashlib.sha256(z.read(f)).hexdigest()==sources[f.filename])
print(json.dumps(dict(source=len(sources),compiled=len(built),generated=len(generated),
    uniqueRasterOCR=sum(img for _,img in seen),matchingArchives=len(sys.argv)-1,
    inventory=hashlib.sha256(json.dumps([sources,built],sort_keys=True).encode()).hexdigest(),
    status="Automated screen only. Independent manual review required.")))
