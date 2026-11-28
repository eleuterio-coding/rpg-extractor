import importlib.util,pathlib,unittest,tempfile
p=pathlib.Path(__file__).resolve().parents[1]/"adapters/srd521/extract.py"
spec=importlib.util.spec_from_file_location("srd",p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Adapter(unittest.TestCase):
    def test_invalid_pdf(self):
        with tempfile.TemporaryDirectory() as t:
            f=pathlib.Path(t)/"x.pdf";f.write_bytes(b"%PDF-fake")
            with self.assertRaisesRegex(ValueError,"pin mismatch"):m.source_bytes(f)
    def test_incomplete_score(self):
        with self.assertRaisesRegex(ValueError,"incomplete"):m.parse_modifiers("Ability Modifiers\n1 -5 16-17 +3")
    def test_incomplete_level(self):
        with self.assertRaisesRegex(ValueError,"incomplete"):m.parse_advancement("Character Advancement\n1 0 +2")
    def test_duplicate_score(self):
        with self.assertRaisesRegex(ValueError,"duplicate"):m.parse_modifiers("Ability Modifiers\n1 -5 1 +3")
    def test_duplicate_level(self):
        with self.assertRaisesRegex(ValueError,"duplicate"):m.parse_advancement("Character Advancement\n1 0 +2\n1 0 +2")
    def test_unknown_heading(self):
        with self.assertRaisesRegex(ValueError,"missing"):m.parse_advancement("other table\n1 0 +2")
    def test_source_scope(self):
        self.assertEqual(m.SOURCE["publication"],"SRD-5.2.1");self.assertIs(m.SOURCE["importAllowed"],False)
