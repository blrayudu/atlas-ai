export interface FollowUpItem { id: string; name: string; status: string; followUpAt: string; overdue?: boolean }
export interface DashboardMetrics {
  opportunities: number; openOpportunities: number; qualified: number; converted: number;
  qualificationRate: number; conversionRate: number;
  opportunityStatusCounts: Record<string, number>; leadStageCounts: Record<string, number>;
  leads: number; leadAttention: number;
  followUpsDue: FollowUpItem[]; followUpsDueCount: number; upcomingFollowUps: FollowUpItem[];
  draftsApproved: number; draftsPending: number; draftsTotal: number;
  revenueEvents: number; netRevenue: number; customers: number; isEmpty: boolean;
}
export function aggregateDashboard(input?: {
  opportunities?: Array<{ status?: string }>;
  leads?: Array<{ id: string; name?: string; status?: string; followUpAt?: string | null }>;
  drafts?: Array<{ status?: string }>;
  revenueEvents?: Array<{ type?: string; amount?: number | null; customerId?: string | null }>;
  now?: Date | string;
}): DashboardMetrics;
