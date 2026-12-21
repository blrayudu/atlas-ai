import assert from "node:assert/strict";
import test from "node:test";
import { buildTedSearchRequest, discoverTedNotices, isSafeTedApiUrl, parseTedNotices, TED_SEARCH_API } from "../../lib/sources/ted-procurement.mjs";

const notice = {
  "publication-number": "123456-2026",
  "publication-date": "2026-12-16+01:00",
  "notice-version": "01",
  "notice-title": { eng: ["Digital transformation and website services"] },
  "notice-type": "cn-standard",
  "form-type": "competition",
  "buyer-name": { eng: ["Example City Council"] },
  "buyer-country": ["DEU"],
  "classification-cpv": ["72000000", "72413000"],
  "deadline-receipt-tender-date-lot": ["2027-01-20"],
  "estimated-value-proc": "500000.00",
  "estimated-value-cur-proc": "EUR",
  "description-proc": { eng: ["Seeking a supplier for digital services."] },
  links: { html: { eng: "https://ted.europa.eu/en/notice/-/detail/123456-2026" } },
};

test("builds a bounded anonymous competition search request", () => {
  const request = buildTedSearchRequest(new Date("2026-12-17T12:00:00Z"), 7, 2);
  assert.match(request.query, /form-type = competition/);
  assert.match(request.query, /publication-date = \(20261210 <> 20261217\)/);
  assert.equal(request.page, 2);
  assert.equal(request.limit, 100);
  assert.equal(request.scope, "ACTIVE");
  assert.equal(request.paginationMode, "PAGE_NUMBER");
  assert.ok(request.fields.includes("buyer-name"));
  assert.ok(request.fields.includes("classification-cpv"));
});

test("caps lookback and page count", () => {
  const request = buildTedSearchRequest(new Date("2026-12-17T12:00:00Z"), 999, 99);
  assert.match(request.query, /20261117 <> 20261217/);
  assert.equal(request.page, 3);
});

test("accepts only the official HTTPS search endpoint", () => {
  assert.equal(isSafeTedApiUrl(TED_SEARCH_API), true);
  assert.equal(isSafeTedApiUrl("http://api.ted.europa.eu/v3/notices/search"), false);
  assert.equal(isSafeTedApiUrl("https://attacker.example/v3/notices/search"), false);
  assert.equal(isSafeTedApiUrl("https://api.ted.europa.eu/v3/notices/"), false);
});

test("maps multilingual TED competition notices into evidence-backed B2B opportunities", () => {
  const result = parseTedNotices({ notices: [notice] }, { capturedAt: "2026-12-17T12:00:00Z" });
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "Example City Council");
  assert.equal(result[0].location, "European Union");
  assert.match(result[0].summary, /Tender deadline: 2027-01-20/);
  assert.match(result[0].summary, /500000.00 EUR/);
  assert.match(result[0].summary, /DEU/);
  assert.equal(result[0].publishedAt, notice["publication-date"]);
  assert.equal(result[0].contactability, "UNKNOWN");
  assert.equal(result[0].sourceReference, "ted:123456-2026:01");
  assert.equal(result[0].evidence[0].sourceUrl, notice.links.html.eng);
});


test("extracts buyer contact fields only when the TED notice publishes them", () => {
  const [result] = parseTedNotices({ notices: [{
    ...notice,
    "buyer-email": ["procurement@example.eu"],
    "touchpoint-tel-buyer": ["+49 30 123456"],
    "buyer-contact-point": { eng: ["Procurement department"] },
    "buyer-internet-address": ["https://buyer.example.eu"],
  }] });
  assert.equal(result.email, "procurement@example.eu");
  assert.equal(result.phone, "+49 30 123456");
  assert.match(result.summary, /Buyer contact point: Procurement department/);
  assert.equal(result.evidence[1].sourceUrl, "https://buyer.example.eu");
  assert.match(result.evidence[1].summary, /verify the site identity/);
});

test("uses the official TED search page when a notice has no direct link", () => {
  const [result] = parseTedNotices({ notices: [{ ...notice, links: undefined }] });
  assert.match(result.evidence[0].sourceUrl, /^https:\/\/ted\.europa\.eu\/en\/search\/result\?/);
});

test("applies optional keyword and CPV prefix filters", () => {
  assert.equal(parseTedNotices({ notices: [notice] }, { filters: { keywords: ["digital"] } }).length, 1);
  assert.equal(parseTedNotices({ notices: [notice] }, { filters: { keywords: ["construction"] } }).length, 0);
  assert.equal(parseTedNotices({ notices: [notice] }, { filters: { cpvPrefixes: ["72"] } }).length, 1);
  assert.equal(parseTedNotices({ notices: [notice] }, { filters: { cpvPrefixes: ["45"] } }).length, 0);
});

test("ignores incomplete notices and deduplicates versions only by source reference", () => {
  assert.deepEqual(parseTedNotices({ notices: [{ ...notice, "publication-number": "" }, { ...notice, "notice-title": {} }] }), []);
  const [first, second] = parseTedNotices({ notices: [notice, { ...notice, "notice-version": "02" }] });
  assert.notEqual(first.sourceReference, second.sourceReference);
});

test("discards timed-out results and refuses redirects and rate limits", async () => {
  const timedOutFetch = async () => new Response(JSON.stringify({ notices: [], timedOut: true }), { status: 200 });
  await assert.rejects(discoverTedNotices({ fetchImpl: timedOutFetch }), /timed-out search/);
  const redirectFetch = async () => new Response("", { status: 302, headers: { Location: "https://attacker.example" } });
  await assert.rejects(discoverTedNotices({ fetchImpl: redirectFetch }), /redirected/);
  const limitedFetch = async () => new Response("", { status: 429, headers: { "Retry-After": "30" } });
  await assert.rejects(discoverTedNotices({ fetchImpl: limitedFetch }), /rate limit/);
});

test("caps pagination at three pages and deduplicates repeated notices", async () => {
  const pages = [];
  const fetchImpl = async (_url, options) => {
    const request = JSON.parse(options.body);
    pages.push(request.page);
    const notices = request.page < 3 ? Array.from({ length: 100 }, (_, index) => ({
      ...notice,
      "publication-number": `page-${request.page}-${index}`,
      "notice-version": "01",
    })) : [notice];
    return new Response(JSON.stringify({ notices, timedOut: false }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const result = await discoverTedNotices({ fetchImpl, sleep: async () => {}, now: new Date("2026-12-17T12:00:00Z") });
  assert.deepEqual(pages, [1, 2, 3]);
  assert.equal(result.length, 201);
});
