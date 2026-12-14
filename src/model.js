// The model is just a function: (system, user) => Promise<string>.
// That makes it easy to swap a real LLM for a deterministic fake in tests.

// Offline model: a simple, predictable reply so the demo and evals run without an API key.
export async function offlineModel(system, user) {
  const lang = /language: no/.test(system) ? 'no' : 'en';
  const name = (/from="([^"@]+)@/.exec(user)?.[1] ?? '').split(/[._]/)[0];
  const hello = name ? name[0].toUpperCase() + name.slice(1) : '';
  return lang === 'no'
    ? `Hei ${hello},\n\nTakk for meldingen! Vi ser på saken og kommer tilbake til deg i løpet av dagen.\n\nVennlig hilsen\nDuodu Studio`
    : `Hi ${hello},\n\nThanks for your message! We are looking into it and will get back to you today.\n\nBest regards\nDuodu Studio`;
}

// Real model via the Anthropic Messages API (used only if ANTHROPIC_API_KEY is set).
export function anthropicModel({ apiKey = process.env.ANTHROPIC_API_KEY, model = 'claude-sonnet-5-5', maxTokens = 400 } = {}) {
  return async (system, user) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!res.ok) throw new Error(`Model error ${res.status}`);
    const data = await res.json();
    return data.content.map((c) => c.text ?? '').join('');
  };
}

export const defaultModel = () => (process.env.ANTHROPIC_API_KEY ? anthropicModel() : offlineModel);
