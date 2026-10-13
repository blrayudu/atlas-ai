import type {
  CommunicationMessage,
  CommunicationProvider,
} from "@/lib/communication/types";
import {
  buildConversationProviderExecutionAudit,
  type ConversationProviderExecutionAudit,
} from "./provider-execution-audit";
import {
  executeConversationOutbound,
  type ConversationProviderExecutionInput,
} from "./provider-execution";
import { buildConversationProviderExecutionIdentity } from "./provider-execution-identity";

export type ConversationProviderExecutionAnalysis = {
  execution: Awaited<ReturnType<typeof executeConversationOutbound>>;
  audit: ConversationProviderExecutionAudit;
};

export async function analyzeConversationProviderExecution(
  provider: CommunicationProvider,
  input: ConversationProviderExecutionInput & { message: CommunicationMessage },
): Promise<ConversationProviderExecutionAnalysis> {
  const execution = await executeConversationOutbound(provider, input);
  const identity = buildConversationProviderExecutionIdentity(
    input.message,
    input.request.conversationId,
  );

  return {
    execution,
    audit: buildConversationProviderExecutionAudit(execution, identity),
  };
}
