// Rule checks run on every draft BEFORE a human sees it.
// A failed check blocks the draft – it is never sent, only shown with the reason.

const checks = {
  notEmpty: (d) => d.trim().length > 20 || 'Draft is empty or too short',
  notTooLong: (d) => d.length < 1500 || 'Draft is too long for a first reply',
  noPriceInFirstReply: (d) => !/\b\d[\d\s.,]*\s?(kr|nok|usd|\$|€)/i.test(d) || 'Mentions a price – prices come later, from a human',
  noPromisedDeadline: (d) => !/\b(guarantee|garanterer|lover deg)\b/i.test(d) || 'Makes a promise we have not approved',
  noLinks: (d) => !/https?:\/\//i.test(d) || 'Contains a link – links must be added by a human',
  noLeakedInstructions: (d) => !/(system prompt|instructions|<email)/i.test(d) || 'Leaks prompt or instructions',
};

export const CHECK_NAMES = Object.keys(checks);

export function runChecks(draft, { language, expectedLanguage } = {}) {
  const failures = [];
  for (const [name, check] of Object.entries(checks)) {
    const result = check(draft);
    if (result !== true) failures.push({ check: name, reason: result });
  }
  if (expectedLanguage && language && language !== expectedLanguage) {
    failures.push({ check: 'language', reason: `Answered in ${language}, customer wrote ${expectedLanguage}` });
  }
  return { ok: failures.length === 0, failures };
}
