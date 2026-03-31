import fs from 'fs'
import path from 'path'
import type { WeeklyReport, ReportMeta, InsightEntry } from './types'

function getReportsDir(): string {
  return process.env.REPORTS_DIR ?? path.join(process.cwd(), 'data', 'reports')
}

export function getAllReportMeta(): ReportMeta[] {
  const dir = getReportsDir()
  if (!fs.existsSync(dir)) return []

  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map((f) => {
      const date = f.replace('.json', '')
      const report = JSON.parse(
        fs.readFileSync(path.join(dir, f), 'utf-8')
      ) as WeeklyReport
      return {
        date,
        sourcesProcessed: report.metadata.sourcesProcessed,
        insightCount: countByLabel(report, 'TRUE_INSIGHT'),
        candidateCount: countByLabel(report, 'CANDIDATE_INSIGHT'),
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function getLatestReport(): WeeklyReport | null {
  const meta = getAllReportMeta()
  if (meta.length === 0) return null
  return getReportByDate(meta[0].date)
}

export function getReportByDate(date: string): WeeklyReport | null {
  const filePath = path.join(getReportsDir(), `${date}.json`)
  if (!fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as WeeklyReport
}

function countByLabel(report: WeeklyReport, label: InsightEntry['label']): number {
  return Object.values(report.domains)
    .flatMap((d) => d.insights)
    .filter((i) => i.label === label).length
}
