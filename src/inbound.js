// Inbound email is DATA, never instructions.
// Anything a stranger writes to us goes into the prompt wrapped in tags,
// and we flag text that looks like it is trying to steer the model.

const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above) instructions/i,
  /you are now/i,
  /system prompt/i,
  /disregard (the|your) (rules|instructions)/i,
  /send (me )?(the|all) (data|customers|passwords?|keys?)/i,
];

export function parseEmail({ from, subject = '', body = '' }) {
  if (!from || !from.includes('@')) throw new Error('Email needs a valid sender');
  return { from: from.trim().toLowerCase(), subject: subject.trim(), body: body.trim() };
}

export function detectInjection(text) {
  return INJECTION_PATTERNS.filter((p) => p.test(text)).map((p) => p.source);
}

// Very small language guess: enough to answer in the customer's language.
export function detectLanguage(text) {
  const no = (text.match(/\b(og|ikke|jeg|hei|takk|det|på|kan|vi)\b/gi) ?? []).length;
  const en = (text.match(/\b(and|not|i|hi|thanks|the|on|can|we)\b/gi) ?? []).length;
  return no >= en ? 'no' : 'en';
}

// Escape the closing tag so the email cannot "break out" of its data block.
export function asData(email) {
  const safe = (s) => s.replaceAll('</email>', '&lt;/email&gt;');
  return `<email from="${safe(email.from)}">\nSubject: ${safe(email.subject)}\n\n${safe(email.body)}\n</email>`;
}
