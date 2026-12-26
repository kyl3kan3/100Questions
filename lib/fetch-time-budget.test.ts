import { afterEach, describe, expect, it, vi } from "vitest";

import { FetchTimeBudget } from "./fetch-time-budget";

describe("FetchTimeBudget", () => {
  afterEach(() => vi.useRealTimers());

  it("caps per-hop timeout by remaining budget", () => {
    vi.useFakeTimers();
    const budget = new FetchTimeBudget(5_000);

    expect(budget.timeoutForNextHop(15_000)).toBe(5_000);

    vi.advanceTimersByTime(1);
    expect(budget.timeoutForNextHop(15_000)).toBe(4_999);
    expect(budget.timeoutForNextHop(1_000)).toBe(1_000);
  });

  it("throws when the budget is exhausted", () => {
    const budget = new FetchTimeBudget(0);
    expect(budget.exhausted).toBe(true);
    expect(() => budget.timeoutForNextHop(1_000)).toThrow(
      /fetch_time_budget_exceeded/i,
    );
  });
});
