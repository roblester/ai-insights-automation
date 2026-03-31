/** The four newsletter domains this system processes. */
export type Domain = 'music' | 'aiTech' | 'culture' | 'creativeStrategy'

export interface WeeklyReport {
  metadata: {
    date: string
    dateRange: { start: string; end: string }
    /** Total emails scanned in the lookback window (may exceed sources.length if some were skipped). */
    sourcesProcessed: number
    pipelineVersion: string
  }
  synthesis: {
    macroArguments: MacroArgument[]
    crossSourceSignals: CrossSourceSignal[]
  }
  domains: {
    music: DomainSection
    aiTech: DomainSection
    culture: DomainSection
    creativeStrategy: DomainSection
  }
  observations: Observation[]
  sources: SourceMeta[]
}

export interface MacroArgument {
  title: string
  argument: string
  supportingInsights: string[]
  domains: Domain[]
}

export interface CrossSourceSignal {
  topic: string
  sources: { name: string; domain: Domain }[]
  pattern: string
  hypothesis: string
}

export interface DomainSection {
  insights: InsightEntry[]
}

export interface InsightEntry {
  id: string
  label: 'TRUE_INSIGHT' | 'CANDIDATE_INSIGHT' | 'TREND' | 'OBSERVATION'
  /** Verification score 1–5. 4–5 = TRUE_INSIGHT, 3 = CANDIDATE_INSIGHT, 0–2 = demoted. */
  confidence: 0 | 1 | 2 | 3 | 4 | 5
  domain: Domain
  sources: string[]
  observation: string
  behavior: string
  insight: string
  tension: string
  territory: string[]
  verificationNotes: {
    physicalReaction: { score: 0 | 1; rationale: string }
    holdsTension: { score: 0 | 1; rationale: string }
    generatesTerritory: { score: 0 | 1; rationale: string }
    survivesAbstraction: { score: 0 | 1; rationale: string }
    uncomfortableToSay: { score: 0 | 1; rationale: string }
  }
}

export interface Observation {
  source: string
  domain: Domain
  content: string
  whyNotPromoted: string
}

export interface SourceMeta {
  name: string
  sender: string
  receivedDate: string
  domain: Domain
  wordCount: number
  rawContent: string  // pipeline-internal field; present in JSON, used by Analyst agent
}

export interface ReportMeta {
  date: string
  sourcesProcessed: number
  insightCount: number
  candidateCount: number
}
