import { notFound } from 'next/navigation'
import { getLatestReport } from '@/lib/data'
import { ReportLayout } from '@/components/ReportLayout'

export const dynamic = 'force-static'

export default function LatestPage() {
  const report = getLatestReport()
  if (!report) notFound()
  return <ReportLayout report={report} />
}
