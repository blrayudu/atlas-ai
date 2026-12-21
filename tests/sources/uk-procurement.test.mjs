import assert from "node:assert/strict";
import test from "node:test";
import { buildFindTenderQuery, isSafeFindTenderNextUrl, parseFindTenderReleases } from "../../lib/sources/uk-procurement.mjs";

const release = {
  id: "012345-2026",
  ocid: "ocds-h6vhtk-123456",
  date: "2026-12-16T10:00:00Z",
  tag: ["tender"],
  buyer: { name: "Example City Council" },
  tender: {
    title: "Website redesign and digital services",
    description: "Seeking a supplier for a public website redesign.",
    tenderPeriod: { endDate: "2027-01-20T12:00:00Z" },
    value: { amount: 50000, currency: "GBP" },
    items: [{ classification: { id: "72000000", description: "IT services" } }],
  },
};

test("builds bounded Find a Tender date query without credentials", () => {
  const url = buildFindTenderQuery(new Date("2026-12-17T12:00:00Z"), 7);
  assert.equal(url.origin, "https://www.find-tender.service.gov.uk");
  assert.equal(url.searchParams.get("limit"), "100");
  assert.equal(url.searchParams.get("updatedFrom"), "2026-12-10T12:00:00");
  assert.equal(url.searchParams.get("updatedTo"), "2026-12-17T12:00:00");
  assert.equal(url.searchParams.has("apiKey"), false);
});

test("caps lookback to 30 days", () => {
  const url = buildFindTenderQuery(new Date("2026-12-17T12:00:00Z"), 999);
  assert.equal(url.searchParams.get("updatedFrom"), "2026-11-17T12:00:00");
});

test("accepts only same-host, same-endpoint HTTPS pagination URLs", () => {
  assert.equal(isSafeFindTenderNextUrl("https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages?cursor=abc"), true);
  assert.equal(isSafeFindTenderNextUrl("http://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages"), false);
  assert.equal(isSafeFindTenderNextUrl("https://attacker.example/api/1.0/ocdsReleasePackages"), false);
  assert.equal(isSafeFindTenderNextUrl("https://www.find-tender.service.gov.uk/redirect?url=https://attacker.example"), false);
});

test("maps public tender releases into evidence-backed B2B opportunities", () => {
  const result = parseFindTenderReleases({ releases: [release] }, { capturedAt: "2026-12-17T12:00:00Z" });
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "Example City Council");
  assert.equal(result[0].location, "United Kingdom");
  assert.match(result[0].summary, /Tender deadline/);
  assert.match(result[0].summary, /50000 GBP/);
  assert.equal(result[0].publishedAt, release.date);
  assert.equal(result[0].contactability, "UNKNOWN");
  assert.equal(result[0].evidence[0].sourceUrl, "https://www.find-tender.service.gov.uk/Notice/012345-2026");
});


test("extracts published buyer contactPoint details from the matching OCDS buyer party", () => {
  const withContact = {
    ...release,
    buyer: { ...release.buyer, id: "buyer-1" },
    parties: [{
      id: "buyer-1",
      name: "Example City Council",
      roles: ["buyer"],
      contactPoint: {
        name: "Procurement Team",
        email: "procurement@example.gov.uk",
        telephone: "+44 20 1234 5678",
        url: "https://www.example.gov.uk/procurement",
      },
    }],
  };
  const [result] = parseFindTenderReleases({ releases: [withContact] });
  assert.equal(result.email, "procurement@example.gov.uk");
  assert.equal(result.phone, "+44 20 1234 5678");
  assert.equal(result.evidence[1].sourceUrl, "https://www.example.gov.uk/procurement");
  assert.match(result.evidence[1].summary, /verify the site identity/);
});

test("applies optional keyword and CPV prefix filters", () => {
  assert.equal(parseFindTenderReleases({ releases: [release] }, { filters: { keywords: ["website"] } }).length, 1);
  assert.equal(parseFindTenderReleases({ releases: [release] }, { filters: { keywords: ["construction"] } }).length, 0);
  assert.equal(parseFindTenderReleases({ releases: [release] }, { filters: { cpvPrefixes: ["72"] } }).length, 1);
  assert.equal(parseFindTenderReleases({ releases: [release] }, { filters: { cpvPrefixes: ["45"] } }).length, 0);
});

test("ignores malformed and non-identifiable releases", () => {
  assert.deepEqual(parseFindTenderReleases({ releases: [{ ...release, id: "" }, { ...release, tender: {} }] }), []);
});

test("excludes award-only releases from tender discovery", () => {
  const award = { ...release, id: "award-2026", tag: ["award"] };
  assert.deepEqual(parseFindTenderReleases({ releases: [award] }), []);
});
