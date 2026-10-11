import type { EngagementAction } from "./actions";

export const ENGAGEMENT_EXECUTION_STATUS = [
  "NOT_EXECUTED",
  "BLOCKED",
] as const;

export type EngagementExecutionStatus = (typeof ENGAGEMENT_EXECUTION_STATUS)[number];

export type EngagementExecutionRequest = {
  businessId: string;
  action: EngagementAction;
  requestedAt: string;
};

export type EngagementExecutionResult = {
  id: string;
  businessId: string;
  actionId: string;
  opportunityId: string;
  channel: EngagementAction["channel"];
  status: EngagementExecutionStatus;
  executedAt: string;
  reason: string;
};

export type EngagementExecutor = {
  execute(request: EngagementExecutionRequest): Promise<EngagementExecutionResult>;
};

export function evaluateEngagementExecution(request: EngagementExecutionRequest): string[] {
  const blockers: string[] = [];

  if (request.action.businessId !== request.businessId) {
    blockers.push("Action belongs to a different business.");
  }

  if (request.action.status !== "APPROVED") {
    blockers.push("Only approved actions can enter execution.");
  }

  if (request.action.readiness === "BLOCKED" || request.action.readiness === "DO_NOT_CONTACT") {
    blockers.push("Action is not contactable under its engagement readiness state.");
  }

  if (request.action.channel === "NONE") {
    blockers.push("No engagement channel is available.");
  }

  if (!request.action.recipient) {
    blockers.push("No engagement recipient is available.");
  }

  return blockers;
}

export function createDryRunEngagementExecutor(): EngagementExecutor {
  return {
    async execute(request) {
      const blockers = evaluateEngagementExecution(request);
      const executedAt = new Date().toISOString();

      if (blockers.length > 0) {
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "BLOCKED",
          executedAt,
          reason: blockers.join(" "),
        };
      }

      return {
        id: `eng-exec-${crypto.randomUUID()}`,
        businessId: request.businessId,
        actionId: request.action.id,
        opportunityId: request.action.opportunityId,
        channel: request.action.channel,
        status: "NOT_EXECUTED",
        executedAt,
        reason: "No provider executor is configured. Approval does not send or contact anyone.",
      };
    },
  };
}
