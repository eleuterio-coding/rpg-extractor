"""Dedicated SRD 5.2.1 diagnostic CLI, separate from existing browser adapters."""
import argparse, hashlib, json, re, subprocess, unicodedata, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parent
SOURCE=json.loads((ROOT/"srd-source.json").read_text(encoding="utf-8"))
def canonical(value):
    return json.dumps(value,sort_keys=True,ensure_ascii=True,separators=(",",":"),allow_nan=False).encode("ascii")
def sha(data): return hashlib.sha256(data).hexdigest()
def source_bytes(pdf):
    b=Path(pdf).read_bytes()
    if len(b)!=SOURCE["bytes"] or not b.startswith(b"%PDF-") or sha(b)!=SOURCE["sha256"]:
        raise ValueError("official PDF pin mismatch")
    return b
def layout(pdf,page):
    return subprocess.check_output(["pdftotext","-f",str(page),"-l",str(page),"-layout","-enc","UTF-8",str(pdf),"-"],timeout=60).decode("utf-8")
def normalize(text):
    return unicodedata.normalize("NFKC",text).translate(str.maketrans({"−":"-","–":"-","—":"-","\u00ad":""}))
def parse_modifiers(text):
    if "Ability Modifiers" not in text: raise ValueError("ability table missing")
    out={}
    pattern=r"^\s*(\d+)(?:\s*-\s*(\d+))?\s+([+-]\s*\d+)\s+(\d+)(?:\s*-\s*(\d+))?\s+([+-]\s*\d+)(?:\s|$)"
    for line in normalize(text).splitlines():
        m=re.match(pattern,line)
        if not m: continue
        a,b,c,d,e,f=m.groups()
        for start,end,value in [(a,b,c),(d,e,f)]:
            for score in range(int(start),int(end or start)+1):
                if score in out: raise ValueError("duplicate score")
                out[score]=int(value.replace(" ",""))
    if set(out)!=set(range(1,31)): raise ValueError("incomplete score table")
    return out
def parse_advancement(text):
    if "Character Advancement" not in text: raise ValueError("advancement table missing")
    out={}
    for line in normalize(text).splitlines():
        m=re.match(r"^\s*(\d{1,2})\s+([\d,]+)\s+([+-]\s*\d+)(?:\s|$)",line)
        if not m: continue
        a,x,p=m.groups();level=int(a)
        if level in out: raise ValueError("duplicate level")
        out[level]=(int(x.replace(",","")),int(p.replace(" ","")))
    if set(out)!=set(range(1,21)): raise ValueError("incomplete advancement table")
    return out
def field(key,value,section,page,anchor):
    return {"key":key,"value":value,"locator":{"section":section,"first":page,"last":page,"anchor":anchor}}
def record(id,fields):
    return {"id":id,"category":"regras","language":"en","attribution":SOURCE["attribution"],"change":"structured-adaptation","fields":fields,"dependencies":[]}
def extract_records(pdf):
    p6=layout(pdf,6); p23=layout(pdf,23)
    a=parse_modifiers(p6); b=parse_advancement(p23)
    records=[record("ability-modifiers",[field("title","Ability Modifiers","playing",6,"Ability Modifiers")]+[field(f"score-{i}",a[i],"playing",6,"Ability Modifiers") for i in range(1,31)]),
             record("character-advancement",[field("title","Character Advancement","creation",23,"Character Advancement")]+[field(f"xp-{i}",b[i][0],"creation",23,"Character Advancement") for i in range(1,21)]+[field(f"proficiency-{i}",b[i][1],"creation",23,"Character Advancement") for i in range(1,21)])]
    return {"contract":"hub-srd-candidate/0.1","source":{k:SOURCE[k] for k in ("id","version","publication","system","edition","sha256","license")},"status":"candidate","importAllowed":False,"records":records}
def parse_xml(raw):
    # XML 1.0 cannot represent certain PDF-extracted control codepoints.
    # Preserve original bytes' hash and expose substitutions; no silent repair.
    decoded=raw.decode("utf-8",errors="strict")
    invalid=r"[^\x09\x0a\x0d\x20-\uD7FF\uE000-\uFFFD\U00010000-\U0010FFFF]"
    clean,n=re.subn(invalid,"\ufffd",decoded)
    try:
        return ET.fromstring(clean),n,sha(raw)
    except ET.ParseError as exc:
        row,col=exc.position
        lines=clean.split("\n")
        cp=ord(lines[row-1][col]) if row<=len(lines) and col<len(lines[row-1]) else None
        raise ValueError(f"XML parse failure line={row} col={col} codepoint={cp} replacements={n}") from exc
def inventory(pdf):
    # Poppler text geometry, not semantic or visual review. Preserve all emitted words.
    raw=subprocess.check_output(["pdftotext","-bbox-layout","-enc","UTF-8",str(pdf),"-"],timeout=120)
    root,repairs,raw_hash=parse_xml(raw)
    pages=root.findall(".//{*}page")
    if len(pages)!=SOURCE["pages"]: raise ValueError("page coverage mismatch")
    result=[]
    for i,p in enumerate(pages,1):
        section=next(s["id"] for s in SOURCE["sections"] if s["first"]<=i<=s["last"])
        blocks=[]
        for block in p.findall(".//{*}block"):
            lines=[]
            for line in block.findall("./{*}line"):
                words=[{"text":w.text or "","bbox":[w.attrib[k] for k in ("xMin","yMin","xMax","yMax")]} for w in line.findall("./{*}word")]
                if words: lines.append(words)
            if lines: blocks.append({"id":f"p{i:03}-b{len(blocks)+1:04}","lines":lines})
        result.append({"page":i,"section":section,"width":p.attrib["width"],"height":p.attrib["height"],"blocks":blocks,"visualReview":"pending","semanticReview":"pending"})
    return result,repairs,raw_hash
def export(pdf,out):
    source_bytes(pdf)
    pages,repairs,raw_hash=inventory(pdf); package=extract_records(pdf)
    manifest={"format":"rpg-extractor-srd-diagnostic/0.1","sourceSha256":SOURCE["sha256"],"importAllowed":False,"homologated":False,"inventoryStatus":"text-geometry-only","visualReview":"pending","semanticReview":"pending","attribution":SOURCE["attribution"],"xmlReplacementCount":repairs,"rawBboxSha256":raw_hash,"changes":"Structured adaptation; raw PDF text geometry and two selected tables.","unreviewedScope":"All content outside the two tables and all visual layout completeness remain pending."}
    files={"candidate.json":canonical(package),"inventory.jsonl":b"".join(canonical(p)+b"\n" for p in pages),"diagnostic.json":canonical(manifest)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    out=Path(out)
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):
            info=zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_STORED;z.writestr(info,v)
    counts={"pages":len(pages),"blocks":sum(len(p["blocks"]) for p in pages),"lines":sum(len(b["lines"]) for p in pages for b in p["blocks"]),"words":sum(len(l) for p in pages for b in p["blocks"] for l in b["lines"]),"emptyPages":sum(not p["blocks"] for p in pages),"xmlReplacementCount":repairs,"records":len(package["records"]),"fields":sum(len(r["fields"]) for r in package["records"]),"zipSha256":sha(out.read_bytes()),"importAllowed":False}
    print(json.dumps(counts,sort_keys=True));return counts
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("pdf",type=Path);p.add_argument("out",type=Path);a=p.parse_args();export(a.pdf,a.out)
