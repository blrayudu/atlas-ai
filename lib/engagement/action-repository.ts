import type { EngagementAction, EngagementActionDecision } from "./actions";
import type { EngagementPreparation } from "./types";

const ACTIONS_KEY = "atlas.engagement.actions";

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

function key(businessId: string) {
  return `${ACTIONS_KEY}:${businessId}`;
}

export function listEngagementActions(businessId: string): EngagementAction[] {
  if (!canUseStorage()) return [];
  const raw = window.localStorage.getItem(key(businessId));
  return raw ? (JSON.parse(raw) as EngagementAction[]) : [];
}

function saveAll(businessId: string, actions: EngagementAction[]) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(key(businessId), JSON.stringify(actions));
}

export function createEngagementAction(preparation: EngagementPreparation): EngagementAction | null {
  if (!canUseStorage()) return null;
  if (preparation.readiness === "BLOCKED" || preparation.readiness === "DO_NOT_CONTACT") return null;
  if (preparation.channel === "NONE" || !preparation.recipient) return null;

  const existing = listEngagementActions(preparation.businessId);
  const duplicate = existing.find((item) => item.opportunityId === preparation.opportunityId && ["PENDING", "APPROVED"].includes(item.status));
  if (duplicate) return duplicate;

  const now = new Date().toISOString();
  const action: EngagementAction = {
    id: `eng-action-${crypto.randomUUID()}`,
    businessId: preparation.businessId,
    opportunityId: preparation.opportunityId,
    preparedAt: preparation.preparedAt,
    createdAt: now,
    updatedAt: now,
    channel: preparation.channel,
    recipient: preparation.recipient,
    sourceUrl: preparation.sourceUrl,
    readiness: preparation.readiness,
    status: "PENDING",
    requiresApproval: true,
    decisionAt: null,
    decisionReason: null,
  };
  saveAll(preparation.businessId, [action, ...existing]);
  return action;
}

export function decideEngagementAction(businessId: string, actionId: string, decision: EngagementActionDecision, reason = ""): EngagementAction | null {
  const existing = listEngagementActions(businessId);
  const current = existing.find((item) => item.id === actionId);
  if (!current || current.status !== "PENDING") return null;

  const status: EngagementAction["status"] = decision === "APPROVE" ? "APPROVED" : decision === "REJECT" ? "REJECTED" : "CANCELLED";
  const now = new Date().toISOString();
  const updated: EngagementAction = {
    ...current,
    status,
    updatedAt: now,
    decisionAt: now,
    decisionReason: reason || null,
  };
  saveAll(businessId, existing.map((item) => (item.id === actionId ? updated : item)));
  return updated;
}
