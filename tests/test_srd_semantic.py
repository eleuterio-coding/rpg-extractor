import pathlib,sys,unittest,tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import semantic as s
class Semantics(unittest.TestCase):
    def test_identity_normalization(self):self.assertEqual(s.titlekey("  Acid  Arrow. "),"acid arrow")
    def test_dice(self):self.assertEqual(s.dice_ast(s.DICE.search("20d10 + 40")),{"op":"sum-dice","count":20,"sides":10,"offset":40})
    def test_negative(self):self.assertEqual(s.dice_ast(s.DICE.search("2d6 − 1"))["offset"],-1)
    def test_literal_not_embedded(self):self.assertIsNone(s.DICE.search("x2d6"))
    def test_catalog_pin(self):
        with tempfile.TemporaryDirectory() as t:
            p=pathlib.Path(t)/"bad.zip";p.write_bytes(b"bad")
            with self.assertRaisesRegex(ValueError,"pin mismatch"):s.read_catalog(p)
    def test_no_auto_merge_and_reference(self):
        u={"id":"u","module":"M07","page":176,"type":"heading-unit","title":"Adventure","lineIndices":[0,1]}
        p={"lines":[{"text":"Adventure"},{"text":"If needed, see also “Encounter.”"}]}
        r=s.extract_unit(u,p,{"encounter":["a","b"]})
        self.assertEqual(r["references"][0]["status"],"ambiguous")
        self.assertEqual(r["conditions"][0]["marker"],"if")
        self.assertFalse(r["importAllowed"])
