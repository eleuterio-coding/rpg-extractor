"""Pinned SRD class/equipment table extraction, diagnostic only."""
import argparse,collections,json,re,zipfile
from pathlib import Path
from extract import SOURCE,canonical,sha
from semantic import read_catalog,PIN
CLASSES=[
("Barbarian",28,28,30,"Path of the Berserker",["rages","rageDamage","weaponMastery"]),
("Bard",31,31,35,"College of Lore",["bardicDie","cantrips","preparedSpells"]),
("Cleric",36,36,40,"Life Domain",["channelDivinity","cantrips","preparedSpells"]),
("Druid",41,41,46,"Circle of the Land",["wildShape","cantrips","preparedSpells"]),
("Fighter",47,47,49,"Champion",["secondWind","weaponMastery"]),
("Monk",49,50,52,"Warrior of the Open Hand",["martialArts","focusPoints","unarmoredMovement"]),
("Paladin",53,53,56,"Oath of Devotion",["channelDivinity","preparedSpells"]),
("Ranger",57,58,61,"Hunter",["favoredEnemy","preparedSpells"]),
("Rogue",61,62,64,"Thief",["sneakAttack"]),
("Sorcerer",64,65,69,"Draconic Sorcery",["sorceryPoints","cantrips","preparedSpells"]),
("Warlock",70,71,76,"Fiend Patron",["eldritchInvocations","cantrips","preparedSpells","pactSlots","pactSlotLevel"]),
("Wizard",77,77,82,"Evoker",["cantrips","preparedSpells"])]
FULL={"Bard","Cleric","Druid","Sorcerer","Wizard"}
HALF={"Paladin","Ranger"}
def req(ok,message):
    if not ok:raise ValueError(message)
def texts(pages,n):return [r["text"] for r in pages[n]["lines"]]
def join(parts):return " ".join(parts)
def row(category,title,page,start,end,fields,pending,links=(),source_id=None):
    return {"id":source_id or f"srd521-p{page:03}-l{start:04}-{category}","category":category,"title":title,"page":page,"lineIndices":list(range(start,end)),"fields":fields,"links":list(links),"pending":pending,"homologated":False,"importAllowed":False}
def core(pages,name,p):
    ls=texts(pages,p);a=ls.index("Core "+name+" Traits");b=next(i for i in range(a+1,len(ls)) if ls[i].startswith("Becoming a"))
    keys=["Primary Ability","Hit Point Die","Saving Throw Proficiencies","Skill Proficiencies","Weapon Proficiencies","Tool Proficiencies","Armor Training","Starting Equipment"]
    f={};k=None
    for t in ls[a+1:b]:
        if t=="Saving Throw":t="Saving Throw Proficiencies"
        elif t=="Proficiencies" and k=="Saving Throw Proficiencies":continue
        match=next((x for x in keys if t==x or t.startswith(x+" ")),None)
        if match:
            k=match;f[k]=[];v=t[len(k):].strip()
            if v:f[k].append(v)
        elif k:f[k].append(t)
    req(set(keys)-{"Tool Proficiencies"}<=set(f) and all(f.values()),"core "+name)
    return a,b,{k:join(v) for k,v in f.items()}
def progression(pages,name,p,cols):
    ls=texts(pages,p);a=ls.index(name+" Features");start=next(i for i in range(a+1,len(ls)-1) if ls[i:i+2]==["1","+2"])
    nslots=9 if name in FULL else 5 if name in HALF else 0
    cols=cols+[f"slot{i}" for i in range(1,nslots+1)]
    rows=[];pos=start
    for level in range(1,21):
        req(ls[pos]==str(level) and re.fullmatch(r"\+[2-6]",ls[pos+1]),"level "+name+str(level))
        if level<20:
            end=next((i for i in range(pos+3,len(ls)-1) if ls[i]==str(level+1) and re.fullmatch(r"\+[2-6]",ls[i+1]) and abs(pages[p]["lines"][i]["bbox"][0]-pages[p]["lines"][start]["bbox"][0])<10),None)
            req(end is not None,"missing next level "+name+str(level))
        else:end=len(ls)
        tail=ls[end-len(cols):end];features=ls[pos+2:end-len(cols)]
        req(bool(features) and all(re.fullmatch(r"(?:-|\+?\d+|[dD]\d+|\d+d\d+|\+\d+ ft\.)",x) for x in tail),"table cells "+name+str(level))
        rows.append({"level":level,"proficiency":int(ls[pos+1]),"features":join(features),"resources":dict(zip(cols,tail)),"lineIndices":list(range(pos,end))})
        pos=end
    return start,pos,rows
def weapons(pages):
    ls=texts(pages,91);i=9;group=None;out=[]
    while i<len(ls):
        if ls[i].endswith(" Weapons"):group=ls[i];i+=1;continue
        start=i;name=ls[i];damage=ls[i+1];i+=2;props=[]
        while ls[i] not in ("Cleave","Graze","Nick","Push","Sap","Slow","Topple","Vex"):props.append(ls[i]);i+=1
        mastery,weight,cost=ls[i:i+3];i+=3
        req(group and re.fullmatch(r"(?:\d+d\d+|\d+) (?:Bludgeoning|Piercing|Slashing)",damage),"weapon row")
        out.append(row("weapon",name,91,start,i,{"group":group,"damage":damage,"properties":join(props),"mastery":mastery,"weight":weight,"cost":cost},["property-effects","attack-context"],[{"type":"mastery","targetTitle":mastery}]))
    return out
def armor(pages):
    ls=texts(pages,92);i=48;group=None;out=[]
    while i<len(ls):
        if " to Don" in ls[i]:group=ls[i];i+=1;continue
        start=i;name,ac,strength,stealth,weight,cost=ls[i:i+6];i+=6
        req(group and re.fullmatch(r"(?:\+\d+|\d+(?: \+ Dex modifier(?: \(max 2\))?)?)",ac),"armor row")
        out.append(row("armor",name,92,start,i,dict(zip(["group","ac","strength","stealth","weight","cost"],[group,ac,strength,stealth,weight,cost])),["training-context"]))
    return out
def gear(pages):
    ls=texts(pages,95);out=[]
    for i in list(range(6,129,3))+list(range(132,255,3)):
        name,weight,cost=ls[i:i+3]
        req(cost=="Varies" or re.fullmatch(r"[\d,]+ [GSC]P",cost),"gear cost")
        out.append(row("gear",name,95,i,i+3,{"weight":weight,"cost":cost},["description-and-effects","variants-and-quantity"]))
    return out
def bounded(pages,units,category,starts,last):
    out=[]
    for j,(p,i,name) in enumerate(starts):
        ep,ei,_=starts[j+1] if j+1<len(starts) else (last,len(texts(pages,last)),None)
        loc=[]
        for n in range(p,ep+1):
            a=i if n==p else 2;b=ei if n==ep else len(texts(pages,n))
            loc.extend({"page":n,"line":k,"text":texts(pages,n)[k]} for k in range(a,b))
        u=next((u for u in units if u["page"]==p and u["lineIndices"][0]==i),None)
        r=row(category,name,p,i,i+1,{"sourceLines":loc},["semantic-effects","visual-full-review"],source_id=u["id"] if u else None)
        out.append(r)
    return out
def build(catalog,out):
    pages,units=read_catalog(catalog);records=weapons(pages)+armor(pages)+gear(pages)
    for name,p,pp,sp,sub,cols in CLASSES:
        a,b,f=core(pages,name,p)
        pa,pb,pr=progression(pages,name,pp,cols)
        u=next(u for u in units if u["page"]==p and u["title"]==name)
        records.append(row("class",name,p,a,b,{"core":f,"progressionPage":pp,"progression":pr},["feature-effects","multiclassing","starting-equipment-links"],source_id=u["id"]))
        ss=texts(pages,sp);si=next(i for i,t in enumerate(ss) if t.startswith(name+" Subclass:"))
        su=next(u for u in units if u["page"]==sp and u["lineIndices"][0]==si)
        records.append(row("subclass",sub,sp,si,si+(2 if ss[si].strip()!=name+" Subclass: "+sub else 1),{"class":name},["feature-levels-and-effects","full-description"],[{"type":"parent-class","targetTitle":name}],su["id"]))
    species=[(84,15,"Dragonborn"),(84,81,"Dwarf"),(84,103,"Elf"),(85,14,"Gnome"),(85,54,"Goliath"),(86,18,"Halfling"),(86,34,"Human"),(86,46,"Orc"),(86,64,"Tiefling")]
    sr=bounded(pages,units,"species",species,86)
    for r in sr:
        loc=r["fields"]["sourceLines"];ls=[l["text"] for l in loc]
        req(ls[0]==r["title"] and ls[1].startswith("Creature Type:"),"species identity")
        speed=next(t for t in ls if t.startswith("Speed:"))
        r["fields"].update({"creatureType":ls[1].split(": ",1)[1],"size":join(ls[2:ls.index(speed)]).split(": ",1)[1],"speedFeet":int(re.search(r"\d+",speed)[0])})
    records+=sr
    feats=[]
    for p in (87,88):
        ls=texts(pages,p)
        for i in range(2,len(ls)-1):
            if re.match(r"^(?:Origin|General|Fighting Style|Epic Boon) Feat(?: \(|$)",ls[i+1]):feats.append((p,i,ls[i]))
    fr=bounded(pages,units,"feat",feats,88)
    for r in fr:
        ls=r["fields"]["sourceLines"];header=ls[1]["text"];j=2
        while header.count("(")>header.count(")"):
            header+=" "+ls[j]["text"];j+=1
        r["fields"]["header"]=header
    records+=fr
    ms=[(90,i,texts(pages,90)[i]) for i in (45,54,61,66,70,74,80,86)]
    records+=bounded(pages,units,"mastery",ms,90)
    req(len({r["id"] for r in records})==len(records),"duplicate ids")
    counts=dict(collections.Counter(r["category"] for r in records))
    cp={"format":"srd-priority-candidate/0.1","sourceSha256":SOURCE["sha256"],"catalogZipSha256":PIN,"attribution":SOURCE["attribution"],"changes":"Structured tables, bounded documentary fragments and provisional relations.","counts":counts,"progressionRows":sum(len(r["fields"]["progression"]) for r in records if r["category"]=="class"),"homologated":False,"importAllowed":False}
    files={"records.jsonl":b"".join(canonical(r)+b"\n" for r in records),"checkpoint.json":canonical(cp)}
    files["sha256.json"]=canonical({k:sha(v) for k,v in files.items()})
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_STORED) as z:
        for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k,date_time=(1980,1,1,0,0,0)),v)
    print(json.dumps({**cp,"zipSha256":sha(Path(out).read_bytes())},sort_keys=True))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("catalog");p.add_argument("out");a=p.parse_args();build(a.catalog,a.out)
