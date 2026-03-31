import type { WeeklyReport } from '@/lib/types'

interface Props {
  synthesis: WeeklyReport['synthesis']
}

export function MacroSynthesis({ synthesis }: Props) {
  return (
    <div>
      <div className="space-y-4 mb-8">
        {synthesis.macroArguments.map((arg) => (
          <div key={arg.title} className="bg-white border border-zinc-200 rounded-lg p-7">
            <h3 className="text-xl font-bold text-zinc-900 mb-3 tracking-tight">
              {arg.title}
            </h3>
            <p className="text-[16px] text-zinc-600 leading-relaxed mb-4">{arg.argument}</p>
            <div className="flex flex-wrap gap-2">
              {arg.domains.map((d) => (
                <span
                  key={d}
                  className="font-sans text-[11px] uppercase tracking-wide bg-zinc-100 text-zinc-500 px-2.5 py-1 rounded-full"
                >
                  {d}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {synthesis.crossSourceSignals.length > 0 && (
        <div>
          <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-zinc-400 mb-4">
            Cross-Source Signals
          </p>
          <div className="space-y-3">
            {synthesis.crossSourceSignals.map((signal) => (
              <div
                key={signal.topic}
                className="border-l-[3px] border-amber-400 bg-amber-50/60 pl-5 py-4 pr-4 rounded-r-lg"
              >
                <p className="font-sans text-[11px] font-bold uppercase tracking-[0.15em] text-amber-700 mb-2">
                  {signal.topic}
                </p>
                <p className="text-[16px] italic text-zinc-700 mb-2">{signal.hypothesis}</p>
                <p className="font-sans text-xs text-zinc-400">
                  {signal.sources.map((s) => `${s.name} (${s.domain})`).join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
