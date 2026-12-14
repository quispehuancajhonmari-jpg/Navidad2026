import { describe, expect, it } from 'vitest'
import {
  countCategories,
  DRAW_ALGORITHM_VERSION,
  DrawInputError,
  generateDraw,
  isValidDraw,
  maxCrossGenderPairs,
  type DrawParticipantInput,
} from '../../server/services/draw-algorithm'
import type { GenderCategory } from '../../shared/types/domain'

/**
 * Builds participants with a deterministic category distribution.
 * `distribution` is consumed in order and cycles when it runs out.
 */
function buildParticipants(
  total: number,
  distribution: GenderCategory[],
  prefix = 'p',
): DrawParticipantInput[] {
  return Array.from({ length: total }, (_, index) => ({
    id: `${prefix}-${index + 1}`,
    displayName: `Participante ${index + 1}`,
    genderCategory: distribution[index % distribution.length]!,
  }))
}

function balancedDistribution(total: number): GenderCategory[] {
  const distribution: GenderCategory[] = []
  for (let i = 0; i < total; i += 1) {
    distribution.push(i % 2 === 0 ? 'female' : 'male')
  }
  return distribution
}

function cycleStats(assignments: { giverId: string; receiverId: string }[]) {
  const next = new Map<string, string>()
  for (const a of assignments) next.set(a.giverId, a.receiverId)
  const seen = new Set<string>()
  let cycleCount = 0
  let largestCycleSize = 0
  let mutualPairs = 0
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const cycle: string[] = []
    let cur: string | undefined = start
    while (cur && !seen.has(cur)) {
      seen.add(cur)
      cycle.push(cur)
      cur = next.get(cur)
    }
    if (cycle.length > 0) {
      cycleCount += 1
      if (cycle.length > largestCycleSize) largestCycleSize = cycle.length
      if (cycle.length === 2) mutualPairs += 1
    }
  }
  return { cycleCount, largestCycleSize, mutualPairs }
}

/** Brute force optimum over SINGLE-CYCLE assignments (the rule we enforce). */
function bruteForceBestSingleCycle(
  participants: DrawParticipantInput[],
): { cost: number; crossPairs: number } | null {
  const size = participants.length
  if (size < 2) return null

  const pairCost = (a: GenderCategory, b: GenderCategory): number =>
    a === 'neutral' || b === 'neutral' ? 1 : a === b ? 1 : 0

  let best: { cost: number; crossPairs: number } | null = null
  // fix first element to break rotational symmetry; permute the rest
  const rest = participants.slice(1)
  const used = new Array<boolean>(rest.length).fill(false)
  const current: DrawParticipantInput[] = []

  const evaluate = (order: DrawParticipantInput[]) => {
    let cost = 0
    let crossPairs = 0
    for (let i = 0; i < order.length; i += 1) {
      const giver = order[i]!
      const receiver = order[(i + 1) % order.length]!
      const c = pairCost(giver.genderCategory, receiver.genderCategory)
      if (c === 0) crossPairs += 1
      else cost += 1
    }
    if (!best || cost < best.cost) best = { cost, crossPairs }
  }

  const backtrack = () => {
    if (current.length === rest.length) {
      evaluate([participants[0]!, ...current])
      return
    }
    for (let i = 0; i < rest.length; i += 1) {
      if (used[i]) continue
      used[i] = true
      current.push(rest[i]!)
      backtrack()
      current.pop()
      used[i] = false
    }
  }

  backtrack()
  return best
}

describe('draw algorithm', () => {
  describe('input validation', () => {
    it('rejects fewer than two participants', () => {
      expect(() => generateDraw([])).toThrow(DrawInputError)
      expect(() =>
        generateDraw([{ id: 'a', displayName: 'A', genderCategory: 'neutral' }]),
      ).toThrow(DrawInputError)
    })

    it('rejects duplicated participant identifiers', () => {
      expect(() =>
        generateDraw([
          { id: 'same', displayName: 'A', genderCategory: 'female' },
          { id: 'same', displayName: 'B', genderCategory: 'male' },
        ]),
      ).toThrow(DrawInputError)
    })
  })

  describe('hard rules (RS-02, RS-03, RS-04)', () => {
    const sizes = [2, 3, 10, 30, 70]

    for (const size of sizes) {
      it(`builds a valid one-to-one draw without self-assignment for ${size} participants`, () => {
        const participants = buildParticipants(size, balancedDistribution(size))
        const { assignments } = generateDraw(participants, { seed: 42 })

        expect(assignments).toHaveLength(size)
        expect(isValidDraw(participants, assignments)).toBe(true)

        const givers = assignments.map((assignment) => assignment.giverId)
        const receivers = assignments.map((assignment) => assignment.receiverId)
        expect(new Set(givers).size).toBe(size)
        expect(new Set(receivers).size).toBe(size)
        expect(givers.sort()).toEqual(receivers.sort())
        expect(assignments.every((assignment) => assignment.giverId !== assignment.receiverId)).toBe(true)
      })
    }

    it('works with an even and with an odd number of participants', () => {
      for (const size of [10, 30, 70, 3]) {
        const participants = buildParticipants(size, balancedDistribution(size))
        const { report } = generateDraw(participants, { seed: size })
        expect(report.oddParticipants).toBe(size % 2 === 1)
        expect(report.totalParticipants).toBe(size)
      }
    })
  })

  describe('single-cycle rule (no mutual pairs, continuous ring)', () => {
    it('forms one cycle covering everyone for n >= 3', () => {
      for (const size of [3, 4, 5, 10, 30, 70]) {
        const participants = buildParticipants(size, balancedDistribution(size))
        const { assignments, report } = generateDraw(participants, { seed: size + 7 })
        const stats = cycleStats(assignments)

        expect(stats.cycleCount).toBe(1)
        expect(stats.largestCycleSize).toBe(size)
        expect(stats.mutualPairs).toBe(0)
        expect(report.cycleCount).toBe(1)
        expect(report.largestCycleSize).toBe(size)
        expect(report.mutualPairs).toBe(0)
      }
    })

    it('keeps the mutual pair only for n == 2 (the only possibility)', () => {
      const participants = buildParticipants(2, ['female', 'male'])
      const { assignments, report } = generateDraw(participants, { seed: 1 })
      const stats = cycleStats(assignments)

      expect(stats.cycleCount).toBe(1)
      expect(stats.largestCycleSize).toBe(2)
      expect(stats.mutualPairs).toBe(1)
      expect(report.mutualPairs).toBe(1)
    })

    it('never creates a mutual pair when n >= 3 (no one gives back to who gave them)', () => {
      for (const size of [3, 5, 11, 25]) {
        const participants = buildParticipants(size, balancedDistribution(size))
        const { assignments } = generateDraw(participants, { seed: 99 + size })
        const byGiver = new Map(assignments.map((a) => [a.giverId, a.receiverId]))
        for (const a of assignments) {
          expect(byGiver.get(a.receiverId)).not.toBe(a.giverId)
        }
      }
    })
  })

  describe('gender maximization (RS-06, RS-08, RS-09)', () => {
    it('assigns every participant of a balanced event to a different category', () => {
      for (const size of [2, 10, 30, 70]) {
        const participants = buildParticipants(size, balancedDistribution(size))
        const { report } = generateDraw(participants, { seed: size })
        expect(report.crossGenderPairs).toBe(size)
        expect(report.sameGenderPairs).toBe(0)
        expect(report.maximized).toBe(true)
        expect(report.exceptions).toHaveLength(0)
      }
    })

    it('keeps a single neutral participant neutral without breaking the rest', () => {
      const participants = buildParticipants(10, balancedDistribution(10))
      participants[0] = { ...participants[0]!, genderCategory: 'neutral' }
      const { report } = generateDraw(participants, { seed: 7 })

      // The neutral participant consumes two neutral pairs.
      expect(report.neutralPairs).toBe(2)
      expect(report.crossGenderPairs).toBe(8)
      expect(report.maximized).toBe(true)
    })

    it('handles two neutral participants in a single ring', () => {
      const participants = buildParticipants(10, balancedDistribution(10))
      participants[0] = { ...participants[0]!, genderCategory: 'neutral' }
      participants[1] = { ...participants[1]!, genderCategory: 'neutral' }
      const { report, assignments } = generateDraw(participants, { seed: 7 })
      const stats = cycleStats(assignments)

      expect(stats.cycleCount).toBe(1)
      expect(report.neutralPairs).toBeGreaterThanOrEqual(2)
      expect(report.crossGenderPairs).toBeGreaterThanOrEqual(6)
      expect(report.cycleCount).toBe(1)
    })

    it('documents every exception when a category dominates', () => {
      const participants = buildParticipants(6, [
        'female',
        'female',
        'female',
        'female',
        'female',
        'male',
      ])
      const { report } = generateDraw(participants, { seed: 3 })

      expect(report.crossGenderPairs).toBe(2)
      expect(report.sameGenderPairs).toBe(4)
      expect(report.exceptions).toHaveLength(4)
      expect(report.exceptions[0]!.kind).toBe('same_gender')
      expect(report.exceptions[0]!.giverName).toBeTruthy()
      expect(report.warnings.some((warning) => warning.includes('excepciones'))).toBe(true)
    })

    it('does not apply any preference when everybody is neutral', () => {
      const participants = buildParticipants(10, ['neutral'])
      const { report, assignments } = generateDraw(participants, { seed: 1 })
      const stats = cycleStats(assignments)

      expect(report.crossGenderPairs).toBe(0)
      expect(report.sameGenderPairs).toBe(0)
      expect(report.neutralPairs).toBe(10)
      expect(report.maximized).toBe(true)
      expect(stats.cycleCount).toBe(1)
      expect(report.warnings.some((warning) => warning.includes('neutra'))).toBe(true)
    })

    it('never assigns a participant to themselves even with a single dominant category', () => {
      const participants = buildParticipants(5, ['female'])
      const { assignments, report } = generateDraw(participants, { seed: 9 })

      expect(isValidDraw(participants, assignments)).toBe(true)
      expect(report.crossGenderPairs).toBe(0)
      expect(report.sameGenderPairs).toBe(5)
      expect(cycleStats(assignments).cycleCount).toBe(1)
    })

    it('counts the categories of the event', () => {
      const participants = buildParticipants(6, ['female', 'male', 'neutral'])
      expect(countCategories(participants)).toEqual({ female: 2, male: 2, neutral: 2 })
    })
  })

  describe('optimality over single cycles (brute force comparison)', () => {
    const distributions: GenderCategory[][] = [
      ['female'],
      ['male'],
      ['neutral'],
      ['female', 'male'],
      ['female', 'neutral'],
      ['male', 'neutral'],
      ['female', 'male', 'neutral'],
      ['female', 'female', 'male', 'neutral'],
    ]

    for (const distribution of distributions) {
      for (const size of [2, 3, 4, 5, 6]) {
        it(`matches the best single-cycle result for ${size} participants (${distribution.join('/')})`, () => {
          const participants = buildParticipants(size, distribution)
          const optimum = bruteForceBestSingleCycle(participants)
          expect(optimum).not.toBeNull()

          const { report, assignments } = generateDraw(participants, { seed: size * 31 })
          const obtainedCost = report.sameGenderPairs + report.neutralPairs
          const stats = cycleStats(assignments)

          expect(obtainedCost).toBe(optimum!.cost)
          expect(report.crossGenderPairs).toBe(optimum!.crossPairs)
          if (size >= 3) {
            expect(stats.cycleCount).toBe(1)
            expect(stats.mutualPairs).toBe(0)
          }
        })
      }
    }
  })

  describe('theoretical maximum', () => {
    it('computes the upper bound of cross-category pairs', () => {
      expect(maxCrossGenderPairs(0, 0, 0)).toBe(0)
      expect(maxCrossGenderPairs(5, 5, 0)).toBe(10)
      expect(maxCrossGenderPairs(5, 2, 0)).toBe(4)
      expect(maxCrossGenderPairs(5, 5, 1)).toBe(9)
      expect(maxCrossGenderPairs(5, 2, 1)).toBe(4)
      expect(maxCrossGenderPairs(5, 5, 2)).toBe(10)
      expect(maxCrossGenderPairs(0, 0, 4)).toBe(0)
    })
  })

  describe('determinism', () => {
    it('returns the same result for the same seed', () => {
      const participants = buildParticipants(30, balancedDistribution(30))
      const first = generateDraw(participants, { seed: 1234 })
      const second = generateDraw(participants, { seed: 1234 })

      expect(first.assignments).toEqual(second.assignments)
      expect(first.report).toEqual(second.report)
    })

    it('returns a different result for a different seed', () => {
      const participants = buildParticipants(30, balancedDistribution(30))
      const first = generateDraw(participants, { seed: 1 })
      const second = generateDraw(participants, { seed: 2 })

      expect(first.assignments).not.toEqual(second.assignments)
      expect(isValidDraw(participants, second.assignments)).toBe(true)
    })

    it('publishes the algorithm version', () => {
      const participants = buildParticipants(2, ['female', 'male'])
      const { report } = generateDraw(participants, { seed: 1 })
      expect(report.algorithmVersion).toBe(DRAW_ALGORITHM_VERSION)
    })
  })
})
