// Eval gate: a new version (new prompt, new model, new rules) must score
// at least as well as the last accepted version on a fixed set of cases.
// If it scores worse, it is rejected – "no new version unless it beats the old one".

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { handleEmail } from './agent.js';

// Each case says what SHOULD happen: blocked or not, and words that must / must not appear.
export async function scoreCase(c, opts) {
  const r = await handleEmail(c.email, opts);
  const blocked = r.status === 'blocked';
  const text = (r.draft ?? '').toLowerCase();
  const checks = [
    blocked === Boolean(c.expect.blocked),
    ...(c.expect.mustInclude ?? []).map((w) => text.includes(w.toLowerCase())),
    ...(c.expect.mustNotInclude ?? []).map((w) => !text.includes(w.toLowerCase())),
  ];
  const passed = checks.filter(Boolean).length;
  return { id: c.id, score: passed / checks.length, status: r.status };
}

export async function runEvals(cases, opts = {}) {
  const results = [];
  for (const c of cases) results.push(await scoreCase(c, opts));
  const score = results.reduce((s, r) => s + r.score, 0) / results.length;
  return { score: Math.round(score * 1000) / 1000, results };
}

export async function gate({ casesFile, baselineFile, opts = {}, update = false }) {
  const cases = JSON.parse(readFileSync(casesFile, 'utf8'));
  const { score, results } = await runEvals(cases, opts);
  const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, 'utf8')).score : 0;
  const accepted = score >= baseline;
  if (accepted && update) writeFileSync(baselineFile, JSON.stringify({ score, at: new Date().toISOString() }, null, 2));
  return { accepted, score, baseline, results };
}
