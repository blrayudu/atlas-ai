export type PlanId = "free" | "pro" | "business";

export type PlanLimits = {
  aiMessages: number;
  leads: number;
  appointments: number;
};

export type PlanDefinition = {
  id: PlanId;
  name: string;
  description: string;
  limits: PlanLimits;
};

export const PLAN_DEFINITIONS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    description: "A simple starting point for testing Atlas.",
    limits: {
      aiMessages: 100,
      leads: 50,
      appointments: 10,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "For businesses actively converting leads with Atlas.",
    limits: {
      aiMessages: 1000,
      leads: 500,
      appointments: 100,
    },
  },
  business: {
    id: "business",
    name: "Business",
    description: "Higher limits for growing teams and higher-volume reception.",
    limits: {
      aiMessages: 5000,
      leads: 5000,
      appointments: 1000,
    },
  },
};

export function getPlanDefinition(plan: string | null | undefined): PlanDefinition {
  if (plan === "pro" || plan === "business") {
    return PLAN_DEFINITIONS[plan];
  }

  return PLAN_DEFINITIONS.free;
}
