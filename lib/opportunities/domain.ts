import { createOpportunity, detectDuplicate } from "./index";
import type { Opportunity } from "./types";

export function normalizeOpportunityKey(input: {
  email?: string;
  phone?: string;
  sourceReference?: string;
}) {
  if (input.email?.trim()) return `email:${input.email.trim().toLowerCase()}`;
  if (input.phone?.trim()) return `phone:${input.phone.replace(/\D/g, "")}`;
  if (input.sourceReference?.trim()) return `source:${input.sourceReference.trim().toLowerCase()}`;
  return "";
}

export function ingestOpportunity(
  input: Parameters<typeof createOpportunity>[0],
): Opportunity {
  const duplicateKey = input.duplicateKey ?? normalizeOpportunityKey(input);
  const duplicate = duplicateKey ? detectDuplicate(input.businessId, duplicateKey) : null;

  if (duplicate) {
    return createOpportunity({
      ...input,
      duplicateKey,
      status: "DUPLICATE",
      summary: input.summary || `Duplicate of opportunity ${duplicate.id}`,
    });
  }

  return createOpportunity({ ...input, duplicateKey });
}
