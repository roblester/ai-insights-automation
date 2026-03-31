# Cultural Insight Engine

A weekly newsletter intelligence pipeline that ingests 10–25 newsletters from Gmail, runs them through a 3-stage agentic pipeline (Harvest → Analyze → Edit), and publishes a static report to Vercel at `/latest` and `/archive/[date]`.

## How It Works

```
Gmail newsletters
      ↓
  /pipeline (Claude Code command)
      ↓
  Agent 1: Harvester  — extracts and cleans raw content
      ↓
  Agent 2: Analyst    — classifies signals using the insight scaffolding framework
      ↓
  Agent 3: Editor     — scores, promotes/demotes, writes macro synthesis
      ↓
  data/reports/YYYY-MM-DD.json  →  git push  →  Vercel rebuild
      ↓
  /latest  (always the most recent report)
  /archive (index of all past reports)
```

## Stack

- **Next.js 16.2.1** — App Router, SSG (`force-static`)
- **Tailwind CSS v4** — CSS-based config (`@import "tailwindcss"`)
- **TypeScript** — strict mode
- **Jest 30** + `@testing-library/react` — component and data helper tests
- **Claude Code** — agent definitions in `.claude/agents/`, pipeline command in `.claude/commands/`
- **Gmail MCP** — newsletter extraction
- **Vercel** — static deployment, auto-rebuilds on push to `main`

## Project Structure

```
.claude/
  agents/
    harvester.md       # Agent 1: Gmail extraction
    analyst.md         # Agent 2: Insight classification
    editor.md          # Agent 3: Synthesis + verification
  commands/
    pipeline.md        # /pipeline orchestrator command
app/
  page.tsx             # Redirects to /latest
  latest/page.tsx      # Latest report (SSG)
  archive/page.tsx     # Archive index (SSG)
  archive/[date]/page.tsx  # Dated report (SSG)
components/
  ConfidenceBadge.tsx  # Label + confidence score badge
  InsightCard.tsx      # Full insight entry with expandable verification
  MacroSynthesis.tsx   # Macro arguments + cross-source signals
  DomainBreakdown.tsx  # Domain section with sorted insights
  ReportLayout.tsx     # Full report composition
config/
  newsletters.yaml     # Newsletter senders + Gmail label
  pipeline.yaml        # Lookback days, pipeline version
data/
  reports/             # Weekly JSON reports (committed, triggers Vercel rebuild)
  errors/              # Pipeline error logs
docs/
  insights-framework/
    insight-scaffolding-v1.md  # The insight classification framework (agents read this)
lib/
  types.ts             # TypeScript schema (WeeklyReport, InsightEntry, etc.)
  data.ts              # Report file helpers (getAllReportMeta, getLatestReport, etc.)
__tests__/
  components/          # Component tests
  lib/                 # Data helper tests
  fixtures/            # Test report JSON
```

## Running the Pipeline

In a Claude Code session from this project directory:

```
/pipeline
```

Optional: override the lookback window:

```
/pipeline --days 14
```

The command will:
1. Dispatch the Harvester to fetch newsletters from Gmail
2. Dispatch the Analyst to classify signals
3. Dispatch the Editor to synthesize and verify
4. Commit `data/reports/YYYY-MM-DD.json` and push to `main`
5. Vercel rebuilds automatically — report is live at `/latest` within ~60 seconds

## Setup

### 1. Configure newsletters

Edit `config/newsletters.yaml` and add your newsletter senders:

```yaml
gmail_label: "insight-pipeline"

senders:
  - email: newsletter@example.com
    name: "Newsletter Name"
    domain: music  # music | aiTech | culture | creativeStrategy
```

Apply a Gmail label called `insight-pipeline` to incoming newsletters so the Harvester can find them.

### 2. Deploy to Vercel

Push to GitHub, then import the repo at [vercel.com](https://vercel.com). Next.js is auto-detected. The git integration means every push to `main` triggers a rebuild.

### 3. Schedule weekly runs

In a Claude Code session:

```
/schedule
```

Configure: every Monday at 8:00 AM, command `/pipeline`.

## Development

```bash
npm run dev     # dev server at localhost:3000
npm test        # run all tests
npm run build   # production build (verifies SSG)
```

## Insight Classification

The pipeline applies a framework defined in `docs/insights-framework/insight-scaffolding-v1.md`. The five recognition signatures:

1. **Physical reaction** — produces a wince, laugh, or "oh god that's me"
2. **Holds tension** — contains a genuine contradiction
3. **Generates territory** — opens multiple creative directions
4. **Survives abstraction** — holds across categories
5. **Uncomfortable to say** — names something people do but don't admit

Confidence score = sum of signatures (0–5). Threshold: 4–5 → `TRUE_INSIGHT`, 3 → `CANDIDATE_INSIGHT`, 0–2 → demoted to observation.
