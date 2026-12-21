import assert from "node:assert/strict";
import test from "node:test";
import { SOURCE_CATALOG, SOURCE_AVAILABILITY, getSourceAvailabilityLabel } from "../../lib/sources/source-catalog.mjs";

test("catalog has unique stable IDs and known availability states", () => {
  const ids = SOURCE_CATALOG.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const source of SOURCE_CATALOG) {
    assert.ok(SOURCE_AVAILABILITY.includes(source.availability));
    assert.ok(source.regions.length > 0);
    assert.ok(source.audiences.length > 0);
    assert.ok(source.contactPolicy.length > 0);
  }
});

test("does not claim global consumer discovery is live", () => {
  const consumer = SOURCE_CATALOG.find((source) => source.id === "consumer-public-demand");
  assert.equal(consumer.availability, "NOT_CONNECTED");
  assert.deepEqual(consumer.audiences, ["CONSUMER"]);
  assert.match(consumer.description, /No external consumer-demand source is active/);
});

test("distinguishes both live procurement sources from the unconnected consumer source", () => {
  const uk = SOURCE_CATALOG.find((source) => source.id === "uk-find-tender");
  const eu = SOURCE_CATALOG.find((source) => source.id === "eu-ted");
  assert.equal(uk.availability, "CONNECTED_SOURCE");
  assert.equal(eu.availability, "CONNECTED_SOURCE");
  assert.match(eu.access, /no key/i);
});

test("availability labels are safe for unknown values", () => {
  assert.equal(getSourceAvailabilityLabel("UNRECOGNIZED"), "Unknown");
});

test("freelancer remote-job sources are live with attribution; arbeitnow deferred", () => {
  const remotive = SOURCE_CATALOG.find((source) => source.id === "remotive");
  const remoteOk = SOURCE_CATALOG.find((source) => source.id === "remote-ok");
  const arbeitnow = SOURCE_CATALOG.find((source) => source.id === "arbeitnow");
  assert.equal(remotive.availability, "CONNECTED_SOURCE");
  assert.match(remotive.access, /attribution/i);
  assert.equal(remoteOk.availability, "CONNECTED_SOURCE");
  assert.match(remoteOk.access, /attribution/i);
  assert.equal(arbeitnow.availability, "NOT_CONNECTED");
  assert.match(arbeitnow.description, /commercial/i);
});
