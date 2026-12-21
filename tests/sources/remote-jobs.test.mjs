import assert from "node:assert/strict";
import test from "node:test";
import {
  clearRemoteJobsCache,
  discoverRemoteOkJobs,
  discoverRemotiveJobs,
  parseRemoteOkJobs,
  parseRemotiveJobs,
} from "../../lib/sources/remote-jobs.mjs";

const capturedAt = "2026-12-21T00:00:00.000Z";

const remotivePayload = {
  "job-count": 3,
  jobs: [
    {
      id: 101,
      url: "https://remotive.com/remote-jobs/design/video-editor-101",
      title: "Video Editor",
      company_name: "Example Studio",
      category: "Design",
      job_type: "contract",
      publication_date: "2026-12-20T00:00:00",
      candidate_required_location: "Worldwide",
      salary: "$2,000 - $3,000",
      tags: ["video", "premiere"],
      description: "<p>Edit <b>short-form</b> videos &amp; reels.</p>",
    },
    {
      id: 101,
      url: "https://remotive.com/remote-jobs/design/duplicate-101",
      title: "Video Editor duplicate",
      company_name: "Example Studio",
    },
    {
      id: 102,
      url: "https://evil.example.com/job",
      title: "Off-host listing",
      company_name: "Example",
    },
    { id: 103, url: "https://remotive.com/remote-jobs/x", title: "", company_name: "No title" },
  ],
};

const remoteOkPayload = [
  { last_updated: 1766275200, legal: "API Terms of Service: Please link back to Remote OK and mention Remote OK as a source." },
  {
    id: "202",
    position: "Motion Graphics Designer",
    company: "Example Agency",
    location: "Remote",
    tags: ["motion", "design"],
    date: "2026-12-20T00:00:00+00:00",
    salary_min: 60000,
    salary_max: 80000,
    url: "https://remoteok.com/remote-jobs/remote-motion-designer-202",
    description: "<p>Create motion graphics.</p><p>Please mention the word <b>SECRET</b> and tag SECRET when applying.</p>",
  },
  {
    id: "203",
    position: "Backend Developer",
    company: "Example Labs",
    url: "https://remoteok.com/remote-jobs/remote-backend-203",
    description: "Build APIs.",
  },
];

test("parses Remotive jobs with attribution, dedupe and host validation", () => {
  const results = parseRemotiveJobs(remotivePayload, { capturedAt });
  assert.equal(results.length, 1);
  const [job] = results;
  assert.equal(job.sourceReference, "remotive:101");
  assert.equal(job.name, "Example Studio");
  assert.equal(job.serviceIntent, "Video Editor");
  assert.equal(job.contactability, "UNKNOWN");
  assert.match(job.summary, /Source: Remotive/);
  assert.match(job.summary, /short-form videos & reels/);
  assert.equal(job.evidence[0].sourceUrl, "https://remotive.com/remote-jobs/design/video-editor-101");
  assert.match(job.evidence[0].summary, /Attribution: Remotive/);
});

test("filters Remotive jobs by keywords", () => {
  assert.equal(parseRemotiveJobs(remotivePayload, { capturedAt, filters: { keywords: ["video editor"] } }).length, 1);
  assert.equal(parseRemotiveJobs(remotivePayload, { capturedAt, filters: { keywords: ["accountant"] } }).length, 0);
});

test("parses Remote OK jobs, skipping legal notice and stripping mention token", () => {
  const results = parseRemoteOkJobs(remoteOkPayload, { capturedAt });
  assert.equal(results.length, 2);
  const [job] = results;
  assert.equal(job.sourceReference, "remoteok:202");
  assert.match(job.summary, /Source: Remote OK/);
  assert.doesNotMatch(job.summary, /SECRET|mention the word/i);
  assert.equal(job.evidence[0].sourceUrl, "https://remoteok.com/remote-jobs/remote-motion-designer-202");
  assert.match(job.evidence[0].summary, /without nofollow/);
});

test("empty or malformed payloads yield honest empty results", () => {
  assert.deepEqual(parseRemotiveJobs(null, { capturedAt }), []);
  assert.deepEqual(parseRemotiveJobs({ jobs: "nope" }, { capturedAt }), []);
  assert.deepEqual(parseRemoteOkJobs(null, { capturedAt }), []);
  assert.deepEqual(parseRemoteOkJobs([{ legal: "terms" }], { capturedAt }), []);
});

function mockFetch(payload, counter) {
  return async () => {
    counter.count += 1;
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify(payload),
    };
  };
}

test("discovery caches responses to respect source request guidance", async () => {
  clearRemoteJobsCache();
  const remotiveCalls = { count: 0 };
  const now = new Date("2026-12-21T00:00:00.000Z");
  const first = await discoverRemotiveJobs({ now, fetchImpl: mockFetch(remotivePayload, remotiveCalls) });
  const second = await discoverRemotiveJobs({ now: new Date(now.getTime() + 60_000), fetchImpl: mockFetch(remotivePayload, remotiveCalls) });
  assert.equal(first.length, 1);
  assert.equal(second.length, 1);
  assert.equal(remotiveCalls.count, 1);

  const remoteOkCalls = { count: 0 };
  await discoverRemoteOkJobs({ now, fetchImpl: mockFetch(remoteOkPayload, remoteOkCalls) });
  await discoverRemoteOkJobs({ now: new Date(now.getTime() + 60_000), fetchImpl: mockFetch(remoteOkPayload, remoteOkCalls) });
  assert.equal(remoteOkCalls.count, 1);
  clearRemoteJobsCache();
});

test("rate-limit responses surface honest errors without retry", async () => {
  clearRemoteJobsCache();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: false, status: 429, headers: { get: () => "3600" }, text: async () => "" };
  };
  await assert.rejects(() => discoverRemotiveJobs({ fetchImpl }), /rate limit.*429.*Retry-After: 3600/);
  assert.equal(calls, 1);
  clearRemoteJobsCache();
});

test("shared persisted cache prevents refetch across instances", async () => {
  clearRemoteJobsCache();
  const store = new Map();
  const sharedCache = {
    get: async (key) => store.get(key) ?? null,
    set: async (key, entry) => { store.set(key, entry); },
  };
  const now = new Date("2026-12-21T00:00:00.000Z");
  const calls = { count: 0 };
  await discoverRemotiveJobs({ now, fetchImpl: mockFetch(remotivePayload, calls), sharedCache });
  assert.equal(calls.count, 1);
  assert.ok(store.has("remotive"));
  // Simulate a fresh serverless instance: empty memory, same shared store.
  clearRemoteJobsCache();
  const results = await discoverRemotiveJobs({
    now: new Date(now.getTime() + 60 * 60 * 1000),
    fetchImpl: mockFetch(remotivePayload, calls),
    sharedCache,
  });
  assert.equal(calls.count, 1);
  assert.equal(results.length, 1);
  clearRemoteJobsCache();
});

test("unavailable shared cache falls back instead of failing the run", async () => {
  clearRemoteJobsCache();
  const sharedCache = {
    get: async () => { throw new Error("relation does not exist"); },
    set: async () => { throw new Error("relation does not exist"); },
  };
  const calls = { count: 0 };
  const results = await discoverRemotiveJobs({ fetchImpl: mockFetch(remotivePayload, calls), sharedCache });
  assert.equal(results.length, 1);
  assert.equal(calls.count, 1);
  clearRemoteJobsCache();
});
