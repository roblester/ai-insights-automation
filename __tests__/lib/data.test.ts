import path from 'path'
import { getLatestReport, getReportByDate, getAllReportMeta } from '@/lib/data'

// Point the data helpers at the test fixture directory
process.env.REPORTS_DIR = path.join(__dirname, '../fixtures')

describe('getAllReportMeta', () => {
  it('returns an array with one entry for the fixture', () => {
    const meta = getAllReportMeta()
    expect(meta).toHaveLength(1)
    expect(meta[0].date).toBe('2026-03-30')
  })

  it('includes sourcesProcessed, insightCount, candidateCount', () => {
    const [meta] = getAllReportMeta()
    expect(meta.sourcesProcessed).toBe(7)   // fixture has 7 sources
    expect(meta.insightCount).toBe(2)        // TRUE_INSIGHT entries in fixture
    expect(meta.candidateCount).toBe(1)      // CANDIDATE_INSIGHT entries in fixture
  })

  it('sorts by date descending', () => {
    const meta = getAllReportMeta()
    for (let i = 1; i < meta.length; i++) {
      expect(meta[i - 1].date >= meta[i].date).toBe(true)
    }
  })
})

describe('getLatestReport', () => {
  it('returns the most recent report', () => {
    const report = getLatestReport()
    expect(report).not.toBeNull()
    expect(report!.metadata.date).toBe('2026-03-30')
  })
})

describe('getReportByDate', () => {
  it('returns report for a known date', () => {
    const report = getReportByDate('2026-03-30')
    expect(report).not.toBeNull()
    expect(report!.metadata.sourcesProcessed).toBe(7)
  })

  it('returns null for an unknown date', () => {
    const report = getReportByDate('1999-01-01')
    expect(report).toBeNull()
  })
})
