import { describe, expect, it } from 'vitest'

import fixture from '../../python/fixtures/proofs.json'
import { createWhichProofsPassGame, drawCases, readCase, runCase, type Case, type Dealt } from './which-proofs-pass'

/** Proofs with answers worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.cases.map((one) => ({ ...one, case: one.case as Case }))

/** A student's program, written again here from the rules of the game. */
const judge = ({ set, cases }: Dealt, thinksPrimesAreChecked = false): boolean[] =>
  cases.map(({ element, maker, uses, changed }) => {
    if (changed || maker === 'guess') return false
    if (thinksPrimesAreChecked && element.length > 1) return false
    const names = maker === 'product' ? [...uses, ...element] : [...uses]
    return names.length === set.length && names.every((name, place) => names.indexOf(name) === place && set.includes(name))
  })

describe('Which proofs pass Challenge', () => {
  it('reproduces every proof that was worked out by hand, with the real verifier', () => {
    expect(byHand).toHaveLength(10)
    for (const one of byHand) {
      expect(runCase(fixture.set, one.case).answer, one.why).toBe(one.accepted)
      expect(readCase(fixture.set, one.case).right, one.why).toBe(one.accepted)
      expect(judge({ set: fixture.set, cases: [one.case] }), one.why).toEqual([one.accepted])
    }
  })

  it('gives the program the set and the proofs, and nothing about the outcome', async () => {
    const dealt = { set: fixture.set, cases: byHand.slice(0, 8).map((one) => one.case) }
    expect(await createWhichProofsPassGame(dealt).oracles.info!(null)).toEqual(dealt)
  })

  it('is won in fresh games by the rule of the equation, and never by a rule that checks for primes', async () => {
    for (let trial = 0; trial < 5; trial += 1) {
      const dealt = drawCases()
      const game = createWhichProofsPassGame(dealt)
      expect(await game.finish(game.parseResult(judge(dealt)))).toMatchObject({ won: true, title: 'All 8 predictions are right' })
      const careless = createWhichProofsPassGame(dealt)
      const lost = await careless.finish(careless.parseResult(judge(dealt, true)))
      expect(lost.won).toBe(false)
      expect(lost.detail).toMatch(/^Your program predicted that the verifier rejects it\. The verifier accepted it: .* that e is prime\./)
    }
  }, 30_000)

  it('draws all 182 lists of answers, and all five careless rules fail every time', () => {
    const lists = new Set<string>()
    for (let draw = 0; draw < 4000; draw += 1) {
      const dealt = drawCases()
      const readings = dealt.cases.map((one) => readCase(dealt.set, one))
      const right = readings.map((one) => one.right)
      expect(judge(dealt)).toEqual(right)
      expect([3, 4, 5]).toContain(right.filter(Boolean).length)
      const careless = Object.keys(readings[0]!.careless) as (keyof (typeof readings)[0]['careless'])[]
      expect(careless).toHaveLength(5)
      for (const rule of careless) expect(readings.map((one) => one.careless[rule]), rule).not.toEqual(right)
      lists.add(right.join())
    }
    // Some list is missing after 4,000 draws with a chance of about 1 in 20 million.
    expect(lists.size).toBe(182)
  }, 60_000)

  it('says which equation was checked, and why it was true or false', () => {
    const set = ['a', 'b', 'c']
    const why = (claim: Case['claim'], element: string[], maker: Case['maker'], uses: string[], changed = false): string =>
      runCase(set, { claim, element, maker, uses, changed }).why
    expect(why('member', ['a'], 'product', ['b', 'c'])).toBe('The verifier accepted it: w^e = A was true. The primes in w and in e together are exactly the primes of the set.')
    expect(why('member', ['a'], 'product', ['a', 'b', 'c'])).toBe('The verifier rejected it: w^e = A was false. The primes in w and in e together are not exactly the primes of the set.')
    expect(why('member', ['a', 'b'], 'product', ['c'])).toContain('the verifier does not check that e is prime.')
    expect(why('absent', ['d'], 'bezout', ['a', 'b', 'c'])).toBe('The verifier accepted it: A^a · d^x = g was true. The proof was calculated for exactly today’s set.')
    expect(why('absent', ['d'], 'bezout', ['a', 'b'])).toContain('was false. The proof was calculated for another set')
    expect(why('absent', ['a'], 'trapdoor', ['a', 'b', 'c'])).toContain('was true. With p and q the forger solved the equation for today’s digest')
    expect(why('member', ['d'], 'trapdoor', ['a', 'b'])).toContain('was false. The forger solved the equation for the digest of another set')
    expect(why('member', ['a'], 'product', ['b', 'c'], true)).toContain('was false. One changed bit gives a completely different number.')
    expect(why('member', ['a'], 'guess', [])).toContain('was false. A random number practically never solves the equation.')
  })
})
