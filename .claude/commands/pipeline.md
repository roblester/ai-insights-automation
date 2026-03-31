# Run the Cultural Insight Pipeline

Execute the full 3-agent newsletter insight pipeline: Harvest → Analyze → Edit → Commit → Deploy.

## Arguments

- `--days N` (optional): Number of days back to search. Overrides `config/pipeline.yaml`. Default: 7.

## Before Running

Your arguments are: $ARGUMENTS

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
