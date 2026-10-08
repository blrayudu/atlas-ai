export type UsageMetric = "ai_messages" | "leads" | "appointments";

export type UsageSnapshot = {
  month: string;
  plan: "free" | "pro" | "business";
  status: string;
  aiMessages: number;
  leads: number;
  appointments: number;
  limits: {
    aiMessages: number;
    leads: number;
    appointments: number;
  };
};

export type UsageResult = {
  allowed: boolean;
  current: number;
  limit: number;
  metric: UsageMetric;
};
