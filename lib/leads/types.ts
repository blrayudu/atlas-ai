export const LEAD_STATUSES = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "HOT",
  "BOOKED",
  "CONVERTED",
  "LOST",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Lead = {
  id: string;
  name: string;
  contact: string;
  service: string;
  preferredTime: string;
  notes: string;
  status: LeadStatus;
  score: number;
  createdAt: string;
  opportunityId?: string | null;
  contactRoute?: string | null;
  contactability?: string;
  evidence?: unknown[];
  stageChangedAt?: string | null;
  followUpAt?: string | null;
  updatedAt?: string;
};

export type LeadFilters = {
  status: "ALL" | LeadStatus;
  search: string;
};
