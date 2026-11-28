import pathlib,sys,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import catalog as c
class Catalog(unittest.TestCase):
    def test_red_signal(self):
        self.assertTrue(c.red(0x882222));self.assertFalse(c.red(0x000000));self.assertFalse(c.red(0x777777))
    def test_labels(self):
        b=[1,2,3,4];lines=[{"text":"AC 17","bbox":b},{"text":"HP 150","bbox":b}]
        self.assertEqual(c.scalar_headers(lines),{"ac":{"value":17,"bbox":b},"hp":{"value":150,"bbox":b}})
    def test_ambiguous(self):
        b=[1,2,3,4];self.assertNotIn("ac",c.scalar_headers([{"text":"AC 17","bbox":b},{"text":"AC 15","bbox":b}]))
    def test_modules(self):
        self.assertEqual(c.module_for(5),"M01");self.assertEqual(c.module_for(364),"M10")
