"""Incremental module candidates from the previously verified inventory. No production integration."""
import argparse, collections, concurrent.futures, hashlib, json, re, unicodedata, zipfile
from pathlib import Path
from extract import SOURCE, canonical, sha
ROOT=Path(__file__).resolve().parent
PLAN=json.loads((ROOT/"module-plan.json").read_text())
def normalize(s):
    s=unicodedata.normalize("NFKC",s).translate(str.maketrans({"−":"-","–":"-","—":"-","’":"'","‘":"'","\u00ad":""}))
    return " ".join(re.sub(r"(?<=\w)-\s+(?=\w)","",s).split())
def text(block):
    return normalize(" ".join(w["text"] for line in block["lines"] for w in line))
def source_text(page):
    return normalize(" ".join(text(b) for b in page["blocks"]))
def capture(t,pattern,kind):
    matches=re.findall(pattern,t,re.I)
    if not matches: raise ValueError("field missing: "+pattern)
    values=set(matches)
    if len(values)!=1: raise ValueError("ambiguous field: "+pattern)
    v=next(iter(values))
    if kind=="int": return int(v.replace(",","").replace(" ",""))
    if kind=="bool": return True
    return v
# Each scope is a deliberately partial field extraction, not a complete rule/entity.
# Regexs operate on source text, never fill values from oracles.
SPECS=[
 ("M01",6,"typical-difficulty-classes","Typical Difficulty Classes",[
  ("very-easy",r"Very easy\s+(\d+)","int"),("easy",r"(?<!Very )\bEasy\s+(\d+)","int"),("medium",r"\bMedium\s+(\d+)","int"),("hard",r"(?<!Very )\bHard\s+(\d+)","int"),("very-hard",r"Very hard\s+(\d+)","int"),("nearly-impossible",r"Nearly impossible\s+(\d+)","int")]),
 ("M02",23,"fixed-hit-points","Fixed Hit Points by Class",[
  ("barbarian",r"Barbarian\s+(\d+)\s*\+\s*Con\. modifier","int"),("fighter-paladin-ranger",r"Fighter, Paladin, or Ranger\s+(\d+)\s*\+\s*Con\. modifier","int"),("sorcerer-wizard",r"Sorcerer or Wizard\s+(\d+)\s*\+\s*Con\. modifier","int")]),
 ("M03",28,"barbarian-core","Core Barbarian Traits",[
  ("primary-ability",r"Primary Ability\s+(Strength)","text"),("hit-die",r"Hit Point Die\s+D(\d+)\s+per Barbarian level","int")]),
 ("M04",83,"background-common","Parts of a Background",[
  ("ability-cap",r"raise a score above\s+(\d+)","int"),("gold-alternative",r"package of equipment and\s+(\d+)\s+GP","int")]),
 ("M05",89,"coin-values","Coin Values",[
  ("cp-denominator",r"Copper Piece\s*\(CP\)\s*1\s*/\s*(\d+)","int"),("sp-denominator",r"Silver Piece\s*\(SP\)\s*1\s*/\s*(\d+)","int"),("ep-denominator",r"Electrum Piece\s*\(EP\)\s*1\s*/\s*(\d+)","int"),("gp-value",r"Gold Piece\s*\(GP\)\s*(\d+)\b","int"),("pp-value",r"Platinum Piece\s*\(PP\)\s*(\d+)\b","int")]),
 ("M06",107,"acid-arrow-header","Acid Arrow",[
  ("level",r"Acid Arrow\s+Level\s+(\d+)\s+Evocation","int"),("range-feet",r"Acid Arrow\s+Level\s+\d+\s+Evocation\s*\(Wizard\)\s+Casting Time:\s+Action\s+Range:\s+(\d+)\s+feet","int"),("school",r"Acid Arrow\s+Level\s+\d+\s+(Evocation)","text")]),
 ("M07",176,"advantage","Advantage",[
  ("two-d20",r"(roll two d20s)","bool"),("higher",r"(use the higher roll)","bool"),("cancellation",r"(cancel each other)","bool")]),
 ("M08",192,"extended-travel","Extended Travel",[
  ("normal-hours",r"more than\s+(\d+)\s+hours per day","int"),("base-dc",r"The DC is\s+(\d+)\s+plus","int"),("dc-increment",r"plus\s+(\d+)\s+for each hour past","int")]),
 ("M09",204,"potion-use","Using a Potion",[
  ("action",r"requires a\s+(Bonus Action)","text"),("immediate",r"(takes effect immediately)","bool")]),
 ("M10",258,"aboleth-core","Aboleth",[
  ("ac",r"AC\s+(\d+)\s+Initiative\s+\+7\s*\(17\)","int"),("hp",r"HP\s+(\d+)\s*\(20d10\s*\+\s*40\)","int"),("swim-feet",r"Speed\s+10\s*ft\.,\s*Swim\s+(\d+)\s*ft","int")])
]
def get_pages(base):
    b=Path(base).read_bytes()
    if sha(b)!=PLAN["baseZipSha256"]: raise ValueError("base ZIP pin mismatch")
    with zipfile.ZipFile(base) as z:
        if len(z.infolist())!=4 or set(z.namelist())!={"candidate.json","inventory.jsonl","diagnostic.json","sha256.json"}: raise ValueError("base ZIP entries")
        files={n:z.read(n) for n in z.namelist()}
    hashes=json.loads(files.pop("sha256.json"))
    if hashes!={k:sha(v) for k,v in files.items()}: raise ValueError("base manifest")
    rows=[json.loads(l) for l in files["inventory.jsonl"].splitlines()]
    if [p["page"] for p in rows]!=list(range(1,365)): raise ValueError("base inventory coverage")
    return rows,sha(files["inventory.jsonl"])
def classify(block):
    t=text(block)
    signals=[]
    for name,regex in [("dice",r"\b\d+d\d+\b"),("number",r"\d"),("condition",r"\b(?:if|unless|when|while)\b"),("cost-duration",r"\b(?:Action|minute|hour|GP|feet|ft\.)\b"),("reference",r"\b(?:see|refer to)\b"),("stat-label",r"\b(?:AC|HP|CR|Casting Time|Range|Duration|Prerequisite)\b")]:
        if re.search(regex,t,re.I): signals.append(name)
    return signals
def process(m,pages):
    rows=[]; count=0
    for p in pages[m["first"]-1:m["last"]]:
        for b in p["blocks"]:
            rows.append({"module":m["id"],"page":p["page"],"block":b["id"],"sha256":sha(canonical(b)),"signals":classify(b),"state":"candidate-unreviewed"})
            count+=1
    selected=[]
    for mod,page,id,anchor,fields in SPECS:
        if mod!=m["id"]: continue
        p=pages[page-1]; t=source_text(p)
        if anchor.casefold() not in t.casefold(): raise ValueError("missing anchor "+id)
        data={}; pending=[]
        for key,pattern,kind in fields:
            try: data[key]=capture(t,pattern,kind)
            except ValueError as ex: pending.append({"field":key,"reason":str(ex)})
        selected.append({"id":id,"module":mod,"page":page,"anchor":anchor,"fields":data,"pending":pending,"state":"partial-candidate","importAllowed":False})
    return rows,selected,{"id":m["id"],"first":m["first"],"last":m["last"],"pages":m["last"]-m["first"]+1,"blocks":count,"selectedRecords":len(selected),"fields":sum(len(r["fields"]) for r in selected),"pendingFields":sum(len(r["pending"]) for r in selected),"visualReview":"pending","semanticCompleteness":"pending","homologated":False}
def build(base,out):
    pages,invhash=get_pages(base)
    mods=PLAN["modules"]
    if [n for m in mods for n in range(m["first"],m["last"]+1)]!=list(range(5,365)): raise ValueError("module coverage")
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        results=list(pool.map(lambda m:process(m,pages),mods))
    records=[r for _,rr,_ in results for r in rr]
    checkpoint={"format":PLAN["format"],"sourceSha256":PLAN["sourceSha256"],"baseZipSha256":PLAN["baseZipSha256"],"inventorySha256":invhash,"attribution":SOURCE["attribution"],"changes":"Partial structured field extraction; heuristic block signals; no full semantic interpretation.","modules":[c for _,_,c in results],"importAllowed":False,"homologated":False}
    files={"module-index.jsonl":b"".join(canonical(r)+b"\n" for rows,_,_ in results for r in rows),"selected-fields.json":canonical(records),"checkpoint.json":canonical(checkpoint)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):
            i=zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0));z.writestr(i,v)
    report={"modules":checkpoint["modules"],"selectedRecords":len(records),"fields":sum(len(r["fields"]) for r in records),"pendingFields":sum(len(r["pending"]) for r in records),"blocks":sum(c["blocks"] for _,_,c in results),"zipSha256":sha(Path(out).read_bytes()),"importAllowed":False}
    print(json.dumps(report,sort_keys=True));return report
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("base");p.add_argument("out");a=p.parse_args();build(a.base,a.out)
