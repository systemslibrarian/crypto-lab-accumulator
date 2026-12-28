/**
 * Challenge game: say which proofs the ordinary verifier accepts.
 *
 * Every game has a set of four or five revoked certificates and eight proofs about it: honest ones,
 * old ones and forged ones. The student predicts which of them pass. Then the lab makes every proof
 * with its own accumulator functions and hands it to its own verifier, with today's digest.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments'

import {
  accumulate,
  nonMembershipWitness,
  verifyMembership,
  verifyNonMembership,
} from '../accumulator/accumulator'
import { SHIPPED_PARAMS } from '../accumulator/params'
import { mod1, modInv, modPow, randBelow } from '../core/bigint'
import { hashToPrime } from '../core/hashToPrime'
import { createScenarioGame, drawAnswers, pick, randomBelow, shuffled, yesOrNo, type Outcome } from './scenario-game'

export const CASES = 8
/** At least this many proofs are accepted, and at least this many are not. */
export const LEAST = 3
/** So many different certificates appear in one game. */
const NAMES = 8

export interface Case {
  readonly claim: 'member' | 'absent'
  /** The names behind e. Two names mean the product of their two primes. */
  readonly element: readonly string[]
  readonly maker: 'product' | 'bezout' | 'trapdoor' | 'guess'
  /** The names that went into the proof. */
  readonly uses: readonly string[]
  /** One bit of the finished proof was changed. */
  readonly changed: boolean
}

export interface Dealt {
  readonly set: readonly string[]
  readonly cases: readonly Case[]
}

export const rules = yesOrNo({
  exercise: 'which-proofs-pass',
  noun: 'proof',
  shape: 'True if the verifier accepts it, False if not.',
  yes: 'that the verifier accepts it',
  no: 'that the verifier rejects it',
})

const same = (left: readonly string[], right: readonly string[]): boolean => [...left].sort().join() === [...right].sort().join()

export interface Reading {
  readonly right: boolean
  readonly careless: {
    readonly onlyTheTruthPasses: boolean
    readonly primeIsChecked: boolean
    readonly trapdoorAlwaysWorks: boolean
    readonly oldProofsStillCount: boolean
    readonly oneBitDoesNoHarm: boolean
  }
}

/** Think a case through on paper: the right answer, and five careless ones. */
export function readCase(set: readonly string[], { claim, element, maker, uses, changed }: Case): Reading {
  const intact = maker !== 'guess' && !changed
  // w^e = A when the primes in w and in e are together those of the set. Every other proof belongs to one digest.
  const fits = same(maker === 'product' ? [...uses, ...element] : uses, set)
  const isIn = element.length === 1 && set.includes(element[0]!)
  const isTrue = claim === 'member' ? isIn : !isIn
  const dated = maker === 'product'
    ? element.every((name) => set.includes(name) && !uses.includes(name))
    : maker === 'bezout' ? isTrue : fits
  const right = intact && fits
  return {
    right,
    careless: {
      onlyTheTruthPasses: isTrue,
      primeIsChecked: right && element.length === 1,
      trapdoorAlwaysWorks: intact && (fits || maker === 'trapdoor'),
      oldProofsStillCount: intact && dated,
      oneBitDoesNoHarm: maker !== 'guess' && fits,
    },
  }
}

function newNames(): string[] {
  const names = new Set<string>()
  while (names.size < NAMES) names.add(`cert:SN-0x${randomBelow(65536).toString(16).toUpperCase().padStart(4, '0')}`)
  return shuffled([...names])
}

function randomCase(set: readonly string[], others: readonly string[]): Case {
  /** This set, or in one case of two a set that differs in one or two names. */
  const near = (wanted: readonly string[]): string[] => {
    const names = [...wanted]
    const kind = randomBelow(6)
    if ((kind === 3 || kind === 4) && names.length > 0) names.splice(randomBelow(names.length), 1)
    if (kind === 4 || kind === 5) names.push(pick(others))
    return names
  }
  const maker = pick(['product', 'product', 'product', 'product', 'bezout', 'bezout', 'bezout', 'trapdoor', 'trapdoor', 'trapdoor', 'guess'] as const)
  const claim = maker === 'product' ? 'member' : maker === 'bezout' ? 'absent' : pick(['member', 'absent'] as const)
  const element = [pick(randomBelow(maker === 'bezout' ? 3 : 4) === 0 ? (maker === 'bezout' ? set : others) : (maker === 'bezout' ? others : set))]
  let uses: string[] = []
  if (maker === 'product') {
    if (randomBelow(2) === 1) element.push(pick((randomBelow(4) === 0 ? others : set).filter((name) => !element.includes(name))))
    const kind = randomBelow(8)
    if (kind < 2) uses = [...set] // w = A
    else if (kind > 2) uses = near(set.filter((name) => !element.includes(name)))
    // Otherwise nothing goes in, and w = g.
  } else if (maker === 'bezout') {
    // There is no honest proof of absence for an element of its own set.
    uses = near(set).filter((name) => !element.includes(name))
  } else if (maker === 'trapdoor') uses = near(set)
  return { claim, element: element.sort(), maker, uses: [...new Set(uses)].sort(), changed: maker !== 'guess' && randomBelow(6) === 0 }
}

/** Draw the answers first, then proofs that have them and in which every careless rule is wrong. */
export function drawCases(): Dealt {
  const names = newNames()
  const size = 4 + randomBelow(2)
  const set = names.slice(0, size).sort()
  const others = names.slice(size)
  const answers = drawAnswers(CASES, LEAST)
  const caseWith = (answer: boolean): Case => {
    for (;;) {
      const one = randomCase(set, others)
      if (readCase(set, one).right === answer) return one
    }
  }
  const cases = answers.map(caseWith)
  for (;;) {
    const reading = cases.map((one) => readCase(set, one))
    const careless = Object.keys(reading[0]!.careless) as (keyof Reading['careless'])[]
    if (careless.every((rule) => reading.some((one) => one.careless[rule] !== one.right))) return { set, cases }
    const place = randomBelow(CASES) // replace one proof and look again
    cases[place] = caseWith(answers[place]!)
  }
}

/* ---------- Running it ---------- */

const params = SHIPPED_PARAMS
const primeOf = (name: string): bigint => hashToPrime(name).prime
const digestOf = (names: readonly string[]): bigint => accumulate(params, names.map(primeOf))

/** With p and q the size of the group is known, and so the power that undoes "to the power e". */
function rootPower(e: bigint): bigint {
  const { p, q } = params.trapdoor!
  const order = ((p - 1n) / 2n) * ((q - 1n) / 2n)
  return modInv(mod1(e, order), order)
}

export function runCase(set: readonly string[], { claim, element, maker, uses, changed }: Case): Outcome<boolean> {
  const today = digestOf(set)
  const e = element.map(primeOf).reduce((product, prime) => product * prime, 1n)
  const flip = changed ? 1n : 0n
  let accepted: boolean
  if (claim === 'member') {
    const w = maker === 'guess' ? randBelow(params.N)
      : maker === 'trapdoor' ? modPow(digestOf(uses), rootPower(e), params.N)
        : digestOf(uses) // g to the power of exactly these primes
    accepted = verifyMembership(params, today, { e, w: w ^ flip }).ok
  } else {
    let a = randBelow(e)
    let d = randBelow(params.N)
    if (maker === 'bezout') ({ a, d } = nonMembershipWitness(params, uses.map(primeOf), e))
    if (maker === 'trapdoor') d = modPow(params.g * modPow(digestOf(uses), -a, params.N), rootPower(e), params.N)
    accepted = verifyNonMembership(params, today, { x: e, a, d: d ^ flip }).ok
  }
  return { answer: accepted, why: explain({ claim, element, maker, uses, changed }, accepted), evidence: { claim, maker, accepted } }
}

function explain({ claim, element, maker, changed }: Case, accepted: boolean): string {
  let reason: string
  if (changed) reason = 'One changed bit gives a completely different number.'
  else if (maker === 'guess') reason = 'A random number practically never solves the equation.'
  else if (maker === 'trapdoor') {
    reason = accepted
      ? 'With p and q the forger solved the equation for today’s digest, and the verifier cannot tell.'
      : 'The forger solved the equation for the digest of another set, not for today’s digest.'
  } else if (maker === 'bezout') {
    reason = accepted
      ? 'The proof was calculated for exactly today’s set.'
      : 'The proof was calculated for another set, so it does not fit today’s digest.'
  } else if (!accepted) reason = 'The primes in w and in e together are not exactly the primes of the set.'
  else {
    reason = element.length === 1
      ? 'The primes in w and in e together are exactly the primes of the set.'
      : 'The two primes in e were the two that w left out, and the verifier does not check that e is prime.'
  }
  const equation = claim === 'member' ? 'w^e = A' : 'A^a · d^x = g'
  return `The verifier ${accepted ? 'accepted' : 'rejected'} it: ${equation} ${accepted ? 'was true' : 'was false'}. ${reason}`
}

/** One fresh game for the browser Challenge. */
export function createWhichProofsPassGame({ set, cases }: Dealt = drawCases()): StudentGame<boolean[]> {
  return createScenarioGame(rules, {
    info: { set: [...set], cases: cases.map((one) => ({ ...one, element: [...one.element], uses: [...one.uses] })) },
    names: cases.map((_, place) => `proof ${place + 1}`),
    run: () => cases.map((one) => runCase(set, one)),
  })
}
