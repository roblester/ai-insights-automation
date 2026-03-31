import type { WeeklyReport, InsightEntry, ReportMeta } from '@/lib/types'

// Note: these tests verify the module exports correctly and catch import errors.
// They do not exhaustively verify TypeScript union correctness (that is a compile-time check).
test('InsightEntry label union includes all four values', () => {
  const labels: InsightEntry['label'][] = [
    'TRUE_INSIGHT',
    'CANDIDATE_INSIGHT',
    'TREND',
    'OBSERVATION',
  ]
  expect(labels).toHaveLength(4)
})

test('WeeklyReport domains contain the four expected keys', () => {
  const domainKeys: Array<keyof WeeklyReport['domains']> = [
    'music',
    'aiTech',
    'culture',
    'creativeStrategy',
  ]
  expect(domainKeys).toHaveLength(4)
})

test('ReportMeta has required fields', () => {
  const meta: ReportMeta = {
    date: '2026-03-30',
    sourcesProcessed: 18,
    insightCount: 3,
    candidateCount: 5,
  }
  expect(meta.date).toBe('2026-03-30')
})
