import type { Lead, LeadStatus } from "@/lib/leads/types";

export const DASHBOARD_STATUSES: LeadStatus[] = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "HOT",
  "BOOKED",
  "CONVERTED",
  "LOST",
];

export type DashboardMetrics = {
  totalLeads: number;
  qualifiedLeads: number;
  hotLeads: number;
  bookedLeads: number;
  convertedLeads: number;
  conversionRate: number;
  statusCounts: Record<LeadStatus, number>;
};

export function getDashboardMetrics(leads: Lead[]): DashboardMetrics {
  const statusCounts = Object.fromEntries(DASHBOARD_STATUSES.map((status) => [status, 0])) as Record<LeadStatus, number>;

  for (const lead of leads) {
    statusCounts[lead.status] += 1;
  }

  const qualifiedLeads = leads.filter((lead) =>
    ["QUALIFIED", "HOT", "BOOKED", "CONVERTED"].includes(lead.status),
  ).length;
  const bookedLeads = leads.filter((lead) => ["BOOKED", "CONVERTED"].includes(lead.status)).length;
  const convertedLeads = statusCounts.CONVERTED;

  return {
    totalLeads: leads.length,
    qualifiedLeads,
    hotLeads: statusCounts.HOT,
    bookedLeads,
    convertedLeads,
    conversionRate: leads.length ? Math.round((convertedLeads / leads.length) * 100) : 0,
    statusCounts,
  };
}

export function formatRelativeTime(value: string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Unknown time";

  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
