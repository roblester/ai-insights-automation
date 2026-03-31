'use client'

import { useState } from 'react'
import type { InsightEntry } from '@/lib/types'
import { ConfidenceBadge } from './ConfidenceBadge'

interface Props {
  insight: InsightEntry
}

const VERIFICATION_LABELS: Record<keyof InsightEntry['verificationNotes'], string> = {
  physicalReaction: 'Physical reaction',
  holdsTension: 'Holds tension',
  generatesTerritory: 'Generates territory',
  survivesAbstraction: 'Survives abstraction',
  uncomfortableToSay: 'Uncomfortable to say',
}

export function InsightCard({ insight }: Props) {
  const [showVerification, setShowVerification] = useState(false)

  return (
    <div className="bg-white border border-zinc-200 rounded-lg p-6 mb-4">
      <div className="flex items-start justify-between mb-5">
        <ConfidenceBadge label={insight.label} confidence={insight.confidence} />
      </div>

      {/* Hierarchy */}
      <div className="space-y-3 mb-5">
        <div>
          <p className="font-sans text-[10px] uppercase tracking-[0.15em] text-zinc-400 mb-1">
            Observation
          </p>
          <p className="text-sm text-zinc-500 pl-4 border-l-2 border-zinc-200">
            {insight.observation}
          </p>
        </div>
        <div>
          <p className="font-sans text-[10px] uppercase tracking-[0.15em] text-zinc-400 mb-1">
            Behavior
          </p>
          <p className="text-[15px] text-zinc-600 pl-4 border-l-2 border-zinc-300">
            {insight.behavior}
          </p>
        </div>
        <div>
          <p className="font-sans text-[10px] uppercase tracking-[0.15em] text-zinc-400 mb-1">
            Insight
          </p>
          <p className="text-lg font-semibold text-zinc-900 pl-4 border-l-[3px] border-zinc-900 leading-snug">
            {insight.insight}
          </p>
        </div>
      </div>

      {/* Tension */}
      <div className="bg-zinc-50 rounded p-3 mb-4">
        <p className="font-sans text-[10px] uppercase tracking-[0.15em] text-zinc-400 mb-1">
          Tension
        </p>
        <p className="text-sm italic text-zinc-600">{insight.tension}</p>
      </div>

      {/* Territory */}
      <div className="flex flex-wrap gap-2 mb-4">
        {insight.territory.map((t) => (
          <span
            key={t}
            className="font-sans text-[11px] bg-zinc-100 text-zinc-500 px-3 py-1 rounded-full"
          >
            {t}
          </span>
        ))}
      </div>

      {/* Verification toggle */}
      <button
        onClick={() => setShowVerification((v) => !v)}
        className="font-sans text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
      >
        Verification details {showVerification ? '↑' : '↓'}
      </button>

      {showVerification && (
        <div className="mt-3 pt-3 border-t border-zinc-100 space-y-2">
          {(Object.keys(VERIFICATION_LABELS) as Array<keyof InsightEntry['verificationNotes']>).map(
            (key) => {
              const { score, rationale } = insight.verificationNotes[key]
              return (
                <div key={key} className="flex items-start gap-3 font-sans text-xs">
                  <span className="flex-none w-[180px] text-zinc-400">
                    {VERIFICATION_LABELS[key]}
                  </span>
                  <span
                    className={`flex-none w-6 text-center font-bold ${score ? 'text-zinc-900' : 'text-zinc-300'}`}
                  >
                    {score}
                  </span>
                  <span className="text-zinc-400">{rationale}</span>
                </div>
              )
            }
          )}
        </div>
      )}

      {/* Source */}
      <p className="font-sans text-[11px] text-zinc-300 mt-3">
        {insight.sources.join(', ')}
      </p>
    </div>
  )
}
