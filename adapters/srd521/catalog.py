"""Provisional document units using independent PDF typography; no semantic completeness."""
import argparse, collections, hashlib, json, math, re, zipfile
from pathlib import Path
import pymupdf
from extract import SOURCE, source_bytes, canonical, sha
from modules import PLAN, get_pages, normalize, source_text
def module_for(page):
    return next(m["id"] for m in PLAN["modules"] if m["first"]<=page<=m["last"])
def red(color):
    r=(color>>16)&255;g=(color>>8)&255;b=color&255
    return r>=70 and r>=g*1.5 and r>=b*1.5 and r-g>=35
def line_rows(page):
    rows=[]
    for b in page.get_text("dict",flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES)["blocks"]:
        for line in b.get("lines",[]):
            spans=[s for s in line["spans"] if s["text"].strip()]
            if not spans: continue
            t=normalize("".join(s["text"] for s in spans))
            if not t:continue
            x0,y0,x1,y1=line["bbox"]
            if not all(math.isfinite(x) for x in line["bbox"]):raise ValueError("nonfinite geometry")
            heading=all(red(s["color"]) for s in spans) and max(s["size"] for s in spans)>=10
            # Exclude recurring statblock labels and attribute labels; titles still heuristic.
            heading=heading and not re.match(r"^(?:AC|HP|CR|Speed|Initiative|STR|DEX|CON|INT|WIS|CHA|Skills|Senses|Languages|Resistances|Immunities|Vulnerabilities)\b",t,re.I)
            col="wide" if x0<page.rect.width*.45 and x1>page.rect.width*.55 else "left" if x0<page.rect.width*.48 else "right"
            rows.append({"text":t,"bbox":[round(x,3) for x in (x0,y0,x1,y1)],"headingSignal":heading,"column":col})
    return rows
def scalar_headers(lines):
    """Only transcribe labelled fields; never fill missing or derive effects."""
    out={}
    for l in lines:
        t=l["text"]
        for key,pattern in [("casting-time",r"^Casting Time:\s*(.+)$"),("range",r"^Range:\s*(.+)$"),("components",r"^Components:\s*(.+)$"),("duration",r"^Duration:\s*(.+)$"),("ac",r"^AC\s+(\d+)\b"),("hp",r"^HP\s+(\d+)\b")]:
            m=re.match(pattern,t,re.I)
            if m:
                if key in out: out[key]=None # ambiguous, never choose
                else: out[key]={"value":int(m[1]) if key in ("ac","hp") else m[1],"bbox":l["bbox"]}
    return {k:v for k,v in out.items() if v is not None}
def catalog(pdf,base,out):
    source_bytes(pdf)
    original,inventory_sha=get_pages(base)
    rows=[];units=[];counts=collections.Counter()
    with pymupdf.open(pdf) as doc:
        if len(doc)!=SOURCE["pages"]:raise ValueError("page count")
        for i in range(4,len(doc)):
            p=doc[i];page=i+1;mod=module_for(page)
            lines=line_rows(p)
            # Keep all text lines, including unassigned. A unit never spans page or column.
            rows.append({"page":page,"module":mod,"lines":lines,"state":"unreviewed"})
            for col in ("wide","left","right"):
                ordered=sorted([(n,l) for n,l in enumerate(lines) if l["column"]==col],key=lambda v:(v[1]["bbox"][1],v[1]["bbox"][0],v[0]))
                starts=[n for n,(_,l) in enumerate(ordered) if l["headingSignal"]]
                for k,start in enumerate(starts):
                    end=starts[k+1] if k+1<len(starts) else len(ordered)
                    ids=[n for n,l in ordered[start:end]]
                    title=ordered[start][1]["text"]
                    fields=scalar_headers([l for _,l in ordered[start+1:end]])
                    # Conservative provisional type only with labelled evidence.
                    typ="spell-header" if mod=="M06" and {"casting-time","range","components","duration"}<=set(fields) else "creature-header" if mod=="M10" and {"ac","hp"}<=set(fields) else "heading-unit"
                    if typ=="heading-unit":fields={}
                    uid=f"p{page:03}-l{ids[0]:04}"
                    units.append({"id":uid,"page":page,"module":mod,"column":col,"title":title,"lineIndices":ids,"type":typ,"fields":fields,"state":"candidate-unreviewed","visualReview":"pending","semanticCompleteness":"pending","importAllowed":False})
                    counts[(mod,typ)]+=1
    checkpoint={"format":"srd-typographic-catalog/0.1","sourceSha256":SOURCE["sha256"],"baseZipSha256":PLAN["baseZipSha256"],"inventorySha256":inventory_sha,"attribution":SOURCE["attribution"],"changes":"Provisional typography-based grouping and labelled fields only.","engine":"PyMuPDF "+pymupdf.VersionBind,"pages":360,"units":len(units),"counts":[{"module":m["id"],"headingUnits":counts[(m["id"],"heading-unit")],"spellHeaders":counts[(m["id"],"spell-header")],"creatureHeaders":counts[(m["id"],"creature-header")]} for m in PLAN["modules"]],"homologated":False,"importAllowed":False}
    files={"page-lines.jsonl":b"".join(canonical(r)+b"\n" for r in rows),"units.jsonl":b"".join(canonical(r)+b"\n" for r in units),"checkpoint.json":canonical(checkpoint)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0)),v)
    print(json.dumps({"pages":len(rows),"lines":sum(len(r["lines"]) for r in rows),"units":len(units),"counts":checkpoint["counts"],"zipSha256":sha(Path(out).read_bytes()),"importAllowed":False},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("pdf");p.add_argument("base");p.add_argument("out");a=p.parse_args();catalog(a.pdf,a.base,a.out)
