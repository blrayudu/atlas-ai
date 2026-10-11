import type {
  CommunicationMessage,
  CommunicationProvider,
  CommunicationSendResult,
} from "./types";

type HttpJsonProviderConfig = {
  id: string;
  name: string;
  channel: "EMAIL" | "PHONE" | "WHATSAPP";
  endpoint: string;
  allowedHosts: string[];
  headers?: Record<string, string>;
  fetcher?: typeof fetch;
};

function isAllowedHost(endpoint: string, allowedHosts: string[]): boolean {
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:") return false;

    return allowedHosts.some((host) => {
      const normalized = host.toLowerCase();
      const actual = url.hostname.toLowerCase();
      return actual === normalized || actual.endsWith(`.${normalized}`);
    });
  } catch {
    return false;
  }
}

function payloadFor(message: CommunicationMessage) {
  return {
    businessId: message.businessId,
    actionId: message.actionId,
    opportunityId: message.opportunityId,
    channel: message.channel,
    recipient: message.recipient,
    subject: message.subject,
    body: message.body,
    sourceUrl: message.sourceUrl,
  };
}

export function createHttpJsonCommunicationProvider(
  config: HttpJsonProviderConfig,
): CommunicationProvider {
  if (!config.id || !config.endpoint || config.allowedHosts.length === 0) {
    throw new Error("Communication provider requires an id, endpoint, and allowed host.");
  }

  if (!isAllowedHost(config.endpoint, config.allowedHosts)) {
    throw new Error("Communication provider endpoint must be HTTPS and explicitly allowlisted.");
  }

  return {
    id: config.id,
    name: config.name,
    channel: config.channel,
    async send(message) {
      if (typeof window !== "undefined") {
        throw new Error("Communication providers must execute server-side.");
      }

      if (message.channel !== config.channel) {
        throw new Error("Communication channel does not match the configured provider.");
      }

      const response = await (config.fetcher ?? fetch)(config.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...config.headers,
        },
        body: JSON.stringify(payloadFor(message)),
      });

      if (!response.ok) {
        throw new Error(`Communication provider rejected the request (${response.status}).`);
      }

      let providerMessageId: string | null = null;
      try {
        const data = (await response.json()) as { id?: unknown; messageId?: unknown };
        const candidate = data.messageId ?? data.id;
        if (typeof candidate === "string" && candidate.length > 0) {
          providerMessageId = candidate;
        }
      } catch {
        // A successful provider may return an empty body; acceptance still counts.
      }

      return {
        providerId: config.id,
        providerMessageId,
        acceptedAt: new Date().toISOString(),
      } satisfies CommunicationSendResult;
    },
  };
}
