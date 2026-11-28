import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import categories as c
class Categories(unittest.TestCase):
    def test_labels_continuation(self):
        self.assertEqual(c.labels([(1,"Equipment: A"),(2,"B")],c.LABELS)["Equipment"],{"value":"A B","lineIndices":[1,2]})
    def test_duplicate(self):
        with self.assertRaises(ValueError):c.labels([(1,"Feat: A"),(2,"Feat: B")],c.LABELS)
    def test_alias_gate(self):
        a=c.ALIAS["aliases"][0]
        with self.assertRaises(ValueError):c.identity({"id":a["sourceId"],"page":293,"title":"GrayOoze"})
    def test_four_backgrounds(self):self.assertEqual(len(c.BACKGROUND_NAMES),4)
