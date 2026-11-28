import pathlib,sys,unittest,tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521"))
import modules as m
class Modules(unittest.TestCase):
    def test_full_module_coverage(self):
        self.assertEqual([p for r in m.PLAN["modules"] for p in range(r["first"],r["last"]+1)],list(range(5,365)))
    def test_one_spec_per_module(self):
        self.assertEqual([r[0] for r in m.SPECS],[r["id"] for r in m.PLAN["modules"]])
    def test_numeric_capture(self):self.assertEqual(m.capture("X 30",r"X (\d+)","int"),30)
    def test_ambiguity(self):
        with self.assertRaisesRegex(ValueError,"ambiguous"):m.capture("X 1 X 2",r"X (\d+)","int")
    def test_missing(self):
        with self.assertRaisesRegex(ValueError,"missing"):m.capture("none",r"X (\d+)","int")
    def test_bad_checkpoint(self):
        with tempfile.TemporaryDirectory() as t:
            p=pathlib.Path(t)/"fake.zip";p.write_bytes(b"fake")
            with self.assertRaisesRegex(ValueError,"pin mismatch"):m.get_pages(p)
    def test_pending_never_promoted(self):
        self.assertIs(m.PLAN["importAllowed"],False)
