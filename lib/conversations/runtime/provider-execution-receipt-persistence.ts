import type {
  CommunicationMessage,
  CommunicationProvider,
} from "@/lib/communication/types";
import { buildConversationProviderExecutionAudit } from "./provider-execution-audit";
import {
  executeConversationOutbound,
  type ConversationProviderExecutionInput,
} from "./provider-execution";
import { buildConversationProviderExecutionIdentity } from "./provider-execution-identity";
import { buildConversationProviderExecutionReceipt } from "./provider-execution-receipt";
import type { ConversationProviderExecutionReceiptStore } from "./provider-execution-receipt-store";

export type ConversationProviderExecutionPersistenceInput =
  ConversationProviderExecutionInput & {
    message: CommunicationMessage;
  };

export type ConversationProviderExecutionPersistenceResult = {
  execution: Awaited<ReturnType<typeof executeConversationOutbound>>;
  receipt: ReturnType<typeof buildConversationProviderExecutionReceipt>;
};

export async function executeAndPersistConversationProviderExecution(
  provider: CommunicationProvider,
  store: ConversationProviderExecutionReceiptStore,
  input: ConversationProviderExecutionPersistenceInput,
): Promise<ConversationProviderExecutionPersistenceResult> {
  const identity = buildConversationProviderExecutionIdentity(
    input.message,
    input.request.conversationId,
  );
  const existingReceipt = store.get(identity.key);
  const executedKeys = new Set(input.executedKeys ?? []);

  if (existingReceipt?.executed) {
    executedKeys.add(identity.key);
  }

  const execution = await executeConversationOutbound(provider, {
    ...input,
    executedKeys: [...executedKeys],
  });

  if (existingReceipt?.executed) {
    return { execution, receipt: existingReceipt };
  }

  const audit = buildConversationProviderExecutionAudit(execution, identity);
  const receipt = store.save(buildConversationProviderExecutionReceipt(audit));

  return { execution, receipt };
}
