# CLAUDE.md

For lecture notes, figures and videos, follow [the Korean editorial rules](AGENTS.md).
Review the whole chapter for omissions using [the chapter 8 review](docs/v2/kim-gt-ch8-review.md) as an example.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A personal study system for graduate mathematics (graph theory, algebraic topology, complex analysis, polytopes, …),
served from GitHub Pages **straight from the `dev` branch** (every push to `dev` is live). Version 2 (2026-12) replaced the
V1 "one theorem per card" deck. Read these before changing anything substantial:

- `docs/v2/DESIGN.md` — architecture and every design decision (the why).
- `docs/v2/content-format.md` — the content format `mq@2` (the contract between generator and viewer).
- `docs/v2/viz.md` — visualization kinds and their spec. `docs/v2/tutor.md` — AI tutor providers and the local bridge.
- `docs/v2/ROADMAP.md` — what is done, what is next, how to continue in a new conversation.
- `pipeline/README.md` — how content is generated.

## Layout

```
index.html        thin shell; loads app/main.js (native ES modules, no build step, KaTeX from jsDelivr)
app/              viewer: main.js (routing #/<source>/<unit>/<page>, rail, nav, refs), content.js, depth.js,
                  render/ (page + markup), viz/ (visualization engine), tutor/ (ask UI + providers), store/ (localStorage,
                  GitHub sync, V1 data migration), ink/ (pen), styles/
shared/           pure modules used by BOTH the viewer and Node tools: md.js (markdown+math+[[refs]]), schema.js
                  (validator), viz-spec.js, migrate-v1.js, sync-merge.js, tutor-context.js
content/          the data the site reads: library.json, <source>/source.json, <source>/<unit>.json, <source>/index.json (generated)
tools/            validate.mjs (validate everything + rebuild index.json), serve.mjs, migrate-v1.mjs, fix.mjs
pipeline/         V2 generation: run.mjs + prompts/ + sources.json; work/<source>/<unit>/ holds stage outputs
bridge/server.mjs optional local tutor bridge (Claude subscription CLI / Ollama → OpenAI-compatible API)
tests/            node --test
legacy/           V1 pipeline (pipeline-v1/, incl. the split section PDFs under work/*/sections_out, not committed),
                  V1 content (data-v1/, source of the migration), pen-debug.html
```

## Commands

```
npm install                 # once: katex (used by the validator to parse every formula)
npm test                    # unit tests (shared modules, migration, sync merge, tutor context, viz)
npm run validate            # validate all content; rebuilds index.json when there are no errors. Exit 1 on errors
npm run serve               # http://localhost:8080 (fetch/ES modules do not work over file://)
node pipeline/run.mjs <source>/<unit> …   # generate content — see pipeline/README.md
node bridge/server.mjs      # local tutor bridge — see docs/v2/tutor.md
```

On this Windows machine `python` is not on PATH — use `py` (only legacy/ and the pipeline's PDF text extraction use Python).
Bash heredocs in this environment collapse `\\` to `\`: write files that contain backslashes (regexes, LaTeX, JSON escapes)
with the Write/Edit tools, not via heredoc or `node -e` strings.

## Rules that are easy to break

- **Content must validate.** Run `npm run validate` after touching `content/`; commit the regenerated `index.json`.
  V2 units are strict (unknown keys, broken math, unresolved `[[id]]` are errors). V1-migrated units (`origin.kind:
  "v1-migrated"`) only warn, because their text is the original V1 text.
- **IDs are permanent.** Page ids key progress, ink and supplements; entity ids key references. Never rename a published id;
  ids are unique per source across all units.
- **Entities are protected.** Definitions/theorems/proofs (`entities`) change only with source verification (pipeline
  revise stage, or an explicit decision). Tutor answers never modify them; they become `supplement` blocks.
- **No secrets in the repo.** The GitHub sync token and tutor API keys live only in the browser's localStorage. The repo
  is public, and so is the `progress-state` branch the viewer syncs to.
- **Viz sandbox**: custom code runs only in `app/viz/sandbox.html` (separate CSP, sandboxed iframe, postMessage). Keep the
  CSP in `index.html` free of `unsafe-inline` / `unsafe-eval`.
- **Pages deploy time**: Pages uploads the whole repo. Do not commit PDFs or large generated files (see the .gitignore files).
- The shared modules must stay DOM-free (they run in Node for validation and tests).

## Content generation

`node pipeline/run.mjs <source>/<unit>` runs analyze → design → write (batches) → assemble → review (fresh session)
→ revise, each stage leaving a checked file in `pipeline/work/<source>/<unit>/`; `publish` copies the result into
`content/` (a V1-migrated unit with the same id is archived as `<id>-v1`, keeping its progress/ink keys via `keyAs`).
It uses the logged-in `claude` CLI (`--model opus` by default). **This seat may bill usage credits at API rates once
its included usage is exhausted** (an "individual spend limit" error has happened) — confirm with the user before
large generation runs, and report `node pipeline/run.mjs status` costs. Exit code 2 = quota/limit (retry later).

Exam-prep material is just another source with `kind: "exam"` in `content/` (the V1 `data/exam` flow is retired).

## Git workflow

Codex leads implementation and publication. Claude reviews by default. Unless the user assigns
implementation, give feedback with page IDs and concrete suggestions, leaving files and Git unchanged.
For graph theory, check whether the first picture motivates the next idea, whether a reader can follow
the argument with proofs folded, and whether the questions leave genuine reasoning to the reader.

The live site tracks `dev`. Run `npm test` and `npm run validate` before publishing.
For chapter 8, `node pipeline/manual/kim-gt-ch8.mjs` also applies `kim-gt-ch8-guide.mjs`.
