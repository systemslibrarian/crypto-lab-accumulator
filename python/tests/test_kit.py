"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import unittest
from collections import Counter

from kit_checks import ROOT, FrameChecks, oracle, run_game

FIXTURE = json.loads((ROOT / "fixtures" / "proofs.json").read_text(encoding="utf-8"))
TODAY, PROOFS = FIXTURE["set"], FIXTURE["cases"]


class AccumulatorTests(FrameChecks, unittest.TestCase):
    EXERCISE = "which-proofs-pass"
    SOLUTION = STARTER = "which_proofs_pass.py"
    # This program thinks that the verifier checks whether the element's number is prime.
    CONTROL = ('sorted(case["uses"] + case["element"]) == today', 'sorted(case["uses"] + case["element"]) == today and len(case["element"]) == 1')
    WRONG_ITEMS = (1, 0, "True", None, [True])

    def test_proofs_worked_out_by_hand_are_reproduced(self):
        for one in PROOFS:
            with self.subTest(one["why"]):
                self.assertEqual(oracle.run_case(4, TODAY, one["case"]).answer, one["accepted"])
                self.assertEqual(oracle.read_case(TODAY, one["case"])[0], one["accepted"])
        game = oracle.create_game(self.EXERCISE, {"set": TODAY, "cases": [one["case"] for one in PROOFS]})
        self.assertEqual(self.program()(run_game.open_oracle(game)[0]), [one["accepted"] for one in PROOFS])

    def test_every_game_makes_sense_and_all_answers_are_equally_likely(self):
        answers = Counter()
        for _ in range(1200):
            dealt = oracle.draw_cases()
            today = dealt["set"]
            self.assertTrue(len(today) in (4, 5) and today == sorted(today))
            for case in dealt["cases"]:
                names = case["element"] + case["uses"]
                self.assertTrue(all(len(name) == 14 and name.startswith("cert:SN-0x") for name in names))
                self.assertEqual((case["uses"], case["element"]), (sorted(set(case["uses"])), sorted(set(case["element"]))))
                self.assertEqual(len(case["element"]) in (1, 2), True)
                self.assertTrue(len(case["element"]) == 1 or case["maker"] == "product")
                self.assertIn((case["maker"], case["claim"]), {("product", "member"), ("bezout", "absent"), ("trapdoor", "member"),
                                                               ("trapdoor", "absent"), ("guess", "member"), ("guess", "absent")})
                if case["maker"] == "bezout":  # for a member of its set there is no honest proof of absence
                    self.assertNotIn(case["element"][0], case["uses"])
                if case["maker"] == "guess":
                    self.assertEqual((case["uses"], case["changed"]), ([], False))
            right, *careless = zip(*(oracle.read_case(today, case) for case in dealt["cases"]))
            self.assertNotIn(right, careless)
            answers[right] += 1
        # C(8,3) + C(8,4) + C(8,5) = 182 lists, 6.6 games each on average. 2.6 is about one deviation.
        self.assertTrue(all(3 <= sum(right) <= 5 for right in answers))
        self.assertGreater(len(answers), 172)
        self.assertLess(max(answers.values()), 30)

    def test_the_paper_answer_and_the_real_verifier_agree(self):
        for _ in range(40):
            dealt = oracle.draw_cases()
            for case in dealt["cases"]:
                self.assertEqual(oracle.run_case(4, dealt["set"], case).answer, oracle.read_case(dealt["set"], case)[0], case)

    def test_the_numbers_are_those_of_the_page(self):
        # The page's own check values, src/fixtures/kat.json, made there with a separate Python program.
        self.assertTrue(all(oracle.is_prime(number) for number in (oracle.P, oracle.Q, oracle.P // 2, oracle.Q // 2)))
        self.assertEqual(oracle.prime_of("cert:SN-0xA31F"), 17369624636891039389)
        self.assertEqual(oracle.prime_of("cert:SN-0xB77C"), 12997279828249280063)
        g = 2317458071222884256054891933359941418397857199548770156636107963355833178746077202004596215598864526990607154368564031931336994673287996863705561687245493
        self.assertEqual(oracle.digest_of(g, ["cert:SN-0xA31F", "cert:SN-0xB77C", "cert:SN-0xC0DE", "cert:SN-0xD4A9"]),
                         6224868023548824538385487161393210577388940843865413331678214715941657090532049416874428334243622882909049492268232468105776938854110505526780378850865098)
        self.assertFalse(oracle.is_prime(561) or oracle.is_prime(3215031751))

    def test_there_is_no_honest_proof_of_absence_for_a_member(self):
        with self.assertRaises(ValueError):
            oracle.absence_proof(4, TODAY, oracle.prime_of(TODAY[0]))


if __name__ == "__main__":
    unittest.main()
