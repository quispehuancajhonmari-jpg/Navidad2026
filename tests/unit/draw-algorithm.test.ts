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

/** Brute force optimum: minimum number of pairs that do not respect the preference. */
function bruteForceMinimumCost(
  participants: DrawParticipantInput[],
): { cost: number; crossPairs: number } | null {
  const size = participants.length
  if (size < 2) return null

  const pairCost = (a: GenderCategory, b: GenderCategory): number =>
    a === 'neutral' || b === 'neutral' ? 1 : a === b ? 1 : 0

  let best: { cost: number; crossPairs: number } | null = null
  const receivers = participants.map((_, index) => index)
  const used = new Array<boolean>(size).fill(false)
  const current = new Array<number>(size).fill(-1)

  const evaluate = () => {
    let cost = 0
    let crossPairs = 0
    for (let giver = 0; giver < size; giver += 1) {
      const receiver = current[giver]!
      if (giver === receiver) return
      if (pairCost(participants[giver]!.genderCategory, participants[receiver]!.genderCategory) === 0) {
        crossPairs += 1
      } else {
        cost += 1
      }
    }
    if (!best || cost < best.cost) best = { cost, crossPairs }
  }

  const backtrack = (giver: number) => {
    if (giver === size) {
      evaluate()
      return
    }
    for (let receiver = 0; receiver < size; receiver += 1) {
      if (used[receiver]) continue
      used[receiver] = true
      current[giver] = receiver
      backtrack(giver + 1)
      used[receiver] = false
      current[giver] = -1
    }
  }

  backtrack(0)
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

    it('handles two neutral participants paired between them', () => {
      const participants = buildParticipants(10, balancedDistribution(10))
      participants[0] = { ...participants[0]!, genderCategory: 'neutral' }
      participants[1] = { ...participants[1]!, genderCategory: 'neutral' }
      const { report } = generateDraw(participants, { seed: 7 })

      expect(report.neutralPairs).toBe(2)
      expect(report.crossGenderPairs).toBe(8)
      expect(report.maximized).toBe(true)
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
      const { report } = generateDraw(participants, { seed: 1 })

      expect(report.crossGenderPairs).toBe(0)
      expect(report.sameGenderPairs).toBe(0)
      expect(report.neutralPairs).toBe(10)
      expect(report.maximized).toBe(true)
      expect(report.warnings.some((warning) => warning.includes('neutra'))).toBe(true)
    })

    it('never assigns a participant to themselves even with a single dominant category', () => {
      const participants = buildParticipants(5, ['female'])
      const { assignments, report } = generateDraw(participants, { seed: 9 })

      expect(isValidDraw(participants, assignments)).toBe(true)
      expect(report.crossGenderPairs).toBe(0)
      expect(report.sameGenderPairs).toBe(5)
    })

    it('counts the categories of the event', () => {
      const participants = buildParticipants(6, ['female', 'male', 'neutral'])
      expect(countCategories(participants)).toEqual({ female: 2, male: 2, neutral: 2 })
    })
  })

  describe('optimality (brute force comparison)', () => {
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
        it(`matches the brute force optimum for ${size} participants (${distribution.join('/')})`, () => {
          const participants = buildParticipants(size, distribution)
          const optimum = bruteForceMinimumCost(participants)
          expect(optimum).not.toBeNull()

          const { report } = generateDraw(participants, { seed: size * 31 })
          const obtainedCost = report.sameGenderPairs + report.neutralPairs

          expect(obtainedCost).toBe(optimum!.cost)
          expect(report.crossGenderPairs).toBe(optimum!.crossPairs)
          expect(report.maximized).toBe(true)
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

    it('always reaches the theoretical maximum', () => {
      for (const size of [2, 3, 10, 30, 70]) {
        for (const distribution of [
          balancedDistribution(size),
          Array.from({ length: size }, () => 'neutral' as GenderCategory),
          Array.from({ length: size }, (_, index) =>
            index % 3 === 0 ? 'female' : index % 3 === 1 ? 'male' : 'neutral',
          ),
        ]) {
          const participants = buildParticipants(size, distribution)
          const { report } = generateDraw(participants, { seed: size })
          expect(report.crossGenderPairs).toBe(report.maxPossibleCrossGenderPairs)
          expect(report.maximized).toBe(true)
        }
      }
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
