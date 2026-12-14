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
 *            as much as the ring structure allows.
 *   - RS-07/RS-08: the category is explicit; `neutral` imposes no restriction.
 *   - RS-09: when the gender preferences cannot be fully satisfied the
 *            exceptions are documented in the report.
 *   - RS-10 (ring): for n >= 3 the draw forms a SINGLE cycle covering everyone
 *            (A->B->C->...->A), so nobody gives back to the person they receive
 *            from. For n == 2 the mutual pair is the only possibility.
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

function edgeCost(a: GenderCategory, b: GenderCategory): number {
  if (a === 'neutral' || b === 'neutral') return COST_EXCEPTION
  return a === b ? COST_EXCEPTION : COST_PREFERRED
}

function cycleScore(order: DrawParticipantInput[]): number {
  // Lower is better (number of non-cross pairs). For n<=1 irrelevant.
  let cost = 0
  const n = order.length
  for (let i = 0; i < n; i += 1) {
    const giver = order[i]!
    const receiver = order[(i + 1) % n]!
    cost += edgeCost(giver.genderCategory, receiver.genderCategory)
  }
  return cost
}

/**
 * Improves a cyclic order with a deterministic local search (2-opt on the ring).
 * 2-opt reverses a segment, which replaces two edges; we keep the change only
 * when it reduces gender cost, so the preference (RS-06) never degrades.
 */
function improveCycle(order: DrawParticipantInput[]): DrawParticipantInput[] {
  const n = order.length
  if (n < 4) return order
  const best = [...order]
  let bestCost = cycleScore(best)
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < n - 1; i += 1) {
      for (let k = i + 2; k < n; k += 1) {
        if (i === 0 && k === n - 1) continue // would break the only two edges into same cycle reversed
        const next = best.slice(0, i + 1)
          .concat(best.slice(i + 1, k + 1).reverse())
          .concat(best.slice(k + 1))
        const nextCost = cycleScore(next)
        if (nextCost < bestCost) {
          best.splice(0, best.length, ...next)
          bestCost = nextCost
          improved = true
        }
      }
    }
  }
  return best
}

/**
 * Builds a single-cycle assignment (Hamiltonian ring).
 * Tries several deterministic candidates and keeps the one with the best gender
 * score; ties are broken by the seeded shuffle order (stable randomness).
 */
function buildSingleCycle(
  participants: DrawParticipantInput[],
  random: () => number,
): DrawParticipantInput[] {
  const n = participants.length
  if (n <= 2) return [...participants]

  const attempts = Math.min(400, Math.max(60, n * n))
  const counts = countCategories(participants)
  const maxPossible = maxCrossGenderPairs(counts.female, counts.male, counts.neutral)
  let best: DrawParticipantInput[] | null = null
  let bestCost = Number.POSITIVE_INFINITY

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = improveCycle(shuffle(participants, random))
    const cost = cycleScore(candidate)
    if (cost < bestCost) {
      best = candidate
      bestCost = cost
      const cross = n - cost
      if (cross >= maxPossible) break // cannot beat the theoretical maximum
    }
  }

  return best ?? shuffle(participants, random)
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

function cycleStats(assignments: DrawAssignmentPair[]): {
  cycleCount: number
  largestCycleSize: number
  mutualPairs: number
} {
  const next = new Map<string, string>()
  for (const a of assignments) next.set(a.giverId, a.receiverId)
  const seen = new Set<string>()
  let cycleCount = 0
  let largestCycleSize = 0
  let twoCycles = 0

  for (const start of next.keys()) {
    if (seen.has(start)) continue
    // walk the cycle
    const cycle: string[] = []
    let cur: string | undefined = start
    while (cur && !seen.has(cur)) {
      seen.add(cur)
      cycle.push(cur)
      cur = next.get(cur)
    }
    // only count if we closed a cycle starting at 'start' (it always will in a valid derangement/permutation)
    if (cycle.length > 0) {
      cycleCount += 1
      if (cycle.length > largestCycleSize) largestCycleSize = cycle.length
      if (cycle.length === 2) twoCycles += 1
    }
  }
  return { cycleCount, largestCycleSize, mutualPairs: twoCycles }
}

/**
 * Runs the draw.
 *
 * Structural rule (single ring): for n >= 3 participants the assignment is a
 * single Hamiltonian cycle covering everyone (A -> B -> ... -> A). This means
 * nobody gives back to the person they receive from and the chain never breaks.
 * For n == 2 the only valid solution is the mutual pair.
 *
 * Gender preference (RS-06) is optimized within that ring: several deterministic
 * candidate rings are evaluated and the one with the most cross-category edges
 * is kept (same seed => same result).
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
  const ordered = buildSingleCycle(participants, random)

  const size = ordered.length
  const assignments: DrawAssignmentPair[] = []
  for (let i = 0; i < size; i += 1) {
    const giver = ordered[i]!
    const receiver = ordered[(i + 1) % size]!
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
  const { cycleCount, largestCycleSize, mutualPairs } = cycleStats(assignments)
  const warnings: string[] = []

  if (oddParticipants) {
    warnings.push(
      `El número de participantes es impar (${participants.length}). El sorteo se ha realizado igualmente.`,
    )
  }
  if (participants.length <= 2) {
    warnings.push('Solo hay 2 participantes: la única asignación posible es mutua (A recibe de B y B de A).')
  } else if (cycleCount === 1) {
    warnings.push('Todos los participantes quedaron en un solo ciclo (nadie recibe de la misma persona a quien le regala).')
  } else {
    warnings.push(
      `El sorteo quedó en ${cycleCount} ciclos (el mayor tiene ${largestCycleSize} personas) y ${mutualPairs} intercambio(s) mutuo(s).`,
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
    cycleCount,
    largestCycleSize,
    mutualPairs,
    categoryCounts,
    warnings,
    exceptions,
  }
}
