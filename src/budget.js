// Cost cap per run: every model call is charged against a budget.
// When the budget is used up, the run stops instead of quietly spending more.

export class BudgetExceeded extends Error {}

// Example prices in USD per million tokens. Set your own.
export const PRICES = { input: 3, output: 15 };

export class Budget {
  constructor(capUsd) {
    this.capUsd = capUsd;
    this.spentUsd = 0;
  }

  cost(inputTokens, outputTokens) {
    return (inputTokens * PRICES.input + outputTokens * PRICES.output) / 1_000_000;
  }

  // Check BEFORE the call, using an estimate, so we never overshoot.
  reserve(inputTokens, maxOutputTokens) {
    const worstCase = this.cost(inputTokens, maxOutputTokens);
    if (this.spentUsd + worstCase > this.capUsd) {
      throw new BudgetExceeded(`Budget ${this.capUsd} USD would be exceeded (spent ${this.spentUsd.toFixed(4)})`);
    }
  }

  charge(inputTokens, outputTokens) {
    this.spentUsd += this.cost(inputTokens, outputTokens);
    return this.spentUsd;
  }
}

// Rough token estimate (~4 characters per token) – good enough for a cap.
export const estimateTokens = (text) => Math.ceil(text.length / 4);
