"""Reviewed declarative background component; not a full character creator."""
import json
from pathlib import Path
P=json.loads((Path(__file__).parent/"background-choice.json").read_text())
def apply(id,scores,increases):
    matches=[b for b in P["backgrounds"] if b["id"]==id]
    if len(matches)!=1:raise ValueError("unknown background")
    eligible=set(matches[0]["eligible"])
    all_stats={"Strength","Dexterity","Constitution","Intelligence","Wisdom","Charisma"}
    if set(scores)!=all_stats or not all(type(v) is int and 1<=v<=20 for v in scores.values()):raise ValueError("scores")
    if set(increases)!=eligible or not all(type(v) is int for v in increases.values()) or sorted(increases.values()) not in P["rule"]["allowedIncreaseMultisets"]:raise ValueError("increases")
    result={k:v+increases.get(k,0) for k,v in scores.items()}
    if max(result.values())>P["rule"]["cap"]:raise ValueError("cap")
    return result
