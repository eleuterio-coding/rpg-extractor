import pathlib,sys,unittest,itertools
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import background_choice as b
class Choices(unittest.TestCase):
    def test_each_legal_choice(self):
        for bg in b.P["backgrounds"]:
            scores={k:10 for k in ["Strength","Dexterity","Constitution","Intelligence","Wisdom","Charisma"]}
            for p in sorted(set(itertools.permutations([0,1,2])))+[(1,1,1)]:
                with self.subTest(background=bg["title"],increases=p):
                    inc=dict(zip(bg["eligible"],p));out=b.apply(bg["id"],scores,inc)
                    self.assertEqual(sum(out.values()),63)
    def test_cap(self):
        bg=b.P["backgrounds"][0];scores={k:20 for k in ["Strength","Dexterity","Constitution","Intelligence","Wisdom","Charisma"]}
        with self.assertRaises(ValueError):b.apply(bg["id"],scores,dict(zip(bg["eligible"],[1,1,1])))
