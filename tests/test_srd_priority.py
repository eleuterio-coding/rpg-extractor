import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import priority as p
class Priority(unittest.TestCase):
    def test_classes(self):self.assertEqual(len(p.CLASSES),12)
    def test_gate(self):self.assertFalse(p.row("gear","x",1,2,3,{},[])["importAllowed"])
    def test_bad_table(self):
        with self.assertRaises(ValueError):p.progression({28:{"lines":[{"text":"Barbarian Features"},{"text":"1"},{"text":"+2"}]}},"Barbarian",28,["x"])
