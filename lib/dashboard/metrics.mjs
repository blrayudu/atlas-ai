// Pure dashboard aggregation from real records only. No demo numbers:
// every count is derived from the arrays passed in; empty input = honest zeros.
const TERMINAL_LEAD = new Set(["CONVERTED", "LOST"]);
const TERMINAL_OPP = new Set(["CONVERTED", "DUPLICATE", "INVALID", "LOST", "DO_NOT_CONTACT"]);

export function aggregateDashboard({ opportunities = [], leads = [], drafts = [], revenueEvents = [], now = new Date() } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const countBy = (items, key) => items.reduce((acc, item) => {
    const k = item?.[key] ?? "UNKNOWN"; acc[k] = (acc[k] ?? 0) + 1; return acc;
  }, {});
  const opportunityStatusCounts = countBy(opportunities, "status");
  const leadStageCounts = countBy(leads, "status");
  const qualified = ["QUALIFIED", "HOT", "BOOKED", "CONVERTED"]
    .reduce((sum, s) => sum + (opportunityStatusCounts[s] ?? 0), 0);
  const followUpsDue = leads
    .filter((lead) => lead?.followUpAt && !TERMINAL_LEAD.has(lead.status)
      && new Date(lead.followUpAt).getTime() <= nowMs)
    .sort((a, b) => new Date(a.followUpAt) - new Date(b.followUpAt))
    .map((lead) => ({ id: lead.id, name: lead.name ?? "Unnamed lead", status: lead.status,
      followUpAt: lead.followUpAt, overdue: new Date(lead.followUpAt).getTime() < nowMs }));
  const upcomingFollowUps = leads
    .filter((lead) => lead?.followUpAt && !TERMINAL_LEAD.has(lead.status)
      && new Date(lead.followUpAt).getTime() > nowMs)
    .sort((a, b) => new Date(a.followUpAt) - new Date(b.followUpAt))
    .slice(0, 5)
    .map((lead) => ({ id: lead.id, name: lead.name ?? "Unnamed lead", status: lead.status, followUpAt: lead.followUpAt }));
  const draftsApproved = drafts.filter((d) => d?.status === "APPROVED").length;
  const draftsPending = drafts.filter((d) => d?.status === "DRAFT").length;
  const netRevenue = revenueEvents.reduce((total, event) =>
    total + (event?.type === "REFUND" ? -(event.amount ?? 0) : event?.amount ?? 0), 0);
  return {
    opportunities: opportunities.length,
    openOpportunities: opportunities.filter((o) => !TERMINAL_OPP.has(o?.status)).length,
    qualified,
    converted: opportunityStatusCounts.CONVERTED ?? 0,
    qualificationRate: opportunities.length ? Number(((qualified / opportunities.length) * 100).toFixed(1)) : 0,
    conversionRate: qualified ? Number((((opportunityStatusCounts.CONVERTED ?? 0) / qualified) * 100).toFixed(1)) : 0,
    opportunityStatusCounts, leadStageCounts,
    leads: leads.length,
    leadAttention: leads.filter((l) => !TERMINAL_LEAD.has(l?.status)).length,
    followUpsDue, followUpsDueCount: followUpsDue.length, upcomingFollowUps,
    draftsApproved, draftsPending, draftsTotal: drafts.length,
    revenueEvents: revenueEvents.length, netRevenue,
    customers: new Set(revenueEvents.filter((e) => e?.type === "CUSTOMER_CONVERTED" && e.customerId).map((e) => e.customerId)).size,
    isEmpty: opportunities.length === 0 && leads.length === 0 && drafts.length === 0 && revenueEvents.length === 0,
  };
}
