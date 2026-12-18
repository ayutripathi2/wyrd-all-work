# All work — "What do I do first?" (Wyrd assignment, Part 1)

The starting screen was one flat 9-column table: 50 jobs, every row the same
volume, overdue only tinted in one cell, done work mixed in with live work.
This redesign answers three questions first, then shows the work grouped by
what it needs from you.

**Run it:** `python3 -m http.server 8000` in this folder, then open
<http://localhost:8000>. (Opening `index.html` directly won't load the data —
browsers block `fetch` from `file://`.) No build step; plain HTML/CSS/JS,
relative paths, so it deploys to GitHub Pages as-is.

## The 3 questions (10 am, coffee in hand)

1. **What is late or blocked right now — what will hurt today if I ignore it?**
2. **What must move today** (due today / tomorrow) **and who owns it?**
3. **What is waiting on the client, so I should nudge — not work?**

Each is a big count at the top of the page, readable in under 5 seconds.
Clicking a count filters the list to just that group; clicking again clears it.

## What I removed, grouped and moved — and why

**Removed**
- *The table itself.* Nine equal columns forced you to read every row to find
  the three that matter. Rows are now cards with a clear first line (title)
  and a muted second line (client · brand · type · ID · exact due date).
- *Low/normal priority tags.* Only `urgent` and `high` get a tag. If everything
  is labelled, nothing is.
- *Dead sidebar links* (Shoots / Post / Admin…). The sidebar now does one real
  job: clients, with live counts and a red dot showing how many of that
  client's jobs are late or blocked. Clicking a client filters the list.

**Grouped**
- Work is grouped by what it needs from you, in urgency order:
  🔴 **Late & blocked** → 🟠 **Due today / tomorrow** → 🟡 **With the client**
  → ⚪ **Later** → ✅ **Done**. Inside a group, soonest due first, then priority.
- *Done is collapsed by default.* 9 of the 50 jobs were finished and competing
  for attention with live work. It's one click away, never in the way.
- A job that is both late *and* with the client sits in Late & blocked —
  late wins, because that's the one that hurts. (Its "With client" tag still
  shows, so you know the next move is a nudge.)

**Moved**
- *Due date → relative text.* "3d late", "Today", "Tomorrow", "Fri · in 4d"
  is what you actually decide with at 10 am. The exact date is kept on the
  muted second line — demoted, not dropped.
- *ID and type → second line.* Needed for reference, useless for triage.
- *Owners → avatars with full name + role on hover*, so "who owns what must
  move today" is answerable without decoding initials.

**Kept honest**
- Colour is never the only signal: every group, tag and due label also says
  it in words.
- "Today" is the `today` date inside `data/work-items.json` (2026-11-20),
  not your system clock, so late/due maths matches the data.
- `data/` is untouched. Filters (client, owner, status, search) run on the
  real items, and the filtered view lives in the URL hash, so it's shareable.

## The three states

Use the **State** switcher in the header (or `#state=empty` /
`#state=overloaded` in the URL):

- **Normal** — the real 50 jobs.
- **Empty** — zero jobs, with a proper empty state (and a different one when
  your *filters* hide everything, because those are different problems).
- **Overloaded** — 5× the data (250 jobs, generated from the real items with
  suffixed IDs so filters still work). Groups show counts and page in with
  "Show more", so the page stays scannable instead of becoming a wall.

Light/dark theme toggle (remembered), responsive down to phone width, and
the same paper/ink/orange visual language as Part 2, so the two parts feel
like one product.

## AI tools

Built with Muse (Meta AI) assistance: Ayu directed the work, chose the
order of assignments, reviewed the plan and explicitly approved proceeding
inside the starter repo; Muse wrote the code and this note from that plan.
The design decisions above are the ones Ayu signed off on.
