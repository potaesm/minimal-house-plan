# Musitmani House

Single-page Three.js app that lets you explore a minimal 6 x 5 m home in 3D, outside and inside, next to the redrawn plans.

## Project commands

- Build: `npm run build`
- Test: `npm test`
- Lint: `npm run lint`

## Project layout

Vanilla JS (ES modules) + Three.js, bundled with Vite. No framework. Units are metres.

```text
src/data/house.js        single source of truth: footprint, rooms, walls, openings, furniture, viewpoints
src/model/geometry.js    pure helpers (no Three.js): ceiling slope, wall spans, colliders, room lookup; unit-tested
src/scene/               Three.js: stage (renderer, lights), walls, openings, furniture, buildHouse
src/controls/            orbit (outside) / walk (inside, with collisions) switching
src/drawings/            SVG floor plan and elevations generated from the same house data
src/ui/                  toolbar and drawings drawer
```

Rules: change dimensions, rooms, openings and furniture placement in `src/data/house.js`,
so the 3D model, the drawings and the collisions stay in step (a new furniture kind also
needs a builder in `src/scene/furniture.js`). Keep `src/model/` free of Three.js and DOM
code. Plan axes: x = east, z = south, y = up; the top of the sketch is north.

## AI-SDLC workflow

Work flows through six specialist subagents (in `.claude/agents/`), and
**every unit of work is tracked on a kanban-md board. This is mandatory.**
Procedures (setup, cards, delegation, gates, fix loop) live in the
`ai-sdlc-orchestrator` skill: **invoke it before starting or continuing any
feature, bug fix, or change.** The rules below always apply.

**If you are a subagent:** only the Git rules, Working artifacts, Running
instances and scratch, and Docs that change with the code sections apply to
you. The lanes, gates, roles, and board sections are for the orchestrator;
skip them.

| Agent                      | Role         | Input                           | Output                                                         |
| -------------------------- | ------------ | ------------------------------- | -------------------------------------------------------------- |
| `user-story-writer`        | Requirements | Feature / increment description | Stories + acceptance criteria in `.ai-sdlc/user-stories/`      |
| `ux-ui-designer`           | UX/UI design | One user story with a UI        | UX design + wireframes in `.ai-sdlc/ux/`                       |
| `spec-writer`              | Design       | One user story (+ UX design)    | Technical spec in `.ai-sdlc/specs/`                            |
| `fullstack-engineer`       | Build        | Spec (or bug / change request)  | Code, tests, runtime verification                              |
| `implementation-validator` | Verify code  | Spec + implementation           | Gap report (orchestrator saves to `.ai-sdlc/reports/`)         |
| `qa-engineer`              | Test product | Story, spec + running build     | Test cases, results and bugs in `.ai-sdlc/qa/`                 |

```text
request → user-story-writer → [ux-ui-designer, UI features only] → spec-writer → fullstack-engineer → implementation-validator → [qa-engineer]
                                                                                         ▲                        │                     │
                                                                                         └──── gaps found ────────┴──── bugs found ─────┘
```

### Right-size the process

Do the least that is safe. Pick the lightest lane that fits, say which in one
line, and let the user override it.

| Lane     | When                                                                              | Agents                                                                                       | Gates                  |
| -------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------- |
| Quick    | Typo, config, copy, small bug; about 3 files or fewer; no new behavior or risk    | `fullstack-engineer` only (verifies its own work)                                            | G3 if risky, short G4  |
| Standard | Clear requirements, no new screens or data model                                  | `fullstack-engineer`; add `implementation-validator` when risky or asked; `spec-writer` only when design is non-obvious; `qa-engineer` only when asked or risky user-facing behavior | G3, G4 |
| Full     | New feature, new screens, new data model or API, several stories, unclear needs   | stories → UX (if UI) → spec → engineer → validator → QA (if users or API clients see new behavior) | G1, G2, G3, G4         |

Stages may be skipped or merged when their output already exists or is
obvious (requirements supplied → skip stories; no UI → skip UX; small feature →
one combined story-and-spec pass). Do not run an agent just to complete the
diagram.

### Roles

- **The main session is the orchestrator.** It owns the board, delegates,
  relays questions to the user, and moves all cards. Only `fullstack-engineer`
  writes code and runs the build and automated test suites; `qa-engineer` runs a
  test instance and tests it without editing code; `implementation-validator`
  has read-only Bash (`git status/diff/log`). The engineer and QA may only
  append notes to a card. The orchestrator itself handles commit messages,
  status updates, and messages to others. Anything drafted for another person
  (client, team, daily update) is written in the user's own voice: "I" for the
  user, never "we", "us" or "our", and never "you" for the user.
- **Subagents are one-shot** and cannot talk to the user or each other. They
  return a short Handoff report; the orchestrator routes it. Agents ask only
  when the answer is material or hard to reverse; otherwise they pick a safe
  default and list it as an assumption.
- **Handoffs are by file.** Pass exact paths and the card ID when delegating.
  Name the docs that must change with the code (see Docs below) and the
  decisions already made, so the agent does not re-ask or contradict them.
- **Parallel agents** only when their file sets do not overlap. Tell each one
  which files the other owns and not to touch them.
- **A subagent that ends without a Handoff report**: if its output files are
  complete, verify them instead of re-running; otherwise resume it once for the
  report.
- **Agents stay in their lane.** The engineer does not rewrite the spec, the
  validator never edits code, the spec-writer writes no code and does not design the UX, the
  ux-ui-designer writes no code or API contracts, the story-writer does not
  design, qa-engineer never edits code.
- **One owner per check.** The validator checks code against the spec; runtime
  testing belongs to `qa-engineer` when it is in the lane, otherwise to the
  engineer's own run. Whoever found an issue re-checks its fix.
- Send material problems back to the owning agent; fix trivial slips
  (typo, broken link, small omission) yourself instead of a round trip.
- **Wireframes are the UX communication channel.** `ux-ui-designer` writes
  them with the `wireframe-doc` skill; the orchestrator renders the HTML (the
  designer has no Bash) and shows it to the user at gate G2. Other agents read
  the Markdown spec by frame key.
- **Card first**, even when an agent description says "use proactively". A
  one-line card is enough for quick work.
- **Save tokens.** Pass file paths, not pasted content; don't re-read what an
  agent just wrote unless verifying; ask agents for short reports; re-validate
  only what changed.

### The user is part of the team

Default mode is `light`: always stop for **G3** risky actions (data-altering
migrations, new dependencies, breaking API changes, destructive or
outward-facing steps) and **G4** final result. **G1** story breakdown and **G2**
UX design and spec before building apply in the Full lane when scope or design
is large or unclear, or whenever an agent raised a material open question.
`manual` (all gates) and `auto` (G3 and G4 only) are available on request.
Batch agents' questions with options and a recommended default. Give 2-3 plain
lines of status after each stage. Escalate early when blocked or after 2
failed validation or QA rounds.
After a side question, finish the reply with one line: Now / Waiting for / Next, and keep it current on the epic card. On a pause, record the half-done state on the card (see the orchestrator skill).
At G4 give the user exact steps to check the result themselves (screens,
accounts, expected outcome). When the user answers a question that changes an
earlier decision, record it and update every doc, test, and text that states
the old rule in the same change. Refer to stories by their source requirement
ID in summaries meant for others, not by internal card labels.
Keep answers short and in plain words, and name a feature in words beside any
ID or code. Before calling a requirement met (done, implemented), check every
value, case and exception in its wording and in the rules it names, and try the
behavior it asks for (change an input and see the result): code or output that
exists is not proof. Say what was not checked.

### Git rules (strict)

- **Work on the current branch only.** Do not create, switch, or delete
  branches, and do not create git worktrees, unless the user explicitly tells
  you to.
- **Do not commit or push anything** unless the user explicitly asks. Leave
  changes uncommitted for review. No `git commit`, `git push`, `git stash`,
  `git reset --hard`, or history rewriting.
- Read-only git (`status`, `diff`, `log`) is fine.
- **A request for "a commit", "a checkpoint" or "save" means the commit message only.** Run no `git add`, `git commit` or `git reset`; stage or commit only when the user explicitly tells you to run the git command. If unsure, ask.
- Applies to every agent, including subagents. Include it when delegating.
- The user commits. When asked, write a commit message that describes only the
  final result, not abandoned intermediate designs.

### Working artifacts (never committed to Git)

All agent working files live under `.ai-sdlc/`, which is git-ignored, as is
the kanban board.

| Artifact                            | Path                                            |
| ----------------------------------- | ----------------------------------------------- |
| User stories                        | `.ai-sdlc/user-stories/<feature>-user-story.md` |
| UX designs                          | `.ai-sdlc/ux/<feature>-ux-design.md`            |
| Wireframe spec / rendered HTML      | `.ai-sdlc/ux/<feature>-wireframes.md` / `.html` |
| Technical specs                     | `.ai-sdlc/specs/<feature>.md`                   |
| Validation reports                  | `.ai-sdlc/reports/<feature>-validation.md`      |
| QA test cases, results, bugs        | `.ai-sdlc/qa/<feature>-qa.md` + generated `.xlsx` |
| ADRs                                | `.ai-sdlc/adr/NNNN-<title>.md`                  |
| Implementation notes, other scratch | `.ai-sdlc/notes/`                               |
| Kanban board                        | `kanban/`                                       |

1. **Always pass the exact output path when delegating.** Agents default to
   `docs/...`; override it. Never let an agent write handoff, notes, ADR or
   report files anywhere tracked.
2. Only code, tests, migrations, config, and docs the user explicitly asked
   for belong in the repo. To promote a spec or ADR, the user must ask; then
   copy it out of `.ai-sdlc/` deliberately.
3. Never use `git add -f` on `.ai-sdlc/` or `kanban/`.
4. `.gitignore` must contain these lines **before** any artifact is created:

```gitignore
# AI-SDLC working artifacts (agent handoffs, notes, ADRs, board)
.ai-sdlc/
kanban/
```

5. Never replace an earlier artifact with a different one (a new draft, report
   or question list): check the path first and use a new name.

### Running instances and scratch (every agent)

- Never touch the user's running dev instance (ports, database, data folders).
  Agents run checks on separate ports and a throw-away database or data folder.
- No scratch left behind: remove build output and browser-tool folders, restore
  tracked or generated files a build rewrote, never leave test data in the repo.
- When the task is done, stop every process and background shell you started (servers,
  test databases, browser sessions, background commands) by exact process ID and check
  with `ps`; nothing may be left running. List all python and node processes before and
  after, not only servers: worker and resource-tracker children of a killed parent
  survive it.
- Repeat the dev-instance check (listening ports, database lock file) before and after in
  every round and say so in the report.
- Never edit a migration in place once any dev instance may have applied it: add a new
  migration, or ask the user first and give reset steps.
- Stop or delete only what you created in this run, by exact process ID and exact
  path, never by name pattern or wildcard (a temporary folder may belong to the
  user's running instance). Report anything removed that you did not create.
- Before any command that imports the application or runs its tests, point its data
  and storage locations to throw-away folders in the same shell, and use no debug
  plugins that import application modules early (an early import can open real data).
- Visual or layout fixes are verified in a real browser against the reference or the
  user's screenshot, not from code or CSS alone.
- Code comments: none by default; when needed, one short line that says only what the
  code does. Never refer to other files, documents, decisions or ticket IDs in a comment.

### Docs that change with the code

List here the docs that must be updated in the same change (architecture
overview, decision records, business or domain docs, README): `README.md` (features, controls, assumptions about the sketch) and the data conventions comment at the top of `src/data/house.js`.
Agents update only what is listed or asked for. If decision records are kept in
a tracked folder, name that path when delegating (the `.ai-sdlc/adr/` default
is untracked).

### Task tracking (kanban-md, mandatory)

If `kanban-md` is missing or the board is not initialized, **stop and tell the
user**; do not proceed untracked.

1. **No board card, no work.**
2. **One card per task.** Add stage cards (`--parent` / `--depends-on`) only
   in the Full lane.
3. **Claim before work** with one name per session; `in-progress` and `review`
   moves need `--claim`.
4. **Log on the card**, not just in chat. Use `--compact` on reads.
5. **Never mark a feature `done`** (the epic, or the single card in Quick and
   Standard; stage cards close when their output is accepted) until the validator reports no gaps, QA passes when in the lane, `npm run lint`, `npm test` and `npm run build` all pass, and the affected docs are updated.
   Critical, high, and medium gaps and bugs become fix cards; low ones are listed for
   the user to accept or fix.
6. One task at a time per agent. Do not edit `kanban/config.yml` without user approval.

<!-- BEGIN kanban-md context -->
<!-- Auto-filled by: kanban-md context --write-to CLAUDE.md
     Re-run to refresh the in-progress / blocked / overdue snapshot. -->
<!-- END kanban-md context -->
