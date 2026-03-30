# Cultural Insight Engine — Design Spec
**Date:** 2026-03-30
**Status:** Approved, pending implementation

---

## Overview

A Claude Code scheduled pipeline that ingests 10–25 newsletters from Gmail weekly, runs them through a 3-stage agentic pipeline (Harvest → Analyze → Edit), and deploys a static HTML report to Vercel. The system produces a `/latest` page (always the most recent run) and a timestamped `/archive` for every past run.

The intellectual core is the insight scaffolding framework (`docs/insights-framework/insight-scaffolding-v1.md`), which defines what a genuine cultural insight is, how to classify signals, and how to score candidates. Agents 2 and 3 both operate against this framework explicitly.

---

## Key Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Repo structure | Monorepo | Pipeline, data, and renderer versioned together. One deploy path. |
| Frontend | Next.js (App Router) | Native Vercel integration, SSG, clean growth path. |
| Agents | Claude Code subagents | Native to scheduled task runtime, MCP tool access, clean stage isolation. |
| Data store | JSON files in `/data/reports/` | No database needed. Files are the audit trail. |
| Sender management | Config file + Gmail label | Config is primary; label is on-ramp for ad-hoc additions. |
| Scheduling | Weekly cron + `/pipeline` command | Automated runs with manual override capability. |
| Deployment | Vercel git integration | Push to `main` triggers rebuild. No deploy hook needed. |

---

## Project Structure

```
ai-insights-automation/
├── app/                          # Next.js App Router
│   ├── layout.tsx
│   ├── page.tsx                  # Redirects to /latest
│   ├── latest/
│   │   └── page.tsx              # Renders most recent report
│   └── archive/
│       ├── page.tsx              # Index of all past reports
│       └── [date]/
│           └── page.tsx          # Individual archived report
├── components/
│   ├── ReportLayout.tsx
│   ├── InsightCard.tsx           # observation → behavior → insight hierarchy
│   ├── MacroSynthesis.tsx
│   ├── DomainBreakdown.tsx
│   └── ConfidenceBadge.tsx
├── data/
│   └── reports/
│       └── YYYY-MM-DD.json       # One file per pipeline run
├── config/
│   ├── newsletters.yaml          # Sender list + domain categories
│   └── pipeline.yaml             # Lookback window, model settings, thresholds
├── docs/
│   ├── insights-framework/
│   │   └── insight-scaffolding-v1.md
│   └── superpowers/
│       └── specs/
│           └── 2026-03-30-cultural-insight-engine-design.md
├── lib/
│   ├── data.ts                   # getLatestReport(), getReportByDate(), getAllReports()
│   └── types.ts                  # TypeScript interfaces for report schema
├── public/
├── next.config.js
├── package.json
└── tailwind.config.js
```

---

## Report JSON Schema

This is the contract between the pipeline agents and the frontend. Agent 3 produces this; Next.js renders it. All agents write to the same file, enriching it in stages.

```typescript
interface WeeklyReport {
  metadata: {
    date: string;                  // "2026-03-30"
    dateRange: { start: string; end: string };
    sourcesProcessed: number;
    pipelineVersion: string;
  };

  synthesis: {
    macroArguments: MacroArgument[];       // 2–3 big-picture narratives from Agent 3
    crossSourceSignals: CrossSourceSignal[];
  };

  domains: {
    music: DomainSection;
    aiTech: DomainSection;
    culture: DomainSection;
    creativeStrategy: DomainSection;
  };

  observations: Observation[];             // Things that didn't make the cut
  sources: SourceMeta[];                   // Raw source metadata from Agent 1
}

interface MacroArgument {
  title: string;
  argument: string;                        // 2–3 sentence synthesis
  supportingInsights: string[];            // Insight IDs
  domains: string[];
}

interface CrossSourceSignal {
  topic: string;
  sources: { name: string; domain: string }[];
  pattern: string;
  hypothesis: string;
}

interface DomainSection {
  insights: InsightEntry[];
}

interface InsightEntry {
  id: string;                              // "insight-2026-03-30-001"
  label: "TRUE_INSIGHT" | "CANDIDATE_INSIGHT" | "TREND";
  confidence: number;                      // 0–5
  domain: string;
  sources: string[];

  observation: string;
  behavior: string;
  insight: string;

  tension: string;
  territory: string[];                     // 2–3 creative directions

  verificationNotes: {
    physicalReaction:      { score: 0 | 1; rationale: string };
    holdsTension:          { score: 0 | 1; rationale: string };
    generatesTerritory:    { score: 0 | 1; rationale: string };
    survivesAbstraction:   { score: 0 | 1; rationale: string };
    uncomfortableToSay:    { score: 0 | 1; rationale: string };
  };
}

interface Observation {
  source: string;
  domain: string;
  content: string;
  whyNotPromoted: string;
}

interface SourceMeta {
  name: string;
  sender: string;
  receivedDate: string;
  domain: string;
  wordCount: number;
}
```

---

## The Pipeline

### Orchestrator
Invoked by the `/pipeline` slash command or the weekly scheduled task. Responsible for sequencing the three agents and committing output.

**Steps:**
1. Determine date range (default: last 7 days; configurable via `config/pipeline.yaml` or `--days` flag)
2. Derive output path: `data/reports/YYYY-MM-DD.json`
3. Dispatch Agent 1 (Harvester), await completion
4. Dispatch Agent 2 (Analyst) with output path, await completion
5. Dispatch Agent 3 (Editor) with output path, await completion
6. Commit final JSON, push to `main`
7. Vercel detects push, rebuilds, deploys

On failure at any stage: write error log, stop. No partial reports committed. Previous `/latest` remains unchanged.

---

### Agent 1 — The Harvester

**Role:** Pure extraction. No interpretation.

**Input:** `config/newsletters.yaml` (sender list + domain mapping), date range
**Tools:** Gmail MCP (`gmail_search_messages`, `gmail_read_message`), file system
**Output:** `data/reports/YYYY-MM-DD.json` (partial — `sources` array populated)

**Process:**
1. Read sender list and Gmail label from config
2. Search Gmail: messages from configured senders in date range
3. Search Gmail: messages with the designated label (on-ramp for ad-hoc sources)
4. Deduplicate (a sender may appear in both)
5. For each email: extract body text, strip HTML noise (footers, unsubscribe links, ads, nav elements). Claude handles this extraction — no programmatic HTML parser needed.
6. Write structured array: `[{ name, sender, receivedDate, domain, rawContent, wordCount }]`

**Design note:** The agent is instructed to be aggressive about noise removal. If in doubt, cut it. The goal is clean prose that Agent 2 can reason over.

---

### Agent 2 — The Analyst

**Role:** Apply the insight scaffolding framework to each newsletter. No synthesis yet — that's Agent 3's job.

**Input:** Agent 1's JSON output path; insight scaffolding framework (injected into system prompt)
**Tools:** File system (read/write)
**Output:** Enriched JSON with `domains` populated, `observations` partially populated. `synthesis` left empty.

**Process:**
1. Read harvested JSON
2. For each newsletter, identify:
   - Raw observations (facts, data points, reported events)
   - Behavioral signals (what people are doing in response)
   - Candidate insights (the explanatory layer — why the behavior exists)
3. Classify each finding: `OBSERVATION`, `TREND`, or `CANDIDATE_INSIGHT`
4. Run fake insight checks (flattery trap, trend-dressed-as-truth, brand brief in disguise, obvious reframed, self-explaining data point)
5. Flag cross-source patterns when ≥2 newsletters converge on the same territory
6. For each `CANDIDATE_INSIGHT`: populate the full `InsightEntry` structure including `observation`, `behavior`, `insight`, `tension`, `territory`. Leave `verificationNotes` empty (Agent 3's job).
7. Write enriched JSON

**Key principle:** Agent 2 shows its classification reasoning explicitly. This is the layer that gets reviewed during the eval loop.

---

### Agent 3 — The Editor

**Role:** Synthesis and verification.

**Input:** Agent 2's enriched JSON path; insight scaffolding framework (injected into system prompt)
**Tools:** File system (read/write)
**Output:** Final JSON matching the complete schema

**Process:**
1. **Synthesize:** Read all domain sections. Find connective tissue across domains. Construct 2–3 `MacroArgument` objects — the big narratives the week's newsletters are collectively making. Populate `synthesis.crossSourceSignals` from Agent 2's flags.
2. **Verify:** For each `CANDIDATE_INSIGHT`, score against the 5 recognition signatures (0–1 each). Write `verificationNotes` with rationale per signature.
3. **Classify final labels:**
   - Score 4–5 → `TRUE_INSIGHT`
   - Score 3 → remains `CANDIDATE_INSIGHT` (for manual review)
   - Score 0–2 → demote to `TREND` or `OBSERVATION`
4. **Curate observations:** Populate `observations` array with demoted entries. Include `whyNotPromoted` explanation for each.
5. Write final JSON

**MVP note:** Verification is flagging only. No hard rejection threshold. That comes after 4–6 weeks of eval data and manual review.

---

## Frontend (Next.js)

### Pages

**`/`** — Redirects to `/latest`

**`/latest`** — Renders the most recent report. Sections in order:
1. Header (date range, sources processed, counts by confidence tier)
2. Macro Synthesis (2–3 macro arguments with domain tags)
3. Cross-Source Signals
4. Domain Breakdowns (Music, AI & Tech, Culture, Creative Strategy) — insights sorted by confidence descending
5. Still Just Observations (lighter visual treatment, `whyNotPromoted` shown)

**`/archive`** — Index of all past reports, sorted by date descending. Quick stats per run.

**`/archive/[date]`** — Same layout as `/latest` for a specific date

### Design Language
Editorial document aesthetic. Clean typography, generous whitespace, readable at a glance but detailed on inspection. Key treatments:
- Insight cards show the full observation → behavior → insight hierarchy visually with progressive indentation/weight
- Confidence badges: `TRUE_INSIGHT` = solid black, `CANDIDATE_INSIGHT` = amber, `TREND` = muted
- Verification notes expandable per card (collapsed by default)
- Territory suggestions as inline tags

### Data Layer
All pages statically generated at build time. `lib/data.ts` reads from `data/reports/` and exports:
- `getLatestReport(): WeeklyReport`
- `getReportByDate(date: string): WeeklyReport`
- `getAllReportMeta(): ReportMeta[]` (for archive index)

No client-side data fetching.

---

## Deployment & Scheduling

### Vercel
- Monorepo root is the Next.js project
- Standard Vercel git integration on `main` branch
- Push triggers rebuild → SSG reads all JSON files → static pages regenerated
- Deploy time: ~30–60 seconds after push
- No database, no server-side rendering, no deploy webhook needed

### Scheduling
- **Weekly cron:** Monday morning (configurable). Implemented as a Claude Code scheduled task via the `schedule` skill.
- **Manual trigger:** `/pipeline` slash command. Same orchestrator, callable anytime.
- **Date range override:** `/pipeline --days 14` for catch-up runs
- **Config:** `config/pipeline.yaml` holds defaults (lookback days, model preferences, future threshold settings)

### Error Handling (MVP)
- Pipeline failure at any stage = stop, write error log, no commit
- Previous report stays at `/latest` unchanged
- No retry logic in MVP — failures are surfaced manually
- Each agent writes an intermediate file before enriching — debugging is possible by inspecting intermediate state

---

## Config Files

### `config/newsletters.yaml`
```yaml
gmail_label: "insight-pipeline"   # On-ramp label for ad-hoc additions

senders:
  - email: editor@trapital.co
    name: Trapital
    domain: music

  - email: ben@stratechery.com
    name: Stratechery
    domain: aiTech

  # ... additional senders
```

### `config/pipeline.yaml`
```yaml
lookback_days: 7
pipeline_version: "0.1.0"

# Future: confidence thresholds for hard filtering
# thresholds:
#   true_insight: 4
#   candidate_insight: 3
```

---

## The Eval Loop (Post-MVP)

After each weekly run, spend 15 minutes reviewing Agent 2's classification reasoning for a sample of entries. Mark each as: correct / too generous / too conservative.

After 4–6 runs:
- Identify systematic biases in the classification (e.g., Agent 2 consistently over-promotes music observations)
- Tighten Agent 3's verification prompts to correct for them
- Once patterns stabilize, set hard threshold: entries below score X are rejected, not just demoted

The insight scaffolding becomes the rubric. The eval process calibrates it to your specific domains and sensibility.

---

## Build Order

1. Initialize Next.js project, set up Vercel, confirm git integration works
2. Create `config/newsletters.yaml` and `config/pipeline.yaml` with initial sender list
3. Define `lib/types.ts` (the full schema) — this is the contract everything else builds to
4. Build Agent 1 (Harvester) with a small test set (5 newsletters)
5. Build Agent 2 (Analyst) with scaffolding framework injected; review output manually
6. Build Agent 3 (Editor) verification pass with confidence flagging
7. Build Next.js report pages and components
8. Wire orchestrator, confirm end-to-end run
9. First Vercel deploy
10. Set up scheduled task; run 4 weeks
11. Eval classifications; tune Agent 3 prompts
12. Move toward hard threshold rejection logic

---

## Out of Scope (MVP)

- Auto-promotion of Gmail-label sources to config after N runs
- Hard rejection threshold (comes after eval data)
- Search or filtering on archive pages
- Authentication for the report (public by default)
- Retry logic on pipeline failures
- Multi-user or shared access
