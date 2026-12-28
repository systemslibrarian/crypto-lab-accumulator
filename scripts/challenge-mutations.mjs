/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/which-proofs-pass.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "reproduces every proof that was worked out by hand, with the real verifier";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "is won only when every prediction is right", file: frame,
    before: "prediction === answer,",
    after: "prediction !== answer," },
  // The lab's own outcome.
  { name: "the verifier gets the digest that the proof was made for", owner: byHand,
    before: "const today = digestOf(set)",
    after: "const today = digestOf(uses.length === 0 ? set : uses)" },
  { name: "the changed bit is forgotten", owner: byHand,
    before: "{ e, w: w ^ flip }",
    after: "{ e, w }" },
  { name: "the size of the group is wrong", owner: byHand,
    before: "const order = ((p - 1n) / 2n) * ((q - 1n) / 2n)",
    after: "const order = p * q" },
];
