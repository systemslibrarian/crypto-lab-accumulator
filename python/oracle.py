"""The Accumulator game: eight proofs, and for each one the question whether the verifier accepts it.

Some proofs are honest, some are out of date and some are forged. The verifier gets only the element's
number, the proof and today's digest. Your job is to predict which proofs it accepts.

This file is a separate Python version of the game on the page. The numbers are the same: the toy
modulus with 512 bits, primes with 64 bits made from the name of an element, and the two equations of
the verifier, w^e = A for membership and A^a * d^x = g for absence.
"""

import hashlib
import secrets

from labkit.scenario import Game, Outcome, Round, draw_answers, yes_or_no

EXERCISES = ("which-proofs-pass",)
CASES = 8
LEAST = 3  # at least this many proofs are accepted, and at least this many are not
NAMES = 8  # so many different certificates appear in one game

RULES = yes_or_no("proof", "True if the verifier accepts it, False if not.",
                  "that the verifier accepts it", "that the verifier rejects it")

# The toy setup of the page. P and Q are the trapdoor. A real system must make sure that nobody has them.
P = 79245303243007833082963413617119463481502088481459108102009331356068375259059
Q = 98447961387736127200226787377831869454495910551757613371725202820996745549363
N = P * Q
ORDER = (P - 1) // 2 * ((Q - 1) // 2)  # the size of the group of squares; only P and Q give it


# ---------- From a name to a prime ----------

def is_prime(number):
    """Trial division, then 30 rounds of the Miller-Rabin test."""
    for small in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if number % small == 0:
            return number == small
    odd, twos = number - 1, 0
    while odd % 2 == 0:
        odd, twos = odd // 2, twos + 1
    for _ in range(30):
        value = pow(secrets.randbelow(number - 3) + 2, odd, number)
        if value in (1, number - 1):
            continue
        for _ in range(twos - 1):
            value = value * value % number
            if value == number - 1:
                break
        else:
            return False
    return True


def prime_of(name):
    """Hash the name with a counter until the first 64 bits, with the top and the last bit set, are prime."""
    counter = 0
    while True:
        digest = hashlib.sha256(f"crypto-lab-accumulator/hash-to-prime/v1|{name}|{counter}".encode()).digest()
        number = int.from_bytes(digest[:8], "big") | 1 << 63 | 1
        if is_prime(number):
            return number
        counter += 1


# ---------- The accumulator ----------

def digest_of(g, names):
    """A = g to the power of all primes of the set."""
    for name in names:
        g = pow(g, prime_of(name), N)
    return g


def accepts_member(A, e, w):
    return pow(w, e, N) == A


def accepts_absent(g, A, x, a, d):
    return pow(A, a, N) * pow(d, x, N) % N == g


def absence_proof(g, names, x):
    """Find a and b with a*u + b*x = 1, where u is the product of the primes. The proof is a and d = g^b."""
    u = 1
    for name in names:
        u *= prime_of(name)
    a = pow(u, -1, x)  # raises ValueError when x divides u: then x is in the set and there is no such a
    b = (1 - a * u) // x
    return a, pow(g, b, N)


def make_proof(g, case, e):
    """Make the proof of one case in the way that the case says. A membership proof is one number."""
    member, maker = case["claim"] == "member", case["maker"]
    if maker == "guess":
        proof = [secrets.randbelow(N)] if member else [secrets.randbelow(e), secrets.randbelow(N)]
    elif maker == "product":
        proof = [digest_of(g, case["uses"])]
    elif maker == "bezout":
        proof = list(absence_proof(g, case["uses"], e))
    else:
        root = pow(e, -1, ORDER)  # the trapdoor: raising to this power undoes raising to the power e
        old = digest_of(g, case["uses"])
        if member:
            proof = [pow(old, root, N)]
        else:
            a = secrets.randbelow(e)
            proof = [a, pow(g * pow(old, -a, N), root, N)]
    if case["changed"]:
        proof[-1] ^= 1
    return proof


# ---------- Drawing the proofs ----------

def read_case(revoked, case):
    """Think a case through on paper: the right answer, and five careless ones.

    The careless ones: "the verifier accepts exactly what is true", "the verifier checks that the
    element's number is prime", "the trapdoor always works", "a proof made for an older set still counts", "one changed bit does no harm".
    """
    claim, element, maker, uses = case["claim"], case["element"], case["maker"], case["uses"]
    intact = maker != "guess" and not case["changed"]
    fits = sorted(uses + element) == revoked if maker == "product" else uses == revoked
    right = intact and fits
    is_in = len(element) == 1 and element[0] in revoked
    true = is_in if claim == "member" else not is_in
    if maker == "product":  # a prime that was added later is missing in w, or one that was deleted is still there
        dated = not set(element) & set(uses) and set(element) <= set(revoked)
    else:
        dated = true if maker == "bezout" else fits
    return right, true, right and len(element) == 1, intact and (fits or maker == "trapdoor"), intact and dated, maker != "guess" and fits


def _new_names():
    names = set()
    while len(names) < NAMES:
        names.add(f"cert:SN-0x{secrets.randbelow(65536):04X}")
    return secrets.SystemRandom().sample(sorted(names), NAMES)


def _random_case(revoked, others):
    pick, chance = secrets.choice, secrets.randbelow

    def near(wanted):
        """This set, or in one case of two a set that differs in one or two names."""
        names, kind = set(wanted), chance(6)
        if kind in (3, 4) and names:
            names.remove(pick(sorted(names)))
        if kind in (4, 5):
            names.add(pick(others))
        return names

    maker = pick(["product"] * 4 + ["bezout"] * 3 + ["trapdoor"] * 3 + ["guess"])
    claim = {"product": "member", "bezout": "absent"}.get(maker) or pick(["member", "absent"])
    element = [pick(revoked if chance(4) else others)]
    if maker == "product":
        if chance(2):
            element.append(pick([name for name in (revoked if chance(4) else others) if name not in element]))
        kind = chance(8)
        uses = set(revoked) if kind < 2 else set() if kind == 2 else near(set(revoked) - set(element))
    elif maker == "bezout":
        element = [pick(others if chance(3) else revoked)]
        uses = near(revoked) - set(element)
    else:
        uses = near(revoked) if maker == "trapdoor" else set()
    return {"claim": claim, "element": sorted(element), "maker": maker, "uses": sorted(uses),
            "changed": maker != "guess" and chance(6) == 0}


def draw_cases():
    """Draw the answers first, then proofs that have them and that catch all five careless rules."""
    answers = draw_answers(CASES, LEAST)
    names = _new_names()
    size = 4 + secrets.randbelow(2)
    revoked, others = sorted(names[:size]), names[size:]

    def case_with(answer):
        case = _random_case(revoked, others)
        while read_case(revoked, case)[0] != answer:
            case = _random_case(revoked, others)
        return case

    cases = [case_with(answer) for answer in answers]
    while True:
        right, *careless = zip(*(read_case(revoked, case) for case in cases))
        if right not in careless:
            return {"set": revoked, "cases": cases}
        place = secrets.randbelow(CASES)  # replace one proof and look again
        cases[place] = case_with(answers[place])


# ---------- Running it ----------

def run_case(g, revoked, case):
    """Make the proof with real numbers and hand it to the verifier."""
    e = 1
    for name in case["element"]:
        e *= prime_of(name)
    proof, A = make_proof(g, case, e), digest_of(g, revoked)
    accepted = accepts_member(A, e, *proof) if case["claim"] == "member" else accepts_absent(g, A, e, *proof)
    return Outcome(accepted, explain(case, accepted))


def explain(case, accepted):
    maker, equation = case["maker"], "w^e = A" if case["claim"] == "member" else "A^a * d^x = g"
    if case["changed"]:
        reason = "One changed bit gives a completely different number."
    elif maker == "guess":
        reason = "A random number practically never solves the equation."
    elif maker == "trapdoor":
        reason = ("With p and q the forger solved the equation for today's digest, and the verifier cannot tell." if accepted
                  else "The forger solved the equation for the digest of another set, not for today's digest.")
    elif maker == "bezout":
        reason = ("The proof was calculated for exactly today's set." if accepted
                  else "The proof was calculated for another set, so it does not fit today's digest.")
    elif accepted:
        reason = ("The primes in w and in e together are exactly the primes of the set." if len(case["element"]) == 1
                  else "The two primes in e were the two that w left out, and the verifier does not check that e is prime.")
    else:
        reason = "The primes in w and in e together are not exactly the primes of the set."
    return f"The verifier {'accepted' if accepted else 'rejected'} it: {equation} {'was true' if accepted else 'was false'}. {reason}"


def create_game(exercise, dealt=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    dealt = dealt or draw_cases()
    g = pow(secrets.randbelow(N - 3) + 2, 2, N)
    return Game(RULES, Round(dealt, [f"proof {number}" for number in range(1, len(dealt["cases"]) + 1)],
                             lambda: [run_case(g, dealt["set"], case) for case in dealt["cases"]]))
