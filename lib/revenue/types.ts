export const REVENUE_EVENT_TYPES = [
  "OPPORTUNITY_CREATED",
  "LEAD_CREATED",
  "FOLLOW_UP_EXECUTED",
  "APPOINTMENT_BOOKED",
  "CUSTOMER_CONVERTED",
  "REVENUE_REALIZED",
  "REFUND",
] as const;
export type RevenueEventType = (typeof REVENUE_EVENT_TYPES)[number];

export const ATTRIBUTION_MODELS = ["FIRST_TOUCH", "LAST_TOUCH", "LINEAR"] as const;
export type AttributionModel = (typeof ATTRIBUTION_MODELS)[number];

export type RevenueEvent = {
  id: string;
  businessId: string;
  type: RevenueEventType;
  occurredAt: string;
  opportunityId?: string;
  leadId?: string;
  customerId?: string;
  appointmentId?: string;
  followUpActionId?: string;
  source?: string;
  channel?: string;
  amount?: number;
  currency?: string;
  metadata?: Record<string, unknown>;
};

export type RevenueTouchpoint = {
  eventId: string;
  businessId: string;
  opportunityId?: string;
  leadId?: string;
  occurredAt: string;
  source?: string;
  channel?: string;
  kind: RevenueEventType;
};

export type AttributionRecord = {
  id: string;
  businessId: string;
  revenueEventId: string;
  opportunityId?: string;
  leadId?: string;
  model: AttributionModel;
  touchpointEventId: string;
  attributedAmount: number;
  share: number;
  reason: string;
  createdAt: string;
};

export type RevenueSummary = {
  businessId: string;
  model: AttributionModel;
  grossRevenue: number;
  refunds: number;
  netRevenue: number;
  attributedRevenue: number;
  convertedCustomers: number;
  bookedAppointments: number;
  opportunities: number;
  leads: number;
  followUps: number;
};