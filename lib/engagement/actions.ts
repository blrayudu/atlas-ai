import type { EngagementPreparation } from "./types";

export const ENGAGEMENT_ACTION_STATUS = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
export type EngagementActionStatus = (typeof ENGAGEMENT_ACTION_STATUS)[number];

export type EngagementAction = {
  id: string;
  businessId: string;
  opportunityId: string;
  preparedAt: string;
  createdAt: string;
  updatedAt: string;
  channel: EngagementPreparation["channel"];
  recipient: string | null;
  sourceUrl: string | null;
  readiness: EngagementPreparation["readiness"];
  status: EngagementActionStatus;
  requiresApproval: boolean;
  decisionAt: string | null;
  decisionReason: string | null;
};

export type EngagementActionDecision = "APPROVE" | "REJECT" | "CANCEL";
