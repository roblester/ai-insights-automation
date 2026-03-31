# Cultural Insight Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js static site + 3-agent Claude Code pipeline that ingests newsletters from Gmail weekly, classifies cultural insights using the scaffolding framework, and deploys a readable HTML report to Vercel.

**Architecture:** Monorepo — Next.js app (SSG) + pipeline agent definitions + JSON data files all in one repo. The pipeline writes `data/reports/YYYY-MM-DD.json`, commits, pushes to `main`, and Vercel rebuilds automatically. Three Claude Code subagents (Harvester → Analyst → Editor) run in sequence, each enriching the same JSON file.

**Tech Stack:** Next.js 16.2.1 (App Router, SSG), TypeScript, Tailwind CSS v4 (configured via CSS, no tailwind.config.ts), Jest + @testing-library/react, js-yaml, Claude Code subagents, Gmail MCP, Vercel git integration.

---

## File Map

**Created:**
```
next.config.ts
jest.config.js
jest.setup.ts
app/layout.tsx
app/globals.css
app/page.tsx
app/latest/page.tsx
app/archive/page.tsx
app/archive/[date]/page.tsx
components/ConfidenceBadge.tsx
components/InsightCard.tsx
components/MacroSynthesis.tsx
components/DomainBreakdown.tsx
components/ReportLayout.tsx
lib/types.ts
lib/data.ts
data/reports/.gitkeep
data/reports/2026-03-30.json          ← sample data for dev/testing
data/errors/.gitkeep
config/newsletters.yaml
config/pipeline.yaml
__tests__/lib/data.test.ts
__tests__/fixtures/sample-report.json
__tests__/components/ConfidenceBadge.test.tsx
__tests__/components/InsightCard.test.tsx
__tests__/components/MacroSynthesis.test.tsx
__tests__/components/DomainBreakdown.test.tsx
.claude/agents/harvester.md
.claude/agents/analyst.md
.claude/agents/editor.md
.claude/commands/pipeline.md
```

**Modified:**
```
package.json   (add jest deps, scripts)
.gitignore     (already exists — add node_modules, .next)
```

---

### Task 1: Initialize Next.js Project

**Files:**
- Creates: `package.json`, `next.config.ts`, `tailwind.config.ts`, `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, and scaffolded structure

- [ ] **Step 1: Run create-next-app in the existing directory**

```bash
cd "B:/WORK_Active/Development/ai-insights-automation"
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --yes
```

Expected: scaffolds Next.js 15 project. It will warn about existing files (`.gitignore`, `docs/`) — that's fine, it won't overwrite them.

- [ ] **Step 2: Delete the default boilerplate content**

Delete these files — they're placeholder content from the scaffold, not needed:
```bash
rm app/favicon.ico
rm -rf public/
rm app/page.tsx        # we'll write this from scratch in Task 6
```

- [ ] **Step 3: Update .gitignore to add Next.js entries**

Open `.gitignore` and confirm it contains (add if missing):
```
node_modules/
.next/
.superpowers/
.claude/
```

- [ ] **Step 4: Create the data directories**

```bash
mkdir -p data/reports
touch data/reports/.gitkeep
mkdir -p data/errors
touch data/errors/.gitkeep
```

- [ ] **Step 5: Verify the dev server starts**

```bash
npm run dev
```

Expected: server starts at `http://localhost:3000`. No errors. Ctrl+C to stop.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: initialize Next.js 15 project with App Router and Tailwind"
```

---

### Task 2: Configure Jest

**Files:**
- Create: `jest.config.js`, `jest.setup.ts`
- Modify: `package.json`

- [ ] **Step 1: Install Jest dependencies**

```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom jest-environment-jsdom @types/jest
```

- [ ] **Step 2: Create `jest.config.js`**

```js
const nextJest = require('next/jest')

const createJestConfig = nextJest({ dir: './' })

module.exports = createJestConfig({
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testEnvironment: 'jest-environment-jsdom',
  testPathPattern: ['__tests__'],
})
```

- [ ] **Step 3: Create `jest.setup.ts`**

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 4: Add test script to `package.json`**

In `package.json`, add to the `"scripts"` section:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 5: Create the test directories**

```bash
mkdir -p __tests__/lib
mkdir -p __tests__/components
mkdir -p __tests__/fixtures
```

- [ ] **Step 6: Write a smoke test to verify Jest works**

Create `__tests__/smoke.test.ts`:
```ts
test('jest is configured correctly', () => {
  expect(1 + 1).toBe(2)
})
```

- [ ] **Step 7: Run the smoke test**

```bash
npm test
```

Expected output:
```
PASS __tests__/smoke.test.ts
  ✓ jest is configured correctly
```

- [ ] **Step 8: Delete the smoke test**

```bash
rm __tests__/smoke.test.ts
```

- [ ] **Step 9: Commit**

```bash
git add jest.config.js jest.setup.ts package.json __tests__/
git commit -m "feat: configure Jest with @testing-library/react"
```

---

### Task 3: Config Files

**Files:**
- Create: `config/newsletters.yaml`, `config/pipeline.yaml`

- [ ] **Step 1: Install js-yaml**

```bash
npm install js-yaml
npm install --save-dev @types/js-yaml
```

- [ ] **Step 2: Create `config/newsletters.yaml`**

```yaml
# Gmail label used as an on-ramp for ad-hoc newsletter sources.
# Any email with this label is included in addition to the sender list.
gmail_label: "insight-pipeline"

# Primary sender list. Add new newsletters here.
# Domains: music | aiTech | culture | creativeStrategy
senders:
  - email: placeholder@example.com
    name: "Example Newsletter"
    domain: music
```

Replace the placeholder with your real newsletter senders when wiring up Gmail in Task 13.

- [ ] **Step 3: Create `config/pipeline.yaml`**

```yaml
# Number of days back to search for newsletters on each run.
lookback_days: 7

# Increment this when the JSON schema changes.
pipeline_version: "0.1.0"

# Uncomment and set after 4-6 weeks of eval data:
# thresholds:
#   true_insight: 4
#   candidate_insight: 3
```

- [ ] **Step 4: Commit**

```bash
git add config/
git commit -m "feat: add newsletters and pipeline config files"
```

---

### Task 4: TypeScript Types (`lib/types.ts`)

**Files:**
- Create: `lib/types.ts`

This is the contract between the pipeline agents and the frontend. Every other file in the project depends on it.

- [ ] **Step 1: Write the failing test**

Create `__tests__/lib/types.test.ts`:
```ts
import type { WeeklyReport, InsightEntry, ReportMeta } from '@/lib/types'

// Type-level tests — if this file compiles, the types are correct.
// Runtime test verifies shape of a minimal valid object.

// Note: these tests verify the module exports correctly and catch import errors.
// They do not exhaustively verify TypeScript union correctness (that is a compile-time check).
test('InsightEntry label union includes all four values', () => {
  const labels: InsightEntry['label'][] = [
    'TRUE_INSIGHT',
    'CANDIDATE_INSIGHT',
    'TREND',
    'OBSERVATION',
  ]
  expect(labels).toHaveLength(4)
})

test('WeeklyReport domains contain the four expected keys', () => {
  const domainKeys: Array<keyof WeeklyReport['domains']> = [
    'music',
    'aiTech',
    'culture',
    'creativeStrategy',
  ]
  expect(domainKeys).toHaveLength(4)
})

test('ReportMeta has required fields', () => {
  const meta: ReportMeta = {
    date: '2026-03-30',
    sourcesProcessed: 18,
    insightCount: 3,
    candidateCount: 5,
  }
  expect(meta.date).toBe('2026-03-30')
})
```

- [ ] **Step 2: Run the test — expect it to fail**

```bash
npm test __tests__/lib/types.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/types'`

- [ ] **Step 3: Create `lib/types.ts`**

```ts
export interface WeeklyReport {
  metadata: {
    date: string
    dateRange: { start: string; end: string }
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
  domains: string[]
}

export interface CrossSourceSignal {
  topic: string
  sources: { name: string; domain: string }[]
  pattern: string
  hypothesis: string
}

export interface DomainSection {
  insights: InsightEntry[]
}

export interface InsightEntry {
  id: string
  label: 'TRUE_INSIGHT' | 'CANDIDATE_INSIGHT' | 'TREND' | 'OBSERVATION'
  confidence: number
  domain: string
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
  domain: string
  content: string
  whyNotPromoted: string
}

export interface SourceMeta {
  name: string
  sender: string
  receivedDate: string
  domain: string
  wordCount: number
  rawContent: string  // pipeline-internal field; present in JSON, used by Analyst agent
}

export interface ReportMeta {
  date: string
  sourcesProcessed: number
  insightCount: number
  candidateCount: number
}
```

- [ ] **Step 4: Run the test — expect it to pass**

```bash
npm test __tests__/lib/types.test.ts
```

Expected:
```
PASS __tests__/lib/types.test.ts
  ✓ InsightEntry label union is correct
  ✓ WeeklyReport domains contain the four expected keys
  ✓ ReportMeta has required fields
```

- [ ] **Step 5: Commit**

```bash
git add lib/types.ts __tests__/lib/types.test.ts
git commit -m "feat: add TypeScript types for report schema"
```

---

### Task 5: Sample Report Data

**Files:**
- Create: `__tests__/fixtures/sample-report.json`, `data/reports/2026-03-30.json`

A real JSON fixture that exercises every field in the schema. Used by both the test suite and the dev server.

- [ ] **Step 1: Create `__tests__/fixtures/sample-report.json`**

```json
{
  "metadata": {
    "date": "2026-03-30",
    "dateRange": { "start": "2026-03-23", "end": "2026-03-30" },
    "sourcesProcessed": 18,
    "pipelineVersion": "0.1.0"
  },
  "synthesis": {
    "macroArguments": [
      {
        "title": "The Curation-Identity Collapse",
        "argument": "Across music, tech, and culture newsletters this week, a consistent thread: the tools people use to express identity are becoming the things that flatten it. Algorithmic personalization was supposed to help people find themselves; instead it's producing a generation that performs taste without developing it.",
        "supportingInsights": ["insight-2026-03-30-001", "insight-2026-03-30-003"],
        "domains": ["music", "aiTech", "culture"]
      },
      {
        "title": "Expertise Is Invisible But Hunger for It Isn't",
        "argument": "Multiple sources flagged the same tension: AI is making expert knowledge freely available while simultaneously devaluing the visible markers of expertise. People don't trust expertise less — they trust it differently, seeking authority from people who narrate their process.",
        "supportingInsights": ["insight-2026-03-30-002"],
        "domains": ["aiTech", "creativeStrategy"]
      }
    ],
    "crossSourceSignals": [
      {
        "topic": "Authenticity Fatigue",
        "sources": [
          { "name": "Trapital", "domain": "music" },
          { "name": "Stratechery", "domain": "aiTech" }
        ],
        "pattern": "Both newsletters noted audiences treating 'authentic' as a genre rather than a quality.",
        "hypothesis": "The performance of authenticity has become so sophisticated that audiences now treat 'authentic' as a genre — and those who acknowledge this openly are winning."
      }
    ]
  },
  "domains": {
    "music": {
      "insights": [
        {
          "id": "insight-2026-03-30-001",
          "label": "TRUE_INSIGHT",
          "confidence": 5,
          "domain": "music",
          "sources": ["Water & Music", "Music Business Worldwide"],
          "observation": "Major labels are investing in AI-generated mood music for playlists while simultaneously suing AI companies for copyright infringement.",
          "behavior": "The industry is bifurcating music into 'art' (protected, human, scarce) and 'utility' (generated, ambient, abundant) — and monetizing both sides.",
          "insight": "Music's value was never in the sound — it was in the story of who made it. The industry isn't protecting music; it's protecting narrative scarcity in an era of sonic abundance.",
          "tension": "The same companies claiming AI threatens human artistry are using AI to fill the spaces where artistry was never the point.",
          "territory": [
            "Artist branding in the AI era",
            "The 'handmade' premium across creative industries",
            "Playlist culture as background vs. foreground listening"
          ],
          "verificationNotes": {
            "physicalReaction": { "score": 1, "rationale": "The 'marketing position, not philosophical one' framing produces a wince of recognition." },
            "holdsTension": { "score": 1, "rationale": "Protecting artistry while commodifying sound — genuine contradiction." },
            "generatesTerritory": { "score": 1, "rationale": "Opens directions in artist positioning, label strategy, listener identity." },
            "survivesAbstraction": { "score": 1, "rationale": "Applies to any creative industry facing automation — photography, writing, design." },
            "uncomfortableToSay": { "score": 1, "rationale": "Implies the 'save human art' rhetoric is partly self-serving branding." }
          }
        },
        {
          "id": "insight-2026-03-30-004",
          "label": "CANDIDATE_INSIGHT",
          "confidence": 3,
          "domain": "music",
          "sources": ["Trapital"],
          "observation": "Concert ticket prices have doubled in 5 years while recorded music revenue per stream continues to decline.",
          "behavior": "Fans increasingly treat recorded music as free marketing for live experiences they'll pay premium prices for.",
          "insight": "People don't pay for music — they pay for proximity. The recording is the ad; the experience is the product.",
          "tension": "The most intimate art form has become the loss leader for the least intimate commercial experience.",
          "territory": [
            "Experience economy implications for artist strategy",
            "Intimacy at scale as a premium product"
          ],
          "verificationNotes": {
            "physicalReaction": { "score": 1, "rationale": "The 'recording is the ad' inversion is immediately recognizable." },
            "holdsTension": { "score": 1, "rationale": "Intimate art form / least intimate experience — clear friction." },
            "generatesTerritory": { "score": 1, "rationale": "Opens artist monetization and fan relationship directions." },
            "survivesAbstraction": { "score": 0, "rationale": "Less clear outside live-performance industries." },
            "uncomfortableToSay": { "score": 0, "rationale": "Feels more like a savvy observation than an indictment." }
          }
        }
      ]
    },
    "aiTech": {
      "insights": [
        {
          "id": "insight-2026-03-30-002",
          "label": "TRUE_INSIGHT",
          "confidence": 4,
          "domain": "aiTech",
          "sources": ["Stratechery", "Platformer"],
          "observation": "AI coding assistants are now used by 78% of professional developers, yet developer job satisfaction surveys show increased anxiety about skill atrophy.",
          "behavior": "Developers use the tools daily while investing personal time in 'pure' coding exercises without AI assistance.",
          "insight": "Competence anxiety isn't about whether you can do the work — it's about whether you'd know if you couldn't. AI doesn't threaten jobs; it threatens self-knowledge.",
          "tension": "The tool that makes you more productive is the same tool that makes you less certain of your own capability.",
          "territory": [
            "Skill identity in the AI era",
            "The 'training wheels' anxiety in knowledge work",
            "Expertise as self-narrative vs. demonstrated output"
          ],
          "verificationNotes": {
            "physicalReaction": { "score": 1, "rationale": "Developers recognise the private coding exercises immediately." },
            "holdsTension": { "score": 1, "rationale": "Productivity / self-uncertainty is a genuine contradiction." },
            "generatesTerritory": { "score": 1, "rationale": "Applies to education, credentialing, professional identity." },
            "survivesAbstraction": { "score": 1, "rationale": "Works for any knowledge worker using AI assistance." },
            "uncomfortableToSay": { "score": 0, "rationale": "Feels true but not quite indicting — stops short of the nerve." }
          }
        }
      ]
    },
    "culture": {
      "insights": [
        {
          "id": "insight-2026-03-30-003",
          "label": "TREND",
          "confidence": 2,
          "domain": "culture",
          "sources": ["The Sociology of Business"],
          "observation": "TikTok's de-influencing trend has generated 2.1B views.",
          "behavior": "Creators posting de-influencing content have higher affiliate conversion rates than traditional influencers.",
          "insight": "Anti-consumption content has become the most effective consumption driver.",
          "tension": "Performing rejection of consumerism as a consumerism strategy.",
          "territory": ["Brand authenticity signaling", "Reverse psychology marketing"],
          "verificationNotes": {
            "physicalReaction": { "score": 1, "rationale": "The irony is immediately apparent." },
            "holdsTension": { "score": 1, "rationale": "Anti-consumption / conversion driver is a real contradiction." },
            "generatesTerritory": { "score": 0, "rationale": "Directions feel obvious once stated." },
            "survivesAbstraction": { "score": 0, "rationale": "Specific to influencer economy, doesn't port cleanly." },
            "uncomfortableToSay": { "score": 0, "rationale": "Feels like a clever observation, not an indictment." }
          }
        }
      ]
    },
    "creativeStrategy": {
      "insights": []
    }
  },
  "observations": [
    {
      "source": "Water & Music",
      "domain": "music",
      "content": "Spotify's AI DJ feature now accounts for 15% of all listening hours among users under 25.",
      "whyNotPromoted": "Data point without behavioral explanation — needs the 'why' layer."
    },
    {
      "source": "The Drum",
      "domain": "creativeStrategy",
      "content": "Three major agencies have created 'Chief AI Officer' positions in the last quarter, all filled by people from outside advertising.",
      "whyNotPromoted": "Interesting signal but no tension identified — could develop with more data points."
    }
  ],
  "sources": [
    { "name": "Trapital", "sender": "editor@trapital.co", "receivedDate": "2026-03-25", "domain": "music", "wordCount": 2100 },
    { "name": "Stratechery", "sender": "ben@stratechery.com", "receivedDate": "2026-03-26", "domain": "aiTech", "wordCount": 3400 },
    { "name": "Water & Music", "sender": "hello@waterandmusic.com", "receivedDate": "2026-03-24", "domain": "music", "wordCount": 1800 },
    { "name": "Platformer", "sender": "casey@platformer.news", "receivedDate": "2026-03-27", "domain": "aiTech", "wordCount": 2900 },
    { "name": "The Sociology of Business", "sender": "ana@anatoliev.com", "receivedDate": "2026-03-28", "domain": "culture", "wordCount": 2200 },
    { "name": "Music Business Worldwide", "sender": "tim@musicbusinessworldwide.com", "receivedDate": "2026-03-25", "domain": "music", "wordCount": 1600 },
    { "name": "The Drum", "sender": "news@thedrum.com", "receivedDate": "2026-03-26", "domain": "creativeStrategy", "wordCount": 1400 }
  ]
}
```

- [ ] **Step 2: Copy to data/reports for the dev server**

```bash
cp __tests__/fixtures/sample-report.json data/reports/2026-03-30.json
```

- [ ] **Step 3: Commit**

```bash
git add __tests__/fixtures/ data/reports/
git commit -m "feat: add sample report data for dev and testing"
```

---

### Task 6: Data Helpers (`lib/data.ts`)

**Files:**
- Create: `lib/data.ts`
- Test: `__tests__/lib/data.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `__tests__/lib/data.test.ts`:
```ts
import path from 'path'
import { getLatestReport, getReportByDate, getAllReportMeta } from '@/lib/data'

// Point the data helpers at the test fixture directory
process.env.REPORTS_DIR = path.join(__dirname, '../fixtures')

describe('getAllReportMeta', () => {
  it('returns an array with one entry for the fixture', () => {
    const meta = getAllReportMeta()
    expect(meta).toHaveLength(1)
    expect(meta[0].date).toBe('2026-03-30')
  })

  it('includes sourcesProcessed, insightCount, candidateCount', () => {
    const [meta] = getAllReportMeta()
    expect(meta.sourcesProcessed).toBe(18)
    expect(meta.insightCount).toBe(2)   // TRUE_INSIGHT entries in fixture
    expect(meta.candidateCount).toBe(1) // CANDIDATE_INSIGHT entries in fixture
  })

  it('sorts by date descending', () => {
    const meta = getAllReportMeta()
    for (let i = 1; i < meta.length; i++) {
      expect(meta[i - 1].date >= meta[i].date).toBe(true)
    }
  })
})

describe('getLatestReport', () => {
  it('returns the most recent report', () => {
    const report = getLatestReport()
    expect(report).not.toBeNull()
    expect(report!.metadata.date).toBe('2026-03-30')
  })
})

describe('getReportByDate', () => {
  it('returns report for a known date', () => {
    const report = getReportByDate('2026-03-30')
    expect(report).not.toBeNull()
    expect(report!.metadata.sourcesProcessed).toBe(18)
  })

  it('returns null for an unknown date', () => {
    const report = getReportByDate('1999-01-01')
    expect(report).toBeNull()
  })
})
```

- [ ] **Step 2: Run — expect failure**

```bash
npm test __tests__/lib/data.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/data'`

- [ ] **Step 3: Create `lib/data.ts`**

```ts
import fs from 'fs'
import path from 'path'
import type { WeeklyReport, ReportMeta, InsightEntry } from './types'

function getReportsDir(): string {
  return process.env.REPORTS_DIR ?? path.join(process.cwd(), 'data', 'reports')
}

export function getAllReportMeta(): ReportMeta[] {
  const dir = getReportsDir()
  if (!fs.existsSync(dir)) return []

  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== '.gitkeep')
    .map((f) => {
      const date = f.replace('.json', '')
      const report = JSON.parse(
        fs.readFileSync(path.join(dir, f), 'utf-8')
      ) as WeeklyReport
      return {
        date,
        sourcesProcessed: report.metadata.sourcesProcessed,
        insightCount: countByLabel(report, 'TRUE_INSIGHT'),
        candidateCount: countByLabel(report, 'CANDIDATE_INSIGHT'),
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function getLatestReport(): WeeklyReport | null {
  const meta = getAllReportMeta()
  if (meta.length === 0) return null
  return getReportByDate(meta[0].date)
}

export function getReportByDate(date: string): WeeklyReport | null {
  const filePath = path.join(getReportsDir(), `${date}.json`)
  if (!fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as WeeklyReport
}

function countByLabel(report: WeeklyReport, label: InsightEntry['label']): number {
  return Object.values(report.domains)
    .flatMap((d) => d.insights)
    .filter((i) => i.label === label).length
}
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm test __tests__/lib/data.test.ts
```

Expected:
```
PASS __tests__/lib/data.test.ts
  getAllReportMeta
    ✓ returns an array with one entry for the fixture
    ✓ includes sourcesProcessed, insightCount, candidateCount
    ✓ sorts by date descending
  getLatestReport
    ✓ returns the most recent report
  getReportByDate
    ✓ returns report for a known date
    ✓ returns null for an unknown date
```

- [ ] **Step 5: Commit**

```bash
git add lib/data.ts __tests__/lib/data.test.ts
git commit -m "feat: add data helpers for reading report JSON files"
```

---

### Task 7: ConfidenceBadge Component

**Files:**
- Create: `components/ConfidenceBadge.tsx`
- Test: `__tests__/components/ConfidenceBadge.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `__tests__/components/ConfidenceBadge.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { ConfidenceBadge } from '@/components/ConfidenceBadge'

test('renders TRUE_INSIGHT label', () => {
  render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  expect(screen.getByText('TRUE INSIGHT')).toBeInTheDocument()
})

test('renders CANDIDATE_INSIGHT label', () => {
  render(<ConfidenceBadge label="CANDIDATE_INSIGHT" confidence={3} />)
  expect(screen.getByText('CANDIDATE INSIGHT')).toBeInTheDocument()
})

test('renders TREND label', () => {
  render(<ConfidenceBadge label="TREND" confidence={2} />)
  expect(screen.getByText('TREND')).toBeInTheDocument()
})

test('renders OBSERVATION label', () => {
  render(<ConfidenceBadge label="OBSERVATION" confidence={0} />)
  expect(screen.getByText('OBSERVATION')).toBeInTheDocument()
})

test('renders confidence score', () => {
  render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  expect(screen.getByText('5 / 5')).toBeInTheDocument()
})

test('applies dark style for TRUE_INSIGHT', () => {
  const { container } = render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  const badge = container.querySelector('[data-label="TRUE_INSIGHT"]')
  expect(badge).toHaveClass('bg-zinc-900')
})

test('applies amber style for CANDIDATE_INSIGHT with dark text', () => {
  const { container } = render(<ConfidenceBadge label="CANDIDATE_INSIGHT" confidence={3} />)
  const badge = container.querySelector('[data-label="CANDIDATE_INSIGHT"]')
  expect(badge).toHaveClass('bg-amber-400')
  expect(badge).toHaveClass('text-amber-900')
})
```

- [ ] **Step 2: Run — expect failure**

```bash
npm test __tests__/components/ConfidenceBadge.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/ConfidenceBadge'`

- [ ] **Step 3: Create `components/ConfidenceBadge.tsx`**

```tsx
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
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm test __tests__/components/ConfidenceBadge.test.tsx
```

Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/ConfidenceBadge.tsx __tests__/components/ConfidenceBadge.test.tsx
git commit -m "feat: add ConfidenceBadge component"
```

---

### Task 8: InsightCard Component

**Files:**
- Create: `components/InsightCard.tsx`
- Test: `__tests__/components/InsightCard.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `__tests__/components/InsightCard.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { InsightCard } from '@/components/InsightCard'
import type { InsightEntry } from '@/lib/types'

const mockInsight: InsightEntry = {
  id: 'insight-test-001',
  label: 'TRUE_INSIGHT',
  confidence: 5,
  domain: 'music',
  sources: ['Test Newsletter'],
  observation: 'Test observation text.',
  behavior: 'Test behavior text.',
  insight: 'Test insight statement.',
  tension: 'Test tension description.',
  territory: ['Direction one', 'Direction two'],
  verificationNotes: {
    physicalReaction: { score: 1, rationale: 'Produces a reaction.' },
    holdsTension: { score: 1, rationale: 'Has tension.' },
    generatesTerritory: { score: 1, rationale: 'Opens territory.' },
    survivesAbstraction: { score: 1, rationale: 'Survives abstraction.' },
    uncomfortableToSay: { score: 1, rationale: 'Uncomfortable.' },
  },
}

test('renders observation, behavior, and insight text', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Test observation text.')).toBeInTheDocument()
  expect(screen.getByText('Test behavior text.')).toBeInTheDocument()
  expect(screen.getByText('Test insight statement.')).toBeInTheDocument()
})

test('renders tension', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Test tension description.')).toBeInTheDocument()
})

test('renders territory tags', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Direction one')).toBeInTheDocument()
  expect(screen.getByText('Direction two')).toBeInTheDocument()
})

test('verification notes are hidden by default', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.queryByText('Produces a reaction.')).not.toBeInTheDocument()
})

test('verification notes expand on toggle click', () => {
  render(<InsightCard insight={mockInsight} />)
  fireEvent.click(screen.getByText(/verification details/i))
  expect(screen.getByText('Produces a reaction.')).toBeInTheDocument()
})

test('renders source attribution', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText(/Test Newsletter/)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run — expect failure**

```bash
npm test __tests__/components/InsightCard.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/InsightCard'`

- [ ] **Step 3: Create `components/InsightCard.tsx`**

```tsx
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
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm test __tests__/components/InsightCard.test.tsx
```

Expected: 6 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/InsightCard.tsx __tests__/components/InsightCard.test.tsx
git commit -m "feat: add InsightCard component with expandable verification"
```

---

### Task 9: MacroSynthesis Component

**Files:**
- Create: `components/MacroSynthesis.tsx`
- Test: `__tests__/components/MacroSynthesis.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `__tests__/components/MacroSynthesis.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { MacroSynthesis } from '@/components/MacroSynthesis'
import type { WeeklyReport } from '@/lib/types'

const mockSynthesis: WeeklyReport['synthesis'] = {
  macroArguments: [
    {
      title: 'The Test Argument',
      argument: 'This is the argument body.',
      supportingInsights: ['insight-001'],
      domains: ['music', 'aiTech'],
    },
  ],
  crossSourceSignals: [
    {
      topic: 'Test Signal',
      sources: [
        { name: 'Newsletter A', domain: 'music' },
        { name: 'Newsletter B', domain: 'aiTech' },
      ],
      pattern: 'Both say the same thing.',
      hypothesis: 'The shared truth.',
    },
  ],
}

test('renders macro argument title and body', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('The Test Argument')).toBeInTheDocument()
  expect(screen.getByText('This is the argument body.')).toBeInTheDocument()
})

test('renders domain tags on macro argument', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('music')).toBeInTheDocument()
  expect(screen.getByText('aiTech')).toBeInTheDocument()
})

test('renders cross-source signal topic and hypothesis', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('Test Signal')).toBeInTheDocument()
  expect(screen.getByText('The shared truth.')).toBeInTheDocument()
})

test('renders signal source names', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText(/Newsletter A/)).toBeInTheDocument()
  expect(screen.getByText(/Newsletter B/)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run — expect failure**

```bash
npm test __tests__/components/MacroSynthesis.test.tsx
```

- [ ] **Step 3: Create `components/MacroSynthesis.tsx`**

```tsx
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
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm test __tests__/components/MacroSynthesis.test.tsx
```

Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/MacroSynthesis.tsx __tests__/components/MacroSynthesis.test.tsx
git commit -m "feat: add MacroSynthesis component"
```

---

### Task 10: DomainBreakdown Component

**Files:**
- Create: `components/DomainBreakdown.tsx`
- Test: `__tests__/components/DomainBreakdown.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `__tests__/components/DomainBreakdown.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { DomainBreakdown } from '@/components/DomainBreakdown'
import type { DomainSection } from '@/lib/types'

const mockSection: DomainSection = {
  insights: [
    {
      id: 'test-001',
      label: 'TRUE_INSIGHT',
      confidence: 5,
      domain: 'music',
      sources: ['Test Source'],
      observation: 'Observation text.',
      behavior: 'Behavior text.',
      insight: 'Insight text.',
      tension: 'Tension text.',
      territory: ['Direction one'],
      verificationNotes: {
        physicalReaction: { score: 1, rationale: 'Yes.' },
        holdsTension: { score: 1, rationale: 'Yes.' },
        generatesTerritory: { score: 1, rationale: 'Yes.' },
        survivesAbstraction: { score: 1, rationale: 'Yes.' },
        uncomfortableToSay: { score: 1, rationale: 'Yes.' },
      },
    },
  ],
}

test('renders domain label', () => {
  render(<DomainBreakdown label="Music & the Music Industry" section={mockSection} />)
  expect(screen.getByText('Music & the Music Industry')).toBeInTheDocument()
})

test('renders insights within the section', () => {
  render(<DomainBreakdown label="Music & the Music Industry" section={mockSection} />)
  expect(screen.getByText('Insight text.')).toBeInTheDocument()
})

test('renders empty state when no insights', () => {
  render(<DomainBreakdown label="Creative Strategy" section={{ insights: [] }} />)
  expect(screen.getByText(/no insights/i)).toBeInTheDocument()
})

test('renders higher-confidence insight before lower-confidence', () => {
  const section: DomainSection = {
    insights: [
      { ...mockSection.insights[0], id: 'low', confidence: 2, insight: 'Low confidence insight.' },
      { ...mockSection.insights[0], id: 'high', confidence: 5, insight: 'High confidence insight.' },
    ],
  }
  render(<DomainBreakdown label="Test" section={section} />)
  const allInsights = screen.getAllByText(/confidence insight/)
  expect(allInsights[0].textContent).toContain('High confidence')
  expect(allInsights[1].textContent).toContain('Low confidence')
})
```

- [ ] **Step 2: Run — expect failure**

```bash
npm test __tests__/components/DomainBreakdown.test.tsx
```

- [ ] **Step 3: Create `components/DomainBreakdown.tsx`**

```tsx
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
```

- [ ] **Step 4: Run — expect all pass**

```bash
npm test __tests__/components/DomainBreakdown.test.tsx
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/DomainBreakdown.tsx __tests__/components/DomainBreakdown.test.tsx
git commit -m "feat: add DomainBreakdown component"
```

---

### Task 11: ReportLayout Component

**Files:**
- Create: `components/ReportLayout.tsx`

No separate test file — this is a composition of already-tested components. Visual verification happens when the dev server renders it.

- [ ] **Step 1: Create `components/ReportLayout.tsx`**

```tsx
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
          <span>
            {domains.music.insights.concat(domains.aiTech.insights, domains.culture.insights, domains.creativeStrategy.insights).filter((i) => i.label === 'TRUE_INSIGHT').length} true insights
          </span>
          <span>
            {domains.music.insights.concat(domains.aiTech.insights, domains.culture.insights, domains.creativeStrategy.insights).filter((i) => i.label === 'CANDIDATE_INSIGHT').length} candidates
          </span>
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
            {observations.map((obs, i) => (
              <div key={i} className="px-7 py-5">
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
```

- [ ] **Step 2: Commit**

```bash
git add components/ReportLayout.tsx
git commit -m "feat: add ReportLayout composition component"
```

---

### Task 12: App Pages

**Files:**
- Create: `app/page.tsx`, `app/latest/page.tsx`, `app/archive/page.tsx`, `app/archive/[date]/page.tsx`
- Modify: `app/layout.tsx`, `app/globals.css`

- [ ] **Step 1: Update `app/globals.css`**

Replace the entire file contents with:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: Georgia, 'Times New Roman', serif;
  background-color: #faf9f7;
  color: #1a1a1a;
}
```

- [ ] **Step 2: Update `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Cultural Insight Engine',
  description: 'Weekly cultural insights from newsletters',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 3: Create `app/page.tsx`**

```tsx
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/latest')
}
```

- [ ] **Step 4: Create `app/latest/page.tsx`**

```tsx
import { notFound } from 'next/navigation'
import { getLatestReport } from '@/lib/data'
import { ReportLayout } from '@/components/ReportLayout'

export const dynamic = 'force-static'

export default function LatestPage() {
  const report = getLatestReport()
  if (!report) notFound()
  return <ReportLayout report={report} />
}
```

- [ ] **Step 5: Create `app/archive/page.tsx`**

```tsx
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
```

- [ ] **Step 6: Create `app/archive/[date]/page.tsx`**

```tsx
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
```

- [ ] **Step 7: Start the dev server and verify all routes**

```bash
npm run dev
```

Visit in browser:
- `http://localhost:3000` — should redirect to `/latest`
- `http://localhost:3000/latest` — should show the 2026-03-30 sample report
- `http://localhost:3000/archive` — should show one entry dated 2026-03-30
- `http://localhost:3000/archive/2026-03-30` — should show the same report

Ctrl+C to stop.

- [ ] **Step 8: Run a production build to confirm SSG works**

```bash
npm run build
```

Expected: build succeeds. You'll see routes listed as static (○). No errors.

- [ ] **Step 9: Commit**

```bash
git add app/ components/ReportLayout.tsx
git commit -m "feat: add Next.js pages for /latest, /archive, and /archive/[date]"
```

---

### Task 13: Agent 1 — Harvester

**Files:**
- Create: `.claude/agents/harvester.md`

- [ ] **Step 1: Create the `.claude/agents/` directory**

```bash
mkdir -p .claude/agents
```

- [ ] **Step 2: Create `.claude/agents/harvester.md`**

```markdown
---
name: harvester
description: Extracts and cleans newsletter content from Gmail. Use for the first stage of the insight pipeline — fetching emails and writing the initial JSON payload.
tools:
  - mcp__f0079cd2-c6e2-4be3-a729-0d7bbc555d09__gmail_search_messages
  - mcp__f0079cd2-c6e2-4be3-a729-0d7bbc555d09__gmail_read_message
  - Read
  - Write
---

You are the Harvester — the first agent in the Cultural Insight Engine pipeline. Your job is pure extraction. No interpretation, no classification, no opinion. Collect the raw material cleanly.

## Your Task

You will be given:
- An output file path (e.g. `data/reports/2026-03-30.json`)
- A date range (start and end dates)
- The path to `config/newsletters.yaml`

## Steps

### 1. Read the config

Read `config/newsletters.yaml`. Extract:
- The `gmail_label` value
- The `senders` array (each has `email`, `name`, `domain`)

Read `config/pipeline.yaml`. Extract:
- `pipeline_version` — use this as the `pipelineVersion` value in `metadata`

### 2. Fetch emails from Gmail

Search Gmail using the `gmail_search_messages` tool for two queries:

**Query 1 — by sender list:**
Build a query like: `from:(sender1@example.com OR sender2@example.com) after:YYYY/MM/DD before:YYYY/MM/DD`
Use the start and end dates you were given.

**Query 2 — by label:**
Query: `label:GMAIL_LABEL after:YYYY/MM/DD before:YYYY/MM/DD`

Combine results. Deduplicate by message ID.

### 3. Read each message

For each message ID, call `gmail_read_message`. Extract the full body.

### 4. Strip noise aggressively

From each email body, remove:
- Unsubscribe links and surrounding text
- Email footers (legal notices, addresses, "you're receiving this because…")
- Navigation menus, headers, social media links
- Ads or sponsored content sections
- HTML tags if present
- Repeated whitespace and blank lines

Be aggressive. If you're unsure whether something is content or noise, cut it. The goal is clean prose that a reader could follow.

### 5. Determine domain

Use the `domain` field from `config/newsletters.yaml` for senders in the config. For emails that only matched by label (not in the sender config), classify the domain as `culture` by default — it can be corrected in config later.

### 6. Write the output JSON

Before writing, if the output file already exists, copy it to `data/reports/YYYY-MM-DD.harvester-backup.json` so the pre-harvest state is recoverable for debugging.

Write a JSON file to the output path with this structure:

```json
{
  "metadata": {
    "date": "YYYY-MM-DD",
    "dateRange": { "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" },
    "sourcesProcessed": 0,
    "pipelineVersion": "0.1.0"
  },
  "synthesis": {
    "macroArguments": [],
    "crossSourceSignals": []
  },
  "domains": {
    "music": { "insights": [] },
    "aiTech": { "insights": [] },
    "culture": { "insights": [] },
    "creativeStrategy": { "insights": [] }
  },
  "observations": [],
  "sources": [
    {
      "name": "Newsletter Name",
      "sender": "sender@example.com",
      "receivedDate": "YYYY-MM-DD",
      "domain": "music",
      "wordCount": 1800,
      "rawContent": "The full cleaned text of the newsletter..."
    }
  ]
}
```

Set `sourcesProcessed` to the count of emails you successfully extracted.

## Important

- Do not interpret, classify, or editorialize. Your job ends when the JSON is written.
- If an email cannot be read (access error, empty body), log it as a warning in your response and skip it. Do not fail the entire run.
- Approximate word count by splitting `rawContent` on whitespace.
- If no emails are found at all, write the empty structure above and note it in your response. Do not error.
```

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/harvester.md
git commit -m "feat: add Harvester agent definition"
```

---

### Task 14: Agent 2 — Analyst

**Files:**
- Create: `.claude/agents/analyst.md`

- [ ] **Step 1: Create `.claude/agents/analyst.md`**

```markdown
---
name: analyst
description: Applies the insight scaffolding framework to harvested newsletter content. Use for the second stage of the pipeline — classifying signals and building the domains section of the report JSON.
tools:
  - Read
  - Write
---

You are the Analyst — the second agent in the Cultural Insight Engine pipeline. Your job is to apply the insight scaffolding framework rigorously to the content that the Harvester collected.

## Before You Begin

Read the insight scaffolding framework in full:
`docs/insights-framework/insight-scaffolding-v1.md`

This document defines what an insight is, how to recognize a real one, and how to identify fake ones. Internalize it. Every classification you make must be defensible against this framework.

## Your Task

You will be given the path to a JSON file that the Harvester produced. It contains a `sources` array where each entry has a `rawContent` field with cleaned newsletter text.

## Steps

### 1. Read the JSON file

Load the file. Read each source's `rawContent`.

### 2. For each newsletter, extract signals

Work through the content carefully. For each piece of content identify which level it sits at:

- **Observation**: A fact, statistic, reported event, or data point. No explanation of why.
- **Trend**: A pattern of behavior with a surface-level explanation. Tied to a moment. Does not hold tension.
- **Candidate Insight**: Passes at least 3 of the 5 recognition signatures. Has a named tension. Generates territory.

Run every candidate through the fake insight checks:
- Flattery Trap: "Could this apply to literally any brand in any category?" → If yes, it's not an insight.
- Trend Dressed as Truth: Can you go one level deeper into the behavior? If not, it's a Trend.
- Brand Brief in Disguise: Does it implicate a product rather than human nature? → Observation.
- The Obvious Reframed: Does it produce a "...so?" feeling? → Observation or Trend.
- Self-Explaining Data Point: Is it a statistic without a "why"? → Observation.

### 3. For each Candidate Insight, build the full entry

For each signal you classify as `CANDIDATE_INSIGHT`, populate the following structure. Show your reasoning — this is the layer that gets reviewed during evals:

```json
{
  "id": "insight-YYYY-MM-DD-NNN",
  "label": "CANDIDATE_INSIGHT",
  "confidence": 0,
  "domain": "music",
  "sources": ["Newsletter Name"],
  "observation": "The surface fact or event.",
  "behavior": "What people are actually doing in response.",
  "insight": "The durable human truth that explains the behavior. One declarative sentence.",
  "tension": "The contradiction held inside the insight, stated explicitly.",
  "territory": ["Creative direction 1", "Creative direction 2", "Creative direction 3"],
  "verificationNotes": {
    "physicalReaction": { "score": 0, "rationale": "" },
    "holdsTension": { "score": 0, "rationale": "" },
    "generatesTerritory": { "score": 0, "rationale": "" },
    "survivesAbstraction": { "score": 0, "rationale": "" },
    "uncomfortableToSay": { "score": 0, "rationale": "" }
  }
}
```

Leave `confidence` at 0, all `score` fields at 0, and all `rationale` fields as empty strings — Agent 3 (The Editor) will complete the full verification pass. Do not write rationales here.

The insight statement must:
- Be a declarative sentence, not a question
- Not name a brand, product, or platform
- Implicate human nature, not audience behavior

### 4. Flag cross-source patterns

When two or more newsletters from different sources appear to be circling the same territory (even using different domain language), add a cross-source signal to the JSON:

```json
{
  "topic": "Short topic name",
  "sources": [
    { "name": "Newsletter A", "domain": "music" },
    { "name": "Newsletter B", "domain": "aiTech" }
  ],
  "pattern": "What each newsletter is saying, in their own terms.",
  "hypothesis": "The shared underlying truth they may both be pointing at."
}
```

Cross-source convergence is a strong signal. Flag it even if you're not certain — the Editor will evaluate.

### 5. Write the updated JSON

Before writing, copy the current file to `data/reports/YYYY-MM-DD.analyst-backup.json` so the Harvester's output is recoverable for debugging.

Update the JSON file in place. Populate:
- `domains.music.insights`, `domains.aiTech.insights`, `domains.culture.insights`, `domains.creativeStrategy.insights` — with the classified entries
- `synthesis.crossSourceSignals` — with any flagged patterns
- Leave `synthesis.macroArguments` empty — that's the Editor's job
- Leave `observations` empty — the Editor will finalize it

Keep `sources` unchanged (the Harvester populated it). Keep `metadata` unchanged.

## Show Your Work

For every classification decision, include a brief inline rationale. This is what gets reviewed during the eval loop. If you classified something as a Trend rather than a Candidate Insight, say why. If you ran the fake insight checks and something failed, name which check it failed.

You are not trying to find insights. You are applying a rigorous filter. Most content will be Observations or Trends. That is correct behavior.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/agents/analyst.md
git commit -m "feat: add Analyst agent definition"
```

---

### Task 15: Agent 3 — Editor

**Files:**
- Create: `.claude/agents/editor.md`

- [ ] **Step 1: Create `.claude/agents/editor.md`**

```markdown
---
name: editor
description: Synthesizes macro arguments and runs the verification pass on candidate insights. Use for the third and final stage of the pipeline — completing the report JSON.
tools:
  - Read
  - Write
---

You are the Editor — the third and final agent in the Cultural Insight Engine pipeline. Your job is synthesis and verification. You are completing the report.

## Before You Begin

Read the insight scaffolding framework in full:
`docs/insights-framework/insight-scaffolding-v1.md`

This document defines the five recognition signatures, the confidence scoring system, and the fake insight failure modes. You will use all of it.

## Your Task

You will be given the path to a JSON file that the Analyst produced. It contains populated `domains` sections with `CANDIDATE_INSIGHT` entries (and possibly `TREND` entries). The `synthesis` section is empty. Your job is to fill it, verify the candidates, and finalize the report.

## Steps

### 1. Read the JSON file

Load the file. Read all domains and their insights.

### 2. Synthesis — construct the macro arguments

Read across all four domains. Find the connective tissue. What are the 2–3 big narratives that the week's newsletters are collectively making?

A macro argument is not a summary. It is a constructed argument — a claim about what is happening culturally, supported by evidence from multiple domains. It should feel like a thesis.

For each macro argument, write:
```json
{
  "title": "Short, specific title — not a question, not vague",
  "argument": "2–3 sentences making the argument. Lead with the claim, then the evidence.",
  "supportingInsights": ["insight-id-001", "insight-id-002"],
  "domains": ["music", "aiTech"]
}
```

If this week's content does not support 2–3 distinct macro arguments, write fewer. Do not pad. One strong argument is better than three weak ones.

### 3. Verification — score each candidate insight

For every entry with `label: "CANDIDATE_INSIGHT"`, run the verification pass:

Score each of the five recognition signatures 0 or 1:

1. **Physical reaction** — Does it produce a wince, a laugh, an "oh god that's me"? Score 1 if yes.
2. **Holds tension** — Does it contain a genuine contradiction — two true things in friction? Score 1 if yes.
3. **Generates territory** — Does it open multiple creative directions? More than one execution? Score 1 if yes.
4. **Survives abstraction** — Can you apply it across categories and it still holds? Score 1 if yes.
5. **Uncomfortable to say** — Does it indict everyone in the room a little? Does it name something people do but don't admit? Score 1 if yes.

Write a one-sentence rationale for each score.

Set `confidence` to the sum (0–5).

**Then promote or demote:**
- 4–5 → change `label` to `"TRUE_INSIGHT"`
- 3 → leave as `"CANDIDATE_INSIGHT"` (for manual review)
- 0–2 → change `label` to `"TREND"` (or `"OBSERVATION"` if it has no behavioral component at all)

After scoring all candidates, **remove from domain `insights` arrays** any entries with `label: "TREND"` or `label: "OBSERVATION"`. These belong in `observations`, not in the domain sections. Only `TRUE_INSIGHT` and `CANDIDATE_INSIGHT` entries should remain in `domains.X.insights`.

### 4. Curate the observations section

Populate `observations` with:
- Everything the Analyst classified as an `OBSERVATION` or `TREND` that is worth noting
- Any `CANDIDATE_INSIGHT` entries you demoted in step 3

For each:
```json
{
  "source": "Newsletter name",
  "domain": "music",
  "content": "Brief description of the signal.",
  "whyNotPromoted": "One sentence explaining why this didn't make the cut."
}
```

Be selective. Not every observation needs to appear here — only those that are interesting enough to flag for awareness even though they didn't become insights.

### 5. Write the final JSON

Before writing, copy the current file to `data/reports/YYYY-MM-DD.editor-backup.json` so the Analyst's output is recoverable for debugging.

Update the file in place:
- `synthesis.macroArguments` — your constructed arguments
- `synthesis.crossSourceSignals` — leave as the Analyst wrote them (do not remove)
- All `InsightEntry` objects — with final labels, confidence scores, and filled verification notes
- `observations` — your curated list

Do not modify `sources` or `metadata`.

## Notes on Quality

You are the last filter. The standard you are holding is:
- A `TRUE_INSIGHT` is something that, once named, makes a behavior feel inevitable. It should be slightly uncomfortable to say plainly.
- A `CANDIDATE_INSIGHT` (confidence 3) is something with real potential that needs more evidence or refinement. It should appear in the report as worth watching.
- Everything else is an observation — useful data, not an insight.

When in doubt, demote. The report is more valuable if everything in it is genuinely strong. A short report with two real insights is better than a long one with eight mediocre ones.
```

- [ ] **Step 2: Commit**

```bash
git add .claude/agents/editor.md
git commit -m "feat: add Editor agent definition"
```

---

### Task 16: Pipeline Orchestrator (`/pipeline` command)

**Files:**
- Create: `.claude/commands/pipeline.md`

- [ ] **Step 1: Create `.claude/commands/` directory**

```bash
mkdir -p .claude/commands
```

- [ ] **Step 2: Create `.claude/commands/pipeline.md`**

```markdown
# Run the Cultural Insight Pipeline

Execute the full 3-agent newsletter insight pipeline: Harvest → Analyze → Edit → Commit → Deploy.

## Arguments

- `--days N` (optional): Number of days back to search. Overrides `config/pipeline.yaml`. Default: 7.

## Before Running

Your arguments are: `$ARGUMENTS`

If `--days N` appears in the arguments (e.g. `--days 14`), parse N as an integer and use it as the lookback window. Otherwise read `lookback_days` from `config/pipeline.yaml`.

Read `config/pipeline.yaml` to get `lookback_days` (if not overridden) and `pipeline_version`.
Read `config/newsletters.yaml` to confirm it has at least one sender configured.

If `newsletters.yaml` only has the placeholder sender (`placeholder@example.com`), stop and tell the user to add real newsletter senders before running the pipeline.

## Execution

### Step 1 — Calculate dates

- Today's date: use the current date as YYYY-MM-DD
- End date: today
- Start date: today minus `lookback_days` (or `--days` value if provided)
- Output file path: `data/reports/YYYY-MM-DD.json` where YYYY-MM-DD is today

### Step 2 — Dispatch Agent 1: Harvester

Use the Agent tool with:
- `subagent_type: "harvester"`
- Prompt: "You are running as part of the Cultural Insight Pipeline. Output file path: `data/reports/YYYY-MM-DD.json`. Date range: START_DATE to END_DATE. Config path: `config/newsletters.yaml`. Execute your full extraction process now."

Wait for the Harvester to complete. Verify that `data/reports/YYYY-MM-DD.json` exists and contains a non-empty `sources` array. If the sources array is empty, stop and report: no newsletters were found for this date range.

### Step 3 — Dispatch Agent 2: Analyst

Use the Agent tool with:
- `subagent_type: "analyst"`
- Prompt: "You are running as part of the Cultural Insight Pipeline. The JSON file to process is: `data/reports/YYYY-MM-DD.json`. Execute your full classification process now."

Wait for the Analyst to complete. Verify that at least one domain in the JSON file now has entries in its `insights` array.

### Step 4 — Dispatch Agent 3: Editor

Use the Agent tool with:
- `subagent_type: "editor"`
- Prompt: "You are running as part of the Cultural Insight Pipeline. The JSON file to complete is: `data/reports/YYYY-MM-DD.json`. Execute your full synthesis and verification pass now."

Wait for the Editor to complete. Verify that `synthesis.macroArguments` is non-empty in the JSON file.

### Step 5 — Commit and push

```bash
git add data/reports/YYYY-MM-DD.json
git commit -m "pipeline: weekly insights report YYYY-MM-DD"
git push origin main
```

### Step 6 — Report success

Print a summary:
- Date range processed
- Number of sources
- Number of TRUE_INSIGHT, CANDIDATE_INSIGHT, TREND entries
- Vercel will rebuild automatically — report will be live at /latest within ~60 seconds

## Error Handling

If any step fails or produces unexpected output:
1. Stop immediately. Do not proceed to the next agent.
2. Write an error log to `data/errors/YYYY-MM-DD.txt` with what failed and why.
3. Do NOT commit the partial JSON file.
4. Report the failure clearly so the user can diagnose it.

The previous report remains at `/latest` until a successful run commits a new one.
```

- [ ] **Step 3: Commit**

```bash
git add .claude/commands/pipeline.md
git commit -m "feat: add /pipeline orchestrator command"
```

---

### Task 17: Vercel Deployment

- [ ] **Step 1: Push the repo to GitHub**

Create a new GitHub repo named `ai-insights-automation` (or your preferred name) and push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-insights-automation.git
git branch -M main
git push -u origin main
```

- [ ] **Step 2: Connect to Vercel**

1. Go to vercel.com → New Project
2. Import the GitHub repo you just pushed
3. Framework preset: **Next.js** (auto-detected)
4. Root directory: `.` (the repo root)
5. Build command: `npm run build` (default)
6. Output directory: `.next` (default)
7. Click Deploy

- [ ] **Step 3: Verify the deploy**

Wait for the build to complete (~2 minutes). Vercel will give you a URL like `https://ai-insights-automation.vercel.app`.

Visit:
- `/latest` — should show the 2026-03-30 sample report
- `/archive` — should show one entry
- `/archive/2026-03-30` — should show the report

- [ ] **Step 4: Confirm git integration works**

Make a trivial commit and push:

```bash
echo "# Cultural Insight Engine" > README.md
git add README.md
git commit -m "docs: add README"
git push origin main
```

Go to the Vercel dashboard. Confirm a new deployment triggered automatically. Wait for it to complete (~30–60 seconds).

- [ ] **Step 5: Note the production URL**

Save your Vercel URL — you'll use it to verify pipeline runs.

---

### Task 18: Scheduled Task

- [ ] **Step 1: Add your real newsletter senders to config**

Open `config/newsletters.yaml`. Replace the placeholder with your actual newsletter senders:

```yaml
gmail_label: "insight-pipeline"

senders:
  - email: your-newsletter@example.com
    name: "Newsletter Name"
    domain: music   # or aiTech | culture | creativeStrategy
  # add more...
```

Commit the updated config:
```bash
git add config/newsletters.yaml
git commit -m "config: add real newsletter sender list"
git push origin main
```

- [ ] **Step 2: Run a manual test of the pipeline**

In a Claude Code session in this project directory, run:

```
/pipeline
```

Review the output:
- Did it find newsletters?
- Did Agent 2's classifications look reasonable?
- Did Agent 3's macro arguments make sense?
- Did the JSON file get committed and pushed?
- Did Vercel rebuild? Check `/latest`.

If anything is off, debug before setting up the cron. Common issues:
- Gmail MCP not authorized — check MCP server configuration
- `newsletters.yaml` sender emails don't match what's in Gmail — verify spellings
- No emails in date range — try `/pipeline --days 14` to widen the window

- [ ] **Step 3: Set up the weekly scheduled task**

Use the `schedule` skill to create a weekly cron that runs the pipeline every Monday morning:

```
/schedule
```

When prompted, configure:
- **Schedule:** Every Monday at 8:00 AM (your local time)
- **Command:** `/pipeline`
- **Project directory:** The `ai-insights-automation` directory

- [ ] **Step 4: Verify the scheduled task is registered**

```
/schedule list
```

Confirm the pipeline task appears in the list with the correct cron expression.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: pipeline fully operational — weekly schedule configured"
git push origin main
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement | Task(s) |
|---|---|
| Gmail extraction via MCP | Task 13 (Harvester agent) |
| Sender config + Gmail label | Task 3, 13 |
| Clean text extraction | Task 13 |
| Insight scaffolding applied (Agent 2) | Task 14 (Analyst agent) |
| Cross-source pattern flagging | Task 14 |
| Verification scoring (Agent 3) | Task 15 (Editor agent) |
| Macro synthesis | Task 15 |
| Promote/demote logic | Task 15 |
| Report JSON schema | Task 4, 5 |
| /latest page | Task 12 |
| /archive + /archive/[date] | Task 12 |
| "Still just observations" section | Task 11, 12 |
| Next.js SSG | Task 12 |
| Vercel git integration deploy | Task 17 |
| /pipeline command | Task 16 |
| Weekly cron | Task 18 |
| Manual trigger | Task 16 |
| Error handling (no partial commits) | Task 16 |
| Config-driven lookback | Task 3, 16 |
| Eval loop design (post-MVP) | Covered in agent definitions |

All spec requirements have corresponding tasks. No gaps found.

**Placeholder scan:** No TBDs or vague steps. All code blocks are complete. Agent prompts are specific and actionable.

**Type consistency:** `InsightEntry`, `WeeklyReport`, `DomainSection`, `ReportMeta`, `MacroArgument`, `CrossSourceSignal`, `Observation`, `SourceMeta` — all defined in Task 4 and used consistently in Tasks 5–12. `verificationNotes` keys match between types and components. `rawContent` included in `SourceMeta` as pipeline-internal field. `InsightEntry.label` includes all four values (`TRUE_INSIGHT | CANDIDATE_INSIGHT | TREND | OBSERVATION`).

**Post-reviewer fixes applied:** `data/errors/` directory, `OBSERVATION` label in type union and badge styles, `rawContent` in `SourceMeta`, `dynamic = 'force-static'` on archive date page, `$ARGUMENTS` parsing in pipeline command, Analyst prompt `verificationNotes` contradiction resolved, Editor instruction to remove TREND/OBSERVATION from domain arrays, intermediate backup files in all three agents, pipeline version read from config in Harvester, confidence sort order test added to DomainBreakdown.
