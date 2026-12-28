# Accumulator Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-accumulator/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/which_proofs_pass.py` and read it. It prints today's set and the eight proofs.
2. Run it. It says that the verifier rejects every proof, so it wins no games yet.

   ```sh
   python3 run_game.py starters/which_proofs_pass.py
   ```

3. Finish the rule, so that your program names exactly the proofs that the verifier accepts.

On Windows, type `py` instead of `python3`.

## The exercise

A revocation list holds a few certificates. Every certificate name is hashed to a prime. The digest A is
the number g raised to the power of all these primes, modulo N. Every game shows eight proofs about this
list. Some are honest, some are out of date and some are forged. Which ones does the verifier accept?

`scenario.info()` returns a dictionary with two entries:

| Name | Value |
| --- | --- |
| `set` | the certificates that are in the set today, in alphabetical order |
| `cases` | a list of eight proofs |

Each proof is a dictionary:

| Name | Value |
| --- | --- |
| `claim` | `"member"` (the element is in the set) or `"absent"` (it is not) |
| `element` | the names behind the number e that the verifier gets. With one name, e is the prime of that name. With two names, e is the product of their two primes |
| `maker` | how the proof was made, see below |
| `uses` | the names that went into the proof, in alphabetical order |
| `changed` | `True` if one bit of the finished proof was changed |

The four makers:

- `product`: w is g raised to the power of the primes of the names in `uses`, and of no others.
- `bezout`: a and d were calculated by the honest rule for a set with exactly the names in `uses`.
- `trapdoor`: the forger knows p and q. From them and from the digest of a set with exactly the names in
  `uses`, the forger calculated a w, or a pair a and d, that solves the verifier's equation for that digest.
- `guess`: random numbers. `uses` is empty.

The verifier always uses today's digest A. It checks one equation and nothing else:

- for `member`: w^e = A modulo N
- for `absent`: A^a * d^x = g modulo N, where x is the number of the element

Define `predict(scenario)`. It must return a list of eight answers in the order of `cases`: `True` if the
verifier accepts the proof, `False` if not.

You win a game when all eight answers are right. In every game three to five proofs are accepted. Guessing
wins about 1 game in 182. You may call `scenario.info()` up to 8 times per game.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The proofs are made and checked only after your answer is in. Your program may use 4 seconds for each
game. An error, a broken rule or more time than that ends the whole run, and the stopped game is not a win
and not a loss.

The modulus is a toy with 512 bits, and its factors p and q are printed in `oracle.py` on purpose, as they
are on the page. The game shows what a forger with p and q can do to this toy. It attacks nothing real.

## One difference from the page

The page always uses the same number g. This kit makes a new one for every game. The modulus, the primes
of the names and both equations are the same, and so are the right answers.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the accumulator, the proofs and the verifier.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need to
  read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching program and nobody has audited it. Do not use it to protect real data. Real systems
should use a maintained and reviewed library.
