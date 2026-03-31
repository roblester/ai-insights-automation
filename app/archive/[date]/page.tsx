import { notFound } from 'next/navigation'
import { getReportByDate, getAllReportMeta } from '@/lib/data'
import { ReportLayout } from '@/components/ReportLayout'

export const dynamic = 'force-static'

export async function generateStaticParams() {
  const reports = getAllReportMeta()
  return reports.map((r) => ({ date: r.date }))
}

export default async function ArchiveReportPage({
  params,
}: {
  params: Promise<{ date: string }>
}) {
  const { date } = await params
  const report = getReportByDate(date)
  if (!report) notFound()
  return <ReportLayout report={report} />
}
