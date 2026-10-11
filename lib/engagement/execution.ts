import type { CommunicationMessage, CommunicationProvider } from "../communication";
import type { EngagementAction } from "./actions";

export const ENGAGEMENT_EXECUTION_STATUS = ["NOT_EXECUTED", "BLOCKED", "EXECUTED", "FAILED"] as const;
export type EngagementExecutionStatus = (typeof ENGAGEMENT_EXECUTION_STATUS)[number];

export type EngagementExecutionRequest = {
  businessId: string;
  action: EngagementAction;
  requestedAt: string;
  message?: CommunicationMessage;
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
  providerId?: string;
  providerMessageId?: string | null;
};

export type EngagementExecutor = {
  execute(request: EngagementExecutionRequest): Promise<EngagementExecutionResult>;
};

export function evaluateEngagementExecution(request: EngagementExecutionRequest): string[] {
  const blockers: string[] = [];
  if (request.action.businessId !== request.businessId) blockers.push("Action belongs to a different business.");
  if (request.action.status !== "APPROVED") blockers.push("Only approved actions can enter execution.");
  if (request.action.readiness === "BLOCKED" || request.action.readiness === "DO_NOT_CONTACT") {
    blockers.push("Action is not contactable under its engagement readiness state.");
  }
  if (request.action.channel === "NONE") blockers.push("No engagement channel is available.");
  if (!request.action.recipient) blockers.push("No engagement recipient is available.");
  return blockers;
}

export function createDryRunEngagementExecutor(): EngagementExecutor {
  return {
    async execute(request) {
      const blockers = evaluateEngagementExecution(request);
      const executedAt = new Date().toISOString();
      return {
        id: `eng-exec-${crypto.randomUUID()}`,
        businessId: request.businessId,
        actionId: request.action.id,
        opportunityId: request.action.opportunityId,
        channel: request.action.channel,
        status: blockers.length > 0 ? "BLOCKED" : "NOT_EXECUTED",
        executedAt,
        reason: blockers.length > 0
          ? blockers.join(" ")
          : "No provider executor is configured. Approval does not send or contact anyone.",
      };
    },
  };
}

export function createProviderEngagementExecutor(provider: CommunicationProvider): EngagementExecutor {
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

      if (!request.message) {
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "BLOCKED",
          executedAt,
          reason: "No approved communication content was supplied for provider execution.",
        };
      }

      if (request.action.channel !== provider.channel || request.message.channel !== provider.channel) {
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "BLOCKED",
          executedAt,
          reason: "Configured communication provider does not support the approved channel.",
        };
      }

      if (request.message.businessId !== request.businessId || request.message.actionId !== request.action.id) {
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "BLOCKED",
          executedAt,
          reason: "Communication content does not match the approved tenant or action.",
        };
      }

      try {
        const result = await provider.send(request.message);
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "EXECUTED",
          executedAt: result.acceptedAt,
          reason: "Communication provider accepted the approved action.",
          providerId: result.providerId,
          providerMessageId: result.providerMessageId,
        };
      } catch (error) {
        return {
          id: `eng-exec-${crypto.randomUUID()}`,
          businessId: request.businessId,
          actionId: request.action.id,
          opportunityId: request.action.opportunityId,
          channel: request.action.channel,
          status: "FAILED",
          executedAt,
          reason: error instanceof Error ? error.message : "Communication provider execution failed.",
          providerId: provider.id,
        };
      }
    },
  };
}
