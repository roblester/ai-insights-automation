import Link from 'next/link'
import { getAllReportMeta } from '@/lib/data'

export const dynamic = 'force-static'

export default function ArchivePage() {
  const reports = getAllReportMeta()

  return (
    <div className="max-w-3xl mx-auto px-8 py-14">
      <nav className="flex justify-between items-center font-sans text-sm text-zinc-400 mb-10 pb-4 border-b border-zinc-100">
        <span className="text-[11px] uppercase tracking-[0.2em]">Cultural Insight Engine</span>
        <div className="flex gap-5">
          <Link href="/latest" className="hover:text-zinc-900 transition-colors">Latest</Link>
          <Link href="/archive" className="text-zinc-900 font-semibold">Archive</Link>
        </div>
      </nav>

      <div className="border-b-2 border-zinc-900 pb-7 mb-12">
        <h1 className="text-3xl font-bold tracking-tight">Archive</h1>
        <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-zinc-400 mt-2">
          {reports.length} report{reports.length !== 1 ? 's' : ''}
        </p>
      </div>

      {reports.length === 0 ? (
        <p className="text-zinc-400 italic">No reports yet.</p>
      ) : (
        <div className="divide-y divide-zinc-100">
          {reports.map((r) => (
            <Link
              key={r.date}
              href={`/archive/${r.date}`}
              className="flex justify-between items-center py-5 hover:bg-zinc-50 -mx-4 px-4 rounded-lg transition-colors group"
            >
              <div>
                <p className="font-semibold text-zinc-900 group-hover:underline">{r.date}</p>
                <p className="font-sans text-sm text-zinc-400 mt-0.5">
                  {r.sourcesProcessed} sources · {r.insightCount} insights · {r.candidateCount} candidates
                </p>
              </div>
              <span className="font-sans text-zinc-300 group-hover:text-zinc-600">→</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
