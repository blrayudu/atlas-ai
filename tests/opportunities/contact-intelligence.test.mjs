import test from "node:test";
import assert from "node:assert/strict";
import { buildBuyerContactIntelligence } from "../../lib/opportunities/contact-intelligence.mjs";

const tenderOpportunity = {
  name: "City Procurement Office",
  source: { type: "PUBLIC_WEB", name: "EU TED" },
  evidence: [{ sourceUrl: "https://ted.europa.eu/en/notice/123" }],
};

test("a tender record exposes its original notice but does not invent direct contact details", () => {
  const result = buildBuyerContactIntelligence(tenderOpportunity);
  assert.equal(result.buyerName, "City Procurement Office");
  assert.equal(result.hasDirectContact, false);
  assert.equal(result.directContactStatus, "NOT_FOUND_IN_RECORD");
  assert.equal(result.contactPermission, "UNKNOWN");
  assert.equal(result.channels.length, 1);
  assert.equal(result.channels[0].type, "SOURCE_RECORD");
  assert.equal(result.channels[0].href, "https://ted.europa.eu/en/notice/123");
  assert.match(result.nextStep, /published buyer-contact or procurement-portal instructions/);
});

test("source-provided email and phone are shown with unknown permission", () => {
  const result = buildBuyerContactIntelligence({
    ...tenderOpportunity,
    email: "procurement@example.org",
    phone: "+44 20 1234 5678",
  });
  assert.equal(result.hasDirectContact, true);
  assert.deepEqual(result.channels.map((channel) => channel.type), ["EMAIL", "PHONE", "SOURCE_RECORD"]);
  assert.equal(result.channels[0].href, "mailto:procurement@example.org");
  assert.equal(result.channels[1].href, "tel:+442012345678");
  assert.ok(result.channels.every((channel) => channel.permission === "UNKNOWN"));
});

test("workspace-import provenance is explicit and does not imply verification", () => {
  const result = buildBuyerContactIntelligence({
    name: "Imported buyer",
    email: "buyer@example.org",
    source: { type: "CUSTOMER_IMPORT", name: "Workspace CSV" },
  });
  assert.match(result.channels[0].provenance, /not independently verified/);
  assert.equal(result.contactPermission, "UNKNOWN");
});

test("unsafe or malformed links and contact fields are not exposed as actionable channels", () => {
  const result = buildBuyerContactIntelligence({
    email: "not-an-email",
    phone: "call me maybe",
    source: { type: "PUBLIC_WEB", name: "Untrusted source" },
    sourceUrl: "javascript:alert(1)",
    evidence: [{ sourceUrl: "http://example.org/not-https" }],
  });
  assert.equal(result.channels.length, 0);
  assert.equal(result.hasDirectContact, false);
  assert.equal(result.directContactStatus, "NOT_FOUND_IN_RECORD");
});


test("shows a buyer website only when its URL is published as buyer-website evidence", () => {
  const result = buildBuyerContactIntelligence({
    ...tenderOpportunity,
    evidence: [
      ...tenderOpportunity.evidence,
      { id: "buyer-website-123", sourceUrl: "https://buyer.example.eu", summary: "Buyer website URL published in the procurement notice." },
    ],
  });
  assert.equal(result.hasDirectContact, false);
  assert.equal(result.channels[1].type, "BUYER_WEBSITE");
  assert.equal(result.channels[1].href, "https://buyer.example.eu/");
  assert.match(result.nextStep, /Verify the website identity/);
});

test("a safe top-level source URL takes precedence over evidence fallback", () => {
  const result = buildBuyerContactIntelligence({
    ...tenderOpportunity,
    sourceUrl: "https://www.find-tender.service.gov.uk/Notice/abc",
  });
  assert.equal(result.channels[0].href, "https://www.find-tender.service.gov.uk/Notice/abc");
});
