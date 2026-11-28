"""Semantic candidate sidecar: no loss of source identities, no automatic rule execution."""
import argparse,collections,concurrent.futures,json,re,unicodedata,zipfile
from pathlib import Path
from extract import SOURCE,canonical,sha
ROOT=Path(__file__).resolve().parent
PREV=json.loads((ROOT/"module-checkpoint.json").read_text())
PIN=PREV["results"]["catalog"]["catalogZipSha256"]
def titlekey(t):
    return " ".join(unicodedata.normalize("NFKC",t).casefold().split()).rstrip(".")
def read_catalog(path):
    raw=Path(path).read_bytes()
    if sha(raw)!=PIN:raise ValueError("catalog pin mismatch")
    with zipfile.ZipFile(path) as z:
        if len(z.infolist())!=4 or set(z.namelist())!={"page-lines.jsonl","units.jsonl","checkpoint.json","sha256.json"}:raise ValueError("catalog entries")
        files={n:z.read(n) for n in z.namelist()}
    if json.loads(files.pop("sha256.json"))!={k:sha(v) for k,v in files.items()}:raise ValueError("manifest")
    cp=json.loads(files["checkpoint.json"])
    if cp["sourceSha256"]!=SOURCE["sha256"] or cp["importAllowed"] is not False:raise ValueError("catalog source")
    pages={r["page"]:r for r in map(json.loads,files["page-lines.jsonl"].splitlines())}
    units=list(map(json.loads,files["units.jsonl"].splitlines()))
    if len(units)!=2846 or len({u["id"] for u in units})!=len(units):raise ValueError("catalog identities")
    return pages,units
DICE=re.compile(r"(?<![\w])([1-9]\d{0,2})[dD]([1-9]\d{0,2})(?:\s*([+\-−])\s*(\d{1,5}))?(?![\w])")
COND=re.compile(r"\b(?:if|unless|when|whenever|while|until|provided that|only if)\b",re.I)
SEE=re.compile(r'\bsee(?:\s+also)?\s+["“]([^"”]{1,160})["”]',re.I)
LABEL=re.compile(r"^(Prerequisite|Ability Scores|Feat|Skill Proficiencies|Tool Proficiency|Equipment|Size|Speed|Rarity|Weight|Cost|Casting Time|Range|Components|Duration)\s*:\s*(\S.*)$",re.I)
SPELL=re.compile(r"^(?:Level\s+([1-9])\s+([A-Za-z]+)|([A-Za-z]+)\s+Cantrip)\s*\(",re.I)
CREATURE=re.compile(r"^(AC|HP|CR|Initiative|Speed)\s+(.+)$",re.I)
def dice_ast(m):
    n,s=int(m[1]),int(m[2]);k=int(m[4] or 0)*(-1 if m[3] in ("-","−") else 1)
    return {"op":"sum-dice","count":n,"sides":s,"offset":k}
def extract_unit(u,p,bytitle):
    fields=[];conditions=[];formula=[];refs=[]
    for idx in u["lineIndices"][1:]:
        line=p["lines"][idx];t=line["text"]
        def ev(m):return {"line":idx,"start":m.start(),"end":m.end(),"text":m[0]}
        m=LABEL.match(t)
        if m:fields.append({"key":m[1].casefold().replace(" ","-"),"value":m[2],"evidence":ev(m)})
        if u["type"]=="spell-header":
            m=SPELL.match(t)
            if m:
                fields.extend([{"key":"spell-level","value":int(m[1] or 0),"evidence":ev(m)},{"key":"spell-school","value":m[2] or m[3],"evidence":ev(m)}])
        if u["type"]=="creature-header":
            m=CREATURE.match(t)
            if m:fields.append({"key":m[1].lower()+"-raw","value":m[2],"evidence":ev(m)})
        for m in DICE.finditer(t):
            formula.append({"ast":dice_ast(m),"evidence":ev(m),"status":"literal-component-only"})
        for m in COND.finditer(t):conditions.append({"marker":m[0].lower(),"evidence":ev(m),"status":"context-pending"})
        for m in SEE.finditer(t):
            target=titlekey(m[1]);ids=[i for i in bytitle.get(target,[]) if i!=u["id"]]
            refs.append({"targetText":m[1],"candidateIds":ids,"evidence":ev(m),"status":"unique-candidate" if len(ids)==1 else "ambiguous" if ids else "unresolved"})
    return {"id":u["id"],"module":u["module"],"page":u["page"],"type":u["type"],"title":u["title"],"normalizedTitle":titlekey(u["title"]),"sourceUnitSha256":sha(canonical(u)),"fields":fields,"conditions":conditions,"formulaComponents":formula,"references":refs,"status":"candidate-unreviewed","importAllowed":False}
def build(path,out):
    pages,units=read_catalog(path);bytitle=collections.defaultdict(list);groups=collections.defaultdict(list)
    for u in units:
        key=titlekey(u["title"]);bytitle[key].append(u["id"]);groups[(u["module"],u["type"],key)].append(u["id"])
    for k in bytitle:bytitle[k].sort()
    collisions=[{"module":k[0],"type":k[1],"normalizedTitle":k[2],"candidateIds":sorted(v),"status":"review-required"} for k,v in sorted(groups.items()) if len(v)>1]
    # Same title is not sufficient to merge; preserve all source locators.
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        records=list(pool.map(lambda u:extract_unit(u,pages[u["page"]],bytitle),units))
    counts=[]
    for m in range(1,11):
        rs=[r for r in records if r["module"]==f"M{m:02}"]
        counts.append({"module":f"M{m:02}","records":len(rs),**{k:sum(len(r[k]) for r in rs) for k in ("fields","conditions","formulaComponents","references")},"homologated":False})
    cp={"format":"srd-semantic-candidates/0.1","sourceSha256":SOURCE["sha256"],"catalogZipSha256":PIN,"attribution":SOURCE["attribution"],"changes":"Structured candidate extraction; literal dice components, labels, condition signals and quoted reference candidates.","counts":counts,"identityCollisions":len(collisions),"importAllowed":False,"homologated":False}
    files={"records.jsonl":b"".join(canonical(r)+b"\n" for r in records),"identity-collisions.json":canonical(collisions),"checkpoint.json":canonical(cp)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0)),v)
    result={"zipSha256":sha(Path(out).read_bytes()),"records":len(records),"identityCollisions":len(collisions),"counts":counts,**{k:sum(len(r[k]) for r in records) for k in ("fields","conditions","formulaComponents","references")},"referenceStatuses":dict(collections.Counter(ref["status"] for r in records for ref in r["references"])),"importAllowed":False}
    print(json.dumps(result,sort_keys=True))
    return result
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("catalog");p.add_argument("out");a=p.parse_args();build(a.catalog,a.out)
