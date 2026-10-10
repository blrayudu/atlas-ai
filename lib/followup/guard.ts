export type FollowUpUsage = {
  businessId: string;
  month: string;
  actions: number;
};

export type FollowUpLimits = {
  maxActionsPerMonth: number;
  maxActionsPerMinute: number;
};

export type FollowUpGuardState = {
  usage: FollowUpUsage;
  recentActionTimestamps: number[];
};

export function canExecuteFollowUp(
  state: FollowUpGuardState,
  limits: FollowUpLimits,
  now = Date.now(),
) {
  const minuteAgo = now - 60_000;
  const recent = state.recentActionTimestamps.filter((timestamp) => timestamp >= minuteAgo);
  const monthlyAllowed = state.usage.actions < limits.maxActionsPerMonth;
  const rateAllowed = recent.length < limits.maxActionsPerMinute;

  return {
    allowed: monthlyAllowed && rateAllowed,
    reason: !monthlyAllowed
      ? "Monthly follow-up usage limit reached."
      : !rateAllowed
        ? "Follow-up rate limit reached."
        : undefined,
    recentActionTimestamps: recent,
  };
}
