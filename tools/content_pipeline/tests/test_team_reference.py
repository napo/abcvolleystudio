import unittest

from tools.content_pipeline.src.abc_content_pipeline import normalize_team_reference


class TeamReferenceTest(unittest.TestCase):
    def test_conjugates_the_catalog_title_in_first_person_plural(self):
        normalized, transformation = normalize_team_reference("TRENTO NON CADE")
        self.assertEqual(normalized, "NOI NON CADIAMO")
        self.assertIn("firstPersonPlural", transformation or "")

    def test_replaces_a_non_subject_reference(self):
        normalized, _ = normalize_team_reference("partita contro Trento")
        self.assertEqual(normalized, "partita contro NOI")

    def test_rewrites_the_wordplay_without_treating_it_as_a_verb(self):
        normalized, _ = normalize_team_reference("trento e lode")
        self.assertEqual(normalized, "NOI E LODE")

    def test_rejects_an_uncurated_subject_and_verb(self):
        with self.assertRaisesRegex(ValueError, "first-person-plural"):
            normalize_team_reference("Trento difende")

    def test_preserves_text_without_the_legacy_team_name(self):
        self.assertEqual(normalize_team_reference("difesa di squadra"), ("difesa di squadra", None))


if __name__ == "__main__":
    unittest.main()
