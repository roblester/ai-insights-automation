import type { DomainSection } from '@/lib/types'
import { InsightCard } from './InsightCard'

interface Props {
  label: string
  section: DomainSection
}

export function DomainBreakdown({ label, section }: Props) {
  const sorted = [...section.insights].sort((a, b) => b.confidence - a.confidence)

  return (
    <div className="mb-10">
      <p className="font-sans text-[13px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mb-5">
        {label}
      </p>
      {sorted.length === 0 ? (
        <p className="text-sm text-zinc-400 italic">No insights this week.</p>
      ) : (
        sorted.map((insight) => <InsightCard key={insight.id} insight={insight} />)
      )}
    </div>
  )
}
