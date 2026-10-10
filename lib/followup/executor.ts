import type { FollowUpActionRecord, FollowUpChannel } from "./types";

export type FollowUpMessage = {
  businessId: string;
  opportunityId: string;
  leadId?: string;
  channel: FollowUpChannel;
  message: string;
};

export type FollowUpActionExecutor = {
  sendMessage(input: FollowUpMessage): Promise<{ accepted: boolean; externalId?: string }>;
};

export const mockFollowUpExecutor: FollowUpActionExecutor = {
  async sendMessage(input) {
    return {
      accepted: true,
      externalId: `mock-${input.businessId}-${input.opportunityId}-${input.channel}`,
    };
  },
};

export function toMessageInput(record: FollowUpActionRecord): FollowUpMessage | null {
  if (record.action !== "SEND_MESSAGE" || !record.message) return null;
  return {
    businessId: record.businessId,
    opportunityId: record.opportunityId,
    leadId: record.leadId,
    channel: record.channel,
    message: record.message,
  };
}
