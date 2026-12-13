/**
 * Pure draw algorithm (Phase 4).
 *
 * Guarantees (business rules):
 *   - RS-01: every enrolled participant is processed together.
 *   - RS-02: every participant receives exactly one receiver.
 *   - RS-03: every participant is the receiver exactly once.
 *   - RS-04: nobody is assigned to themselves.
 *   - RS-05: families do not constrain the algorithm.
 *   - RS-06: assignments between different gender categories are maximized
 *            whenever that is mathematically possible.
 *   - RS-07/RS-08: the category is explicit; `neutral` imposes no restriction.
 *   - RS-09: when the gender preferences cannot be fully satisfied the
 *            exceptions are documented in the report.
 *   - RS-15: an odd number of participants is reported but never blocks.
 *
 * The module is pure (no I/O, no Nuxt, no database): given the same inputs
 * and the same seed it always returns the same result, which makes the whole
 * suite reproducible.
 */
import type { GenderCategory } from '../../shared/types/domain'
import type {
  DrawAssignmentPair,
  DrawException,
  DrawParticipantInput,
  DrawReport,
  DrawResult,
} from '../../shared/types/draw'

/** Cost of an assignment that respects the gender preference. */
const COST_PREFERRED = 0
/**
 * Cost of an assignment that breaks a preference: either two participants of
 * the same explicit category, or an assignment involving a neutral category
 * (neutral imposes no restriction, so it is not a violation, but it also can
 * never become a "different category" pair).
 */
const COST_EXCEPTION = 1
/** Cost used for the forbidden self-assignment. */
const COST_FORBIDDEN = 1e9

export const DRAW_ALGORITHM_VERSION = 'v1'

export type DrawOptions = {
  /** Seed of the internal shuffle; the same seed always yields the same draw. */
  seed?: number
}

/** Thrown when the input cannot produce a valid draw. */
export class DrawInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DrawInputError'
  }
}

/**
 * Maximum number of pairs between different explicit categories for the given
 * distribution.
 *
 * Every participant with an explicit category can only take part in at most
 * two cross-category pairs (one giving, one receiving), and a neutral
 * participant always consumes two edges that can never be cross-category.
 */
export function maxCrossGenderPairs(
  female: number,
  male: number,
  neutral: number,
): number {
  const base = 2 * Math.min(female, male)
  if (neutral === 1) {
    // The single neutral participant needs one outgoing and one incoming edge;
    // both of them are neutral pairs, so at least two edges are lost.
    return Math.min(base, female + male - 1)
  }
  return base
}

/** Counts the participants of each category. */
export function countCategories(
  participants: DrawParticipantInput[],
): Record<GenderCategory, number> {
  const counts: Record<GenderCategory, number> = { female: 0, male: 0, neutral: 0 }
  for (const participant of participants) {
    counts[participant.genderCategory] += 1
  }
  return counts
}

/**
 * Validates a set of assignments against the hard rules (one-to-one, no self
 * assignment, every participant involved).
 */
export function isValidDraw(
  participants: DrawParticipantInput[],
  assignments: DrawAssignmentPair[],
): boolean {
  if (participants.length < 2) return false
  if (assignments.length !== participants.length) return false

  const ids = new Set(participants.map((participant) => participant.id))
  if (ids.size !== participants.length) return false

  const givers = new Set<string>()
  const receivers = new Set<string>()
  for (const assignment of assignments) {
    if (!ids.has(assignment.giverId) || !ids.has(assignment.receiverId)) return false
    if (assignment.giverId === assignment.receiverId) return false
    if (givers.has(assignment.giverId)) return false
    if (receivers.has(assignment.receiverId)) return false
    givers.add(assignment.giverId)
    receivers.add(assignment.receiverId)
  }
  return givers.size === ids.size && receivers.size === ids.size
}

/** Deterministic pseudo random generator (mulberry32). */
function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const swap = result[i]!
    result[i] = result[j]!
    result[j] = swap
  }
  return result
}

/**
 * Hungarian algorithm (Jonker-Volgenant style, O(n^3)). Returns, for every
 * row, the column that minimizes the total cost.
 */
export function solveAssignment(cost: number[][]): number[] {
  const n = cost.length
  if (n === 0) return []
  if (n === 1) return [0]

  const INF = Number.POSITIVE_INFINITY
  const u = new Array<number>(n + 1).fill(0)
  const v = new Array<number>(n + 1).fill(0)
  const p = new Array<number>(n + 1).fill(0)
  const way = new Array<number>(n + 1).fill(0)

  for (let i = 1; i <= n; i += 1) {
    p[0] = i
    let j0 = 0
    const minv = new Array<number>(n + 1).fill(INF)
    const used = new Array<boolean>(n + 1).fill(false)

    do {
      used[j0] = true
      const i0 = p[j0]!
      let delta = INF
      let j1 = 0
      for (let j = 1; j <= n; j += 1) {
        if (used[j]) continue
        const current = cost[i0 - 1]![j - 1]! - u[i0]! - v[j]!
        if (current < minv[j]!) {
          minv[j] = current
          way[j] = j0
        }
        if (minv[j]! < delta) {
          delta = minv[j]!
          j1 = j
        }
      }
      for (let j = 0; j <= n; j += 1) {
        if (used[j]) {
          u[p[j]!] = u[p[j]!]! + delta
          v[j] = v[j]! - delta
        } else {
          minv[j] = minv[j]! - delta
        }
      }
      j0 = j1
    } while (p[j0] !== 0)

    do {
      const j1 = way[j0]!
      p[j0] = p[j1]!
      j0 = j1
    } while (j0 !== 0)
  }

  const assignment = new Array<number>(n).fill(-1)
  for (let j = 1; j <= n; j += 1) {
    if (p[j]! > 0) assignment[p[j]! - 1] = j - 1
  }
  return assignment
}

/** Cost of a pair: 0 when the preference is met, 1 when it is not. */
function pairCost(a: GenderCategory, b: GenderCategory): number {
  if (a === 'neutral' || b === 'neutral') return COST_EXCEPTION
  return a === b ? COST_EXCEPTION : COST_PREFERRED
}

/**
 * Runs the draw.
 *
 * The optimization is expressed as a minimum cost assignment problem:
 * every participant gives to exactly one participant and receives from
 * exactly one, the self-assignment is forbidden and the cost of a pair is 0
 * when the categories differ and 1 otherwise. The minimum total cost is
 * therefore the minimum number of pairs that do not respect the preference,
 * which is equivalent to maximizing the number of cross-category pairs.
 */
export function generateDraw(
  participants: DrawParticipantInput[],
  options: DrawOptions = {},
): DrawResult {
  const seed = options.seed ?? 0

  if (participants.length < 2) {
    throw new DrawInputError('At least two participants are required to run a draw')
  }
  const ids = new Set(participants.map((participant) => participant.id))
  if (ids.size !== participants.length) {
    throw new DrawInputError('Participant identifiers must be unique')
  }

  const random = createRandom(seed)
  const ordered = shuffle(participants, random)

  const size = ordered.length
  const cost: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0))
  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      cost[i]![j] = i === j ? COST_FORBIDDEN : pairCost(ordered[i]!.genderCategory, ordered[j]!.genderCategory)
    }
  }

  const assignment = solveAssignment(cost)

  const assignments: DrawAssignmentPair[] = []
  for (let i = 0; i < size; i += 1) {
    const giver = ordered[i]!
    const receiver = ordered[assignment[i]!]!
    if (giver.id === receiver.id) {
      throw new DrawInputError('The algorithm produced a self-assignment')
    }
    assignments.push({ giverId: giver.id, receiverId: receiver.id })
  }

  return {
    assignments,
    report: buildDrawReport(participants, assignments, {
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      seed,
    }),
  }
}

/**
 * Builds the validation report of a set of assignments.
 *
 * It is pure and can be applied to persisted assignments, so the detail of a
 * past execution always shows the same statistics that were computed when it
 * ran.
 */
export function buildDrawReport(
  participants: DrawParticipantInput[],
  assignments: DrawAssignmentPair[],
  meta: { algorithmVersion: string; seed?: number },
): DrawReport {
  const byId = new Map(participants.map((participant) => [participant.id, participant]))
  const exceptions: DrawException[] = []
  let crossGenderPairs = 0
  let sameGenderPairs = 0
  let neutralPairs = 0

  for (const assignment of assignments) {
    const giver = byId.get(assignment.giverId)
    const receiver = byId.get(assignment.receiverId)
    if (!giver || !receiver) continue

    if (giver.genderCategory === 'neutral' || receiver.genderCategory === 'neutral') {
      neutralPairs += 1
      continue
    }
    if (giver.genderCategory === receiver.genderCategory) {
      sameGenderPairs += 1
      exceptions.push({
        kind: 'same_gender',
        giverId: giver.id,
        giverName: giver.displayName,
        giverCategory: giver.genderCategory,
        receiverId: receiver.id,
        receiverName: receiver.displayName,
        receiverCategory: receiver.genderCategory,
        detail: `${giver.displayName} (${giver.genderCategory}) -> ${receiver.displayName} (${receiver.genderCategory})`,
      })
    } else {
      crossGenderPairs += 1
    }
  }

  const categoryCounts = countCategories(participants)
  const maxPossible = maxCrossGenderPairs(
    categoryCounts.female,
    categoryCounts.male,
    categoryCounts.neutral,
  )
  const oddParticipants = participants.length % 2 === 1
  const warnings: string[] = []

  if (oddParticipants) {
    warnings.push(
      `El número de participantes es impar (${participants.length}). El sorteo se ha realizado igualmente.`,
    )
  }
  if (sameGenderPairs > 0) {
    warnings.push(
      `No ha sido posible asignar ${sameGenderPairs} par(es) con categorías de género diferentes: ` +
        `la distribución de categorías del evento lo impide. Las excepciones están documentadas.`,
    )
  }
  if (categoryCounts.female === 0 && categoryCounts.male === 0) {
    warnings.push(
      'Todos los participantes tienen categoría neutra: no se aplica ninguna preferencia de género.',
    )
  } else if (categoryCounts.female === 0 || categoryCounts.male === 0) {
    const missing = categoryCounts.female === 0 ? 'female' : 'male'
    warnings.push(
      `No hay participantes de categoría '${missing}': ` +
        'las asignaciones entre categorías diferentes son imposibles.',
    )
  }
  if (crossGenderPairs !== maxPossible) {
    warnings.push(
      `El resultado no alcanza el máximo teórico de pares con categoría distinta ` +
        `(${crossGenderPairs} de ${maxPossible}).`,
    )
  }

  return {
    algorithmVersion: meta.algorithmVersion,
    seed: meta.seed ?? 0,
    totalParticipants: participants.length,
    crossGenderPairs,
    sameGenderPairs,
    neutralPairs,
    maxPossibleCrossGenderPairs: maxPossible,
    maximized: crossGenderPairs === maxPossible,
    oddParticipants,
    categoryCounts,
    warnings,
    exceptions,
  }
}
