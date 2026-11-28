"""Category-specific diagnostic normalization; never an import adapter."""
import argparse,collections,json,re,zipfile
from pathlib import Path
from extract import SOURCE,canonical,sha
from semantic import read_catalog,titlekey,PIN
ROOT=Path(__file__).resolve().parent
ALIAS=json.loads((ROOT/"identity-aliases.json").read_text())
BACKGROUND_NAMES={"Acolyte","Criminal","Sage","Soldier"}
LABELS=("Ability Scores","Feat","Skill Proficiencies","Tool Proficiency","Equipment")
FOOTERS={"System Reference Document 5.2.1"}
def clean(t):return re.sub(r"\s+"," ",t).strip()
def lines(u,pages):
    return [(i,pages[u["page"]]["lines"][i]["text"]) for i in u["lineIndices"] if pages[u["page"]]["lines"][i]["text"] not in FOOTERS and pages[u["page"]]["lines"][i]["text"]!=str(u["page"])]
def ev(value,ids):return {"value":value,"lineIndices":ids}
def labels(rows,names):
    out={};active=None
    for i,t in rows:
        m=re.match(r"^("+"|".join(re.escape(n) for n in names)+r")\s*:\s*(.*)$",t)
        if m:
            k=m[1];active=k
            if k in out:raise ValueError("duplicate label")
            out[k]=ev(m[2],[i])
        elif active:
            old=out[active];old["value"]+=(" " if not old["value"].endswith("-") else "")+t;old["lineIndices"].append(i)
    return out
def identity(u):
    alias=[a for a in ALIAS["aliases"] if a["sourceId"]==u["id"]]
    if not alias:return u["title"]
    a=alias[0]
    if a["sourceUnitSha256"]!=sha(canonical(u)) or a["page"]!=u["page"] or a["originalTitle"]!=u["title"]:raise ValueError("alias pin mismatch")
    return a["reviewedTitle"]
def record(u,category,fields,dependencies,pending):
    return {"id":u["id"],"sourceUnitSha256":sha(canonical(u)),"page":u["page"],"module":u["module"],"title":identity(u),"rawTitle":u["title"],"category":category,"fields":fields,"dependencies":dependencies,"pending":pending,"status":"candidate","importAllowed":False}
def background(u,pages,feats):
    rows=lines(u,pages)[1:];f=labels(rows,LABELS)
    if set(f)!=set(LABELS):raise ValueError("background label missing "+u["id"])
    feat=f["Feat"]["value"].split(" (",1)[0]
    targets=feats.get(feat,[])
    dep=[{"type":"grants-origin-feat","targetTitle":feat,"candidateIds":targets,"status":"unique-candidate" if len(targets)==1 else "unresolved","sourceLines":f["Feat"]["lineIndices"]}]
    return record(u,"background",f,dep,["equipment-tokenization","ability-increase-rule","feat-effects","independent-review"])
def spell(u,pages):
    rows=lines(u,pages)[1:]
    headers={};pending=["effect-completeness","effect-mechanics","cross-column-or-page-continuation"]
    for k in ("Casting Time","Range","Components","Duration"):
        matches=[(i,t.split(":",1)[1].strip()) for i,t in rows if t.startswith(k+":")]
        if len(matches)==1:headers[k]=ev(matches[0][1],[matches[0][0]])
        else:pending.append("header-"+k)
    # Preserve complete multiline level/school/classes header, if recognized.
    prefix=[]
    for i,t in rows:
        if t.startswith("Casting Time:"):break
        prefix.append((i,t))
    m=re.fullmatch(r"(?:Level\s+([1-9])\s+([A-Za-z]+)|([A-Za-z]+)\s+Cantrip)\s*\((.+)\)",clean(" ".join(t for _,t in prefix)))
    deps=[]
    if m:
        ids=[i for i,_ in prefix];headers["level"]=ev(int(m[1] or 0),ids);headers["school"]=ev(m[2] or m[3],ids)
        headers["classes"]=ev([x.strip() for x in m[4].split(",")],ids)
        for name in headers["classes"]["value"]:deps.append({"type":"class-list-reference","targetTitle":name,"status":"pending","sourceLines":ids})
    else:pending.append("level-school-classes")
    end=next((j for j,(_,t) in enumerate(rows) if t.startswith("Duration:")),None)
    if end is not None and end+1<len(rows):headers["effectFragment"]=ev(" ".join(t for _,t in rows[end+1:]),[i for i,_ in rows[end+1:]])
    else:pending.append("effect-fragment")
    return record(u,"spell",headers,deps,pending)
def creature(u,pages):
    rows=lines(u,pages)[1:];f={};pending=["complete-statblock","ability-modifiers-and-saves","traits-actions-reactions","cross-column-or-page-continuation"]
    if rows:f["typeAlignment"]=ev(rows[0][1],[rows[0][0]])
    patterns={"ac":r"^AC\s+(\d+)\b","hp":r"^HP\s+(\d+)\b","initiative":r"^Initiative\s+([+\-−]\d+)\s*\((\d+)\)","speed":r"^Speed\s+(.+)$","cr":r"^CR\s+([0-9]+(?:/[0-9]+)?)\b","pb":r"\bPB\s+\+(\d+)\b"}
    for k,pat in patterns.items():
        matches=[(i,re.search(pat,t)) for i,t in rows if re.search(pat,t)]
        if len(matches)!=1:pending.append(k);continue
        i,m=matches[0]
        v=int(m[1]) if k in ("ac","hp","pb") else {"modifier":int(m[1].replace("−","-")),"score":int(m[2])} if k=="initiative" else m[1]
        f[k]=ev(v,[i])
    matches=[(i,re.match(r"^HP\s+\d+\s*\((\d+)d(\d+)(?:\s*([+\-−])\s*(\d+))?\)",t)) for i,t in rows]
    matches=[(i,m) for i,m in matches if m]
    if len(matches)==1:
        i,m=matches[0];f["hitDice"]=ev({"count":int(m[1]),"sides":int(m[2]),"offset":int(m[4] or 0)*(-1 if m[3] in ("-","−") else 1)},[i])
    else:pending.append("hitDice")
    for a in ("Str","Dex","Con","Int","Wis","Cha"):
        matches=[(i,re.match(r"^"+a+r"\s*(\d+)\b",t,re.I)) for i,t in rows]
        matches=[(i,m) for i,m in matches if m]
        if len(matches)==1:f[a.lower()]=ev(int(matches[0][1][1]),[matches[0][0]])
        else:pending.append(a.lower())
    return record(u,"creature",f,[],pending)
def build(path,out):
    pages,units=read_catalog(path)
    if ALIAS["catalogZipSha256"]!=PIN or ALIAS["sourceSha256"]!=SOURCE["sha256"]:raise ValueError("alias source mismatch")
    feats=collections.defaultdict(list)
    for u in units:
        if u["page"] in (87,88):feats[u["title"]].append(u["id"])
    records=[]
    for u in units:
        if u["page"]==83 and u["title"] in BACKGROUND_NAMES:records.append(background(u,pages,feats))
        elif u["type"]=="spell-header":records.append(spell(u,pages))
        elif u["type"]=="creature-header":records.append(creature(u,pages))
    used={r["id"] for r in records}
    remainder=[{"id":u["id"],"module":u["module"],"reason":"specialized-normalization-pending"} for u in units if u["id"] not in used]
    counts=dict(collections.Counter(r["category"] for r in records))
    cp={"format":"srd-category-candidate/0.1","sourceSha256":SOURCE["sha256"],"catalogZipSha256":PIN,"attribution":SOURCE["attribution"],"changes":"Category-specific structured candidate adaptation; original text fragments and line locators preserved.","counts":counts,"remaining":len(remainder),"homologated":False,"importAllowed":False}
    files={"records.jsonl":b"".join(canonical(r)+b"\n" for r in records),"remainder.jsonl":b"".join(canonical(r)+b"\n" for r in remainder),"checkpoint.json":canonical(cp)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0)),v)
    result={"counts":counts,"remaining":len(remainder),"fields":sum(len(r["fields"]) for r in records),"dependencies":sum(len(r["dependencies"]) for r in records),"pending":dict(collections.Counter(p for r in records for p in r["pending"])),"zipSha256":sha(Path(out).read_bytes()),"importAllowed":False}
    print(json.dumps(result,sort_keys=True))
    return result
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("catalog");p.add_argument("out");a=p.parse_args();build(a.catalog,a.out)
