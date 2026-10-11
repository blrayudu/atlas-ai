export const COMMUNICATION_CHANNELS = ["EMAIL", "PHONE", "WHATSAPP"] as const;

export type CommunicationChannel = (typeof COMMUNICATION_CHANNELS)[number];

export type CommunicationMessage = {
  businessId: string;
  actionId: string;
  opportunityId: string;
  channel: CommunicationChannel;
  recipient: string;
  subject: string | null;
  body: string;
  sourceUrl: string | null;
};

export type CommunicationSendResult = {
  providerId: string;
  providerMessageId: string | null;
  acceptedAt: string;
};

export type CommunicationProvider = {
  id: string;
  name: string;
  channel: CommunicationChannel;
  send(message: CommunicationMessage): Promise<CommunicationSendResult>;
};
