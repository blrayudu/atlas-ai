// Pure lead-pipeline rules shared by API routes and tests.
// Stages mirror LEAD_STATUSES in lib/leads/types.ts.
export const LEAD_STAGES = ["NEW","QUALIFYING","QUALIFIED","HOT","BOOKED","CONVERTED","LOST"];
const TERMINAL = new Set(["CONVERTED","LOST"]);
// Forward movement is free; moving backwards is allowed for correction
// except out of terminal stages, which require an explicit reopen.
export function canTransitionLeadStage(from, to, { reopen = false } = {}) {
  if (!LEAD_STAGES.includes(from) || !LEAD_STAGES.includes(to)) return false;
  if (from === to) return true;
  if (TERMINAL.has(from) && !reopen) return false;
  return true;
}
export function leadDedupeKey(businessId, opportunityId) {
  if (!businessId || !opportunityId) return null;
  return `${businessId}:${opportunityId}`;
}
// Build the lead record for an opportunity conversion, preserving the
// evidence and legitimate contact route exactly as discovered.
// Nothing is invented: missing contact stays null and is labelled UNKNOWN.
export function buildLeadFromOpportunity(opportunity, businessId) {
  if (!opportunity || !businessId) throw new Error("Opportunity and business are required.");
  if (opportunity.businessId && opportunity.businessId !== businessId) throw new Error("FORBIDDEN");
  const contactRoute = opportunity.email || opportunity.phone || opportunity.sourceUrl || null;
  return {
    business_id: businessId,
    opportunity_id: opportunity.id,
    name: (opportunity.name || "").trim() || "Unidentified lead",
    email: opportunity.email || null,
    phone: opportunity.phone || null,
    contact_route: contactRoute,
    contactability: opportunity.contactability || (contactRoute ? "CONTACTABLE" : "UNKNOWN"),
    source: opportunity.sourceReference || opportunity.sourceUrl || null,
    status: opportunity.status === "HOT" ? "HOT" : "QUALIFIED",
    score: Number.isFinite(opportunity.score) ? opportunity.score : 0,
    service: opportunity.serviceIntent || null,
    notes: opportunity.summary || "",
    evidence: Array.isArray(opportunity.evidence) ? opportunity.evidence : [],
  };
}
export function isDuplicateConversion(existingLead, businessId, opportunityId) {
  return Boolean(existingLead && leadDedupeKey(businessId, opportunityId)
    && existingLead.business_id === businessId
    && existingLead.opportunity_id === opportunityId);
}
