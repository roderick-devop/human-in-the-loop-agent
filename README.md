# human-in-the-loop-agent

An email agent that **drafts, checks and waits for a human**. It never sends on its own.

I run my own small studio, and I built an automation system to handle customer email, invoicing and publishing. This repo is a small, standalone version of the patterns that system depends on. It contains no production code, customer data or keys.

## The pipeline

```
incoming email
   │  treated as DATA, wrapped in <email> tags (src/inbound.js)
   ▼
injection check ──► suspicious? → blocked, the model never sees it
   ▼
draft from the LLM (src/agent.js), within a cost cap per run (src/budget.js)
   ▼
rule checks (src/checks.js): no prices, links, promises or leaked instructions, right language
   ▼
approval queue (src/queue.js): a human approves, edits or rejects
   ▼
send: only approved items, and only once
```

## Three rules

1. **The agent proposes, a human decides.** `approveAndSend()` is the only path to sending. Blocked, rejected or already-sent items can never go out.
2. **Untrusted text is data, not instructions.** Inbound email is wrapped in tags, can't escape them, and obvious prompt-injection attempts are stopped before the model call.
3. **No new version unless it beats the old one.** `npm run eval` scores the pipeline on fixed cases (`evals/cases.json`) and exits with code 1 if the score drops below the last accepted baseline. CI runs it on every push.

There is also a **cost cap**. Every model call reserves its worst-case cost *before* it runs, and the run stops with `BudgetExceeded` rather than overspending.

## Run it

Needs Node 20 or later. There are no dependencies.

```bash
npm test          # 9 tests
npm run demo      # three sample emails: two drafts, one blocked injection
npm run eval      # eval gate: ACCEPTED / REJECTED
```

By default it uses a deterministic offline model, so everything runs without an API key. Set `ANTHROPIC_API_KEY` to use a real model.

## What I'd add next

- An LLM-as-judge eval next to the rule-based cases, checked against human ratings.
- Logging of every human edit to a draft, so the edits become new eval cases.
- Per-customer context lookup, with least-privilege access for the agent.
