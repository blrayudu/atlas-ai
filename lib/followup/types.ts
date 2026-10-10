import type { OpportunityStatus } from "@/lib/opportunities";

export const FOLLOW_UP_CHANNELS = ["EMAIL", "WHATSAPP", "WEBSITE"] as const;
export type FollowUpChannel = (typeof FOLLOW_UP_CHANNELS)[number];

export const FOLLOW_UP_TRIGGERS = [
  "OPPORTUNITY_QUALIFIED",
  "OPPORTUNITY_HOT",
  "NO_RESPONSE",
  "APPOINTMENT_PENDING",
] as const;
export type FollowUpTrigger = (typeof FOLLOW_UP_TRIGGERS)[number];

export const FOLLOW_UP_ACTIONS = ["SEND_MESSAGE", "WAIT", "STOP"] as const;
export type FollowUpAction = (typeof FOLLOW_UP_ACTIONS)[number];

export type FollowUpStep = {
  id: string;
  delayMinutes: number;
  channel: FollowUpChannel;
  action: FollowUpAction;
  messageTemplate?: string;
};

export type FollowUpPolicy = {
  id: string;
  businessId: string;
  name: string;
  enabled: boolean;
  trigger: FollowUpTrigger;
  allowedStatuses: OpportunityStatus[];
  allowedChannels: FollowUpChannel[];
  requireContactable: boolean;
  requireLead: boolean;
  maxStepsPerTarget: number;
  cooldownMinutes: number;
  steps: FollowUpStep[];
};

export type FollowUpTarget = {
  businessId: string;
  opportunityId: string;
  leadId?: string;
  status: OpportunityStatus;
  contactability: "UNKNOWN" | "CONTACTABLE" | "NOT_CONTACTABLE" | "DO_NOT_CONTACT";
  lastActionAt?: string;
  metadata?: Record<string, unknown>;
};

export type FollowUpEligibility = {
  eligible: boolean;
  reasons: string[];
};

export type FollowUpRunStatus = "PLANNED" | "EXECUTED" | "PAUSED" | "STOPPED" | "BLOCKED" | "FAILED";

export type FollowUpActionRecord = {
  id: string;
  businessId: string;
  policyId: string;
  opportunityId: string;
  leadId?: string;
  stepId: string;
  channel: FollowUpChannel;
  action: FollowUpAction;
  status: FollowUpRunStatus;
  scheduledAt: string;
  executedAt?: string;
  reason?: string;
  message?: string;
};
