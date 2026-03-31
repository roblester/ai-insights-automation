import type { WeeklyReport } from '@/lib/types'
import { MacroSynthesis } from './MacroSynthesis'
import { DomainBreakdown } from './DomainBreakdown'
import Link from 'next/link'

interface Props {
  report: WeeklyReport
}

const DOMAIN_LABELS: Record<keyof WeeklyReport['domains'], string> = {
  music: 'Music & the Music Industry',
  aiTech: 'AI & Technology',
  culture: 'Culture & Society',
  creativeStrategy: 'Creative Strategy & Advertising',
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-zinc-400 mt-14 mb-6 pb-2 border-b border-zinc-200">
      {children}
    </p>
  )
}

export function ReportLayout({ report }: Props) {
  const { metadata, synthesis, domains, observations } = report
  const start = new Date(metadata.dateRange.start).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  })
  const end = new Date(metadata.dateRange.end).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  // Extract insight counts using DOMAIN_LABELS keys to stay in sync
  const allInsights = (Object.keys(DOMAIN_LABELS) as Array<keyof WeeklyReport['domains']>).flatMap(
    (key) => domains[key].insights
  )
  const trueInsightCount = allInsights.filter((i) => i.label === 'TRUE_INSIGHT').length
  const candidateCount = allInsights.filter((i) => i.label === 'CANDIDATE_INSIGHT').length

  return (
    <div className="max-w-3xl mx-auto px-8 py-14">
      {/* Nav */}
      <nav className="flex justify-between items-center font-sans text-sm text-zinc-400 mb-10 pb-4 border-b border-zinc-100">
        <span className="text-[11px] uppercase tracking-[0.2em]">Cultural Insight Engine</span>
        <div className="flex gap-5">
          <Link href="/latest" className="hover:text-zinc-900 transition-colors">
            Latest
          </Link>
          <Link href="/archive" className="hover:text-zinc-900 transition-colors">
            Archive
          </Link>
        </div>
      </nav>

      {/* Header */}
      <div className="border-b-2 border-zinc-900 pb-7 mb-12">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Week of {start} &ndash; {end}
        </h1>
        <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-zinc-400">
          Cultural Insight Report
        </p>
        <div className="flex gap-6 mt-4 font-sans text-sm text-zinc-400">
          <span>{metadata.sourcesProcessed} sources</span>
          <span>{trueInsightCount} true insights</span>
          <span>{candidateCount} candidates</span>
        </div>
      </div>

      {/* Macro Synthesis */}
      <SectionHeader>Macro Synthesis</SectionHeader>
      <MacroSynthesis synthesis={synthesis} />

      {/* Domain Breakdowns */}
      <SectionHeader>Domain Breakdowns</SectionHeader>
      {(Object.keys(DOMAIN_LABELS) as Array<keyof WeeklyReport['domains']>).map((key) => (
        <DomainBreakdown key={key} label={DOMAIN_LABELS[key]} section={domains[key]} />
      ))}

      {/* Observations */}
      {observations.length > 0 && (
        <>
          <SectionHeader>Still Just Observations</SectionHeader>
          <div className="bg-white border border-zinc-200 rounded-lg divide-y divide-zinc-100">
            {observations.map((obs) => (
              <div key={`${obs.source}-${obs.content.slice(0, 20)}`} className="px-7 py-5">
                <p className="text-[15px] text-zinc-600 mb-1">{obs.content}</p>
                <p className="font-sans text-xs italic text-zinc-400 mb-1">{obs.whyNotPromoted}</p>
                <p className="font-sans text-[11px] text-zinc-300">
                  {obs.domain} · {obs.source}
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Footer */}
      <p className="font-sans text-xs text-zinc-300 text-center mt-16">
        Cultural Insight Engine {metadata.pipelineVersion} · Generated {metadata.date}
      </p>
    </div>
  )
}
