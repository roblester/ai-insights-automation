import type { InsightEntry } from '@/lib/types'

interface Props {
  label: InsightEntry['label']
  confidence: number
}

const STYLES: Record<InsightEntry['label'], string> = {
  TRUE_INSIGHT: 'bg-zinc-900 text-white',
  CANDIDATE_INSIGHT: 'bg-amber-400 text-amber-900',
  TREND: 'bg-zinc-200 text-zinc-500',
  OBSERVATION: 'bg-zinc-100 text-zinc-400',
}

export function ConfidenceBadge({ label, confidence }: Props) {
  return (
    <div className="flex items-center gap-3">
      <span
        data-label={label}
        className={`inline-block text-[10px] font-bold tracking-[0.15em] uppercase px-2.5 py-0.5 rounded ${STYLES[label]}`}
      >
        {label.replace(/_/g, ' ')}
      </span>
      <span className="font-sans text-xs text-zinc-400">{confidence} / 5</span>
    </div>
  )
}
