import starter from '../python/starters/which_proofs_pass.py?raw';
import solution from '../python/solutions/which_proofs_pass.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createWhichProofsPassGame } from './challenge/which-proofs-pass';

export function mountAccumulatorChallenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: 'accumulator',
    level: 'Advanced',
    goal: 'Predict which proofs the verifier of an RSA accumulator accepts, and which it rejects.',
    intro:
      'In the exhibits above, most forged proofs failed and two worked. A verifier does not know who made a proof or how. It checks one equation with today’s digest. You write the rule that says when this equation is true. Then the lab makes every proof with real numbers and asks its own verifier.',
    rules:
      'Every game has a new set and 8 new proofs. Three, four or five of them are accepted. There are 182 possible lists of answers and all are equally likely, so guessing wins about 1 game in 182. You win a game when all 8 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'which-proofs-pass',
      label: 'Judge eight proofs',
      description:
        'A revocation set holds four or five certificates. Eight proofs say that an element is in the set, or that it is not. Some are honest, some were made for an older set, and some are forged. Your program must decide for each proof whether the ordinary verifier accepts it with today’s digest.',
      inputHint:
        'Return a list of 8 answers, in the order of "cases": True if the verifier accepts the proof, False if not.',
      apiHint:
        'def predict(scenario) -> list[bool]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "set", the certificates that are in the set today, and "cases", a list of 8 proofs. Each proof is a dictionary. "claim" is "member" or "absent". "element" is a list of one or two names: with one name, the verifier gets the prime of that name; with two names, it gets the product of their two primes. "maker" says how the proof was made. "product": w is g to the power of the primes of the names in "uses". "bezout": a and d were calculated by the honest rule for a set with exactly the names in "uses". "trapdoor": the forger used p and q to solve the verifier’s equation for the digest of a set with exactly the names in "uses". "guess": random numbers. "changed" is True if one bit of the finished proof was changed. All lists of names are in alphabetical order.',
      explanation:
        'The success rate is the percentage of fresh games for which all your predictions were right. The result is about what the verifier’s equation says and what it leaves out. It does not show that forging without p and q is hard. That is an assumption, called the Strong RSA assumption, and no experiment can prove it.',
      card: {
        construction:
          'Every name becomes a prime. The digest A is g to the power of all primes of the set. For "member" the verifier checks w^e = A. For "absent" it checks A^a · d^x = g, where x is the number of the element.',
        game: 'The verifier gets the number of the element, the proof and today’s digest. It does not get the names, and it does not know how the proof was made. The set may have changed since a proof was made. A forger with the trapdoor can solve the equation for one digest, and that digest may be today’s or an older one.',
        budget: 'Reading the scenario is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Two certificates are in the set. A forger multiplies their two primes and claims that the product is an element of the set. Before you run anything, decide which w the forger needs and what the verifier says.',
        notes: [
          '"Accepted" does not mean "true". Some true claims have bad proofs, and some false claims pass.',
          'The numbers are toys: a modulus of 512 bits and primes of 64 bits. The factors p and q are published in this lab on purpose.',
          'In every game, three to five of the eight proofs are accepted.',
        ],
        links: [
          { href: 'https://doi.org/10.1007/3-540-69053-0_33', label: 'Baric and Pfitzmann 1997, why elements must become primes' },
          { href: 'https://doi.org/10.1007/978-3-540-72738-5_17', label: 'Li, Li and Xue 2007, proofs of absence' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'One equation, one digest',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'A w that is a product of primes passes when the primes in w and the primes in e are together exactly the primes of the set. That covers the honest proof, and it also covers two primes multiplied into one number: the verifier does not notice that this number is no prime. So the rule "every element becomes a prime" must be kept before the verifier is asked. All other proofs were made for one digest and pass only with that digest. This is true for an honest proof of absence, which goes out of date when the set changes. It is also true for a forger with the trapdoor, who can prove anything about today’s digest but gains nothing from an old one. Random numbers and changed proofs never pass. A program that expects the verifier to check for primes is wrong in every game here.',
      createGame: () => createWhichProofsPassGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 8 answers, for example <code>return [True, False, False, True, False, True, False, False]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. For the first game, write next to each proof whether its claim is true.',
        'Decide for each proof whether the verifier accepts it, and mark the places where this differs from step 1.',
        'Finish the program, predict its success rate and then measure it.',
        'A forger has p and q and wants to show that a revoked certificate is not on the list. Say what the forger needs from today’s page, and what the verifier could do about it.',
        'Say who should choose N in a real system, and what everybody must be able to trust about that choice.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  });
}
