import assert from "node:assert/strict";
import test from "node:test";
import { aggregateDashboard } from "../../lib/dashboard/metrics.mjs";

const now = new Date("2026-12-21T12:00:00Z");
test("empty input gives honest zeros", () => {
  const m = aggregateDashboard({ now });
  assert.equal(m.opportunities, 0); assert.equal(m.followUpsDueCount, 0);
  assert.equal(m.draftsApproved, 0); assert.equal(m.isEmpty, true);
});
test("counts stages, drafts and revenue from records", () => {
  const m = aggregateDashboard({ now,
    opportunities: [{ status: "QUALIFIED" }, { status: "CONVERTED" }, { status: "DISCOVERED" }],
    leads: [{ id: "1", status: "NEW" }, { id: "2", status: "HOT" }],
    drafts: [{ status: "APPROVED" }, { status: "DRAFT" }, { status: "APPROVED" }],
    revenueEvents: [{ type: "PAYMENT", amount: 100 }, { type: "REFUND", amount: 30 }] });
  assert.equal(m.qualified, 2); assert.equal(m.converted, 1);
  assert.equal(m.leadStageCounts.HOT, 1); assert.equal(m.draftsApproved, 2);
  assert.equal(m.draftsPending, 1); assert.equal(m.netRevenue, 70);
});
test("follow-ups due excludes terminal leads and future dates, sorted oldest first", () => {
  const m = aggregateDashboard({ now, leads: [
    { id: "a", name: "A", status: "NEW", followUpAt: "2026-12-20T09:00:00Z" },
    { id: "b", name: "B", status: "HOT", followUpAt: "2026-12-21T09:00:00Z" },
    { id: "c", name: "C", status: "CONVERTED", followUpAt: "2026-12-19T09:00:00Z" },
    { id: "d", name: "D", status: "NEW", followUpAt: "2026-12-25T09:00:00Z" },
    { id: "e", name: "E", status: "NEW", followUpAt: null },
  ] });
  assert.deepEqual(m.followUpsDue.map((f) => f.id), ["a", "b"]);
  assert.equal(m.upcomingFollowUps[0].id, "d");
});
