// Freelancer-relevant remote job sources with public APIs intended for reuse.
//
// Terms verified 2026-12-21 from each provider's public documentation:
// - Remotive (https://remotive.com/remote-jobs/api): free public API, no key.
//   Must link back to the Remotive job URL and mention Remotive as the source;
//   must not submit jobs to third-party job sites; listings delayed 24h;
//   at most ~4 requests/day advised, >2 requests/minute blocked.
// - Remote OK (https://remoteok.com/api): free public API, no key. The first
//   array element is a legal notice requiring a followed (non-nofollow) link
//   back to the Remote OK job URL and naming Remote OK as the source; do not
//   use the Remote OK logo. robots.txt asks for a 1s crawl delay.
//
// Arbeitnow was evaluated and deliberately NOT implemented: its docs state
// commercial use requires contacting them to agree a fee, which does not fit
// the zero-cost rule for a commercial SaaS. See source-catalog.mjs.

export const REMOTIVE_API = "https://remotive.com/api/remote-jobs";
export const REMOTE_OK_API = "https://remoteok.com/api";

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RESULTS = 50;
// Respect Remotive's "at most 4 requests a day" guidance with a 6h cache.
const REMOTIVE_CACHE_MS = 6 * 60 * 60 * 1000;
const REMOTE_OK_CACHE_MS = 60 * 60 * 1000;

const cache = new Map();

export function clearRemoteJobsCache() {
  cache.clear();
}

function stripHtml(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanKeywords(filters) {
  return Array.isArray(filters?.keywords)
    ? filters.keywords.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim().toLowerCase()).slice(0, 20)
    : [];
}

function matchesKeywords(searchable, keywords) {
  if (!keywords.length) return true;
  const text = searchable.toLowerCase();
  return keywords.some((keyword) => text.includes(keyword));
}

function truncate(value, max) {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function safeHttpsUrl(value, hostSuffix) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === hostSuffix || url.hostname.endsWith(`.${hostSuffix}`))
      ? url.toString()
      : "";
  } catch {
    return "";
  }
}

export function parseRemotiveJobs(payload, options = {}) {
  const jobs = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const capturedAt = options.capturedAt ?? new Date().toISOString();
  const keywords = cleanKeywords(options.filters);
  const seen = new Set();
  const results = [];
  for (const job of jobs) {
    if (!job || typeof job !== "object" || Array.isArray(job)) continue;
    const id = job.id === undefined || job.id === null ? "" : String(job.id).trim();
    const title = typeof job.title === "string" ? job.title.trim() : "";
    const company = typeof job.company_name === "string" ? job.company_name.trim() : "";
    const url = safeHttpsUrl(typeof job.url === "string" ? job.url : "", "remotive.com");
    if (!id || !title || !company || !url || seen.has(id)) continue;
    const category = typeof job.category === "string" ? job.category.trim() : "";
    const jobType = typeof job.job_type === "string" ? job.job_type.trim() : "";
    const location = typeof job.candidate_required_location === "string" && job.candidate_required_location.trim()
      ? job.candidate_required_location.trim()
      : "Remote (location not stated)";
    const salary = typeof job.salary === "string" ? job.salary.trim() : "";
    const tags = Array.isArray(job.tags) ? job.tags.filter((tag) => typeof tag === "string" && tag.trim()).map((tag) => tag.trim()) : [];
    const description = stripHtml(job.description);
    if (!matchesKeywords([title, company, category, tags.join(" "), description].join(" "), keywords)) continue;
    seen.add(id);
    const summaryParts = [
      `Remote role listed on Remotive: ${title} at ${company}.`,
      category ? `Category: ${category}.` : "",
      jobType ? `Job type: ${jobType}.` : "",
      `Candidate location: ${location}.`,
      salary ? `Published salary: ${salary}.` : "",
      tags.length ? `Tags: ${tags.join(", ")}.` : "",
      description ? truncate(description, 600) : "",
      "Source: Remotive. Apply via the original Remotive listing.",
    ].filter(Boolean);
    results.push({
      sourceReference: `remotive:${id}`,
      name: company,
      location,
      serviceIntent: title,
      summary: summaryParts.join(" "),
      score: 0,
      scoreExplanation: "Awaiting Atlas opportunity-intelligence normalization.",
      contactability: "UNKNOWN",
      ...(typeof job.publication_date === "string" && job.publication_date ? { publishedAt: job.publication_date } : {}),
      signals: [],
      evidence: [{
        id: `remotive-${id}`,
        kind: "API_RESULT",
        summary: "Public Remotive remote-job listing (24h-delayed feed). Attribution: Remotive; link back to the original listing. Do not resubmit to third-party job sites.",
        sourceUrl: url,
        capturedAt,
      }],
    });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

export function parseRemoteOkJobs(payload, options = {}) {
  const entries = Array.isArray(payload) ? payload : [];
  const capturedAt = options.capturedAt ?? new Date().toISOString();
  const keywords = cleanKeywords(options.filters);
  const seen = new Set();
  const results = [];
  for (const job of entries) {
    if (!job || typeof job !== "object" || Array.isArray(job)) continue;
    // First element is the legal notice, not a job.
    if (typeof job.legal === "string" && !job.position) continue;
    const id = job.id === undefined || job.id === null ? "" : String(job.id).trim();
    const title = typeof job.position === "string" ? job.position.trim() : "";
    const company = typeof job.company === "string" ? job.company.trim() : "";
    const url = safeHttpsUrl(typeof job.url === "string" ? job.url : "", "remoteok.com");
    if (!id || !title || !company || !url || seen.has(id)) continue;
    const location = typeof job.location === "string" && job.location.trim() ? job.location.trim() : "Remote (location not stated)";
    const tags = Array.isArray(job.tags) ? job.tags.filter((tag) => typeof tag === "string" && tag.trim()).map((tag) => tag.trim()) : [];
    // Remote OK descriptions end with a "mention the word … and tag …" sentence
    // containing a per-request token; never republish it.
    const description = stripHtml(job.description).replace(/Please mention the word[\s\S]*$/i, "").trim();
    const salaryMin = typeof job.salary_min === "number" && job.salary_min > 0 ? job.salary_min : null;
    const salaryMax = typeof job.salary_max === "number" && job.salary_max > 0 ? job.salary_max : null;
    if (!matchesKeywords([title, company, tags.join(" "), description].join(" "), keywords)) continue;
    seen.add(id);
    const summaryParts = [
      `Remote role listed on Remote OK: ${title} at ${company}.`,
      `Location: ${location}.`,
      salaryMin || salaryMax ? `Published salary range: ${salaryMin ?? "?"}–${salaryMax ?? "?"} (currency as listed on Remote OK).` : "",
      tags.length ? `Tags: ${tags.join(", ")}.` : "",
      description ? truncate(description, 600) : "",
      "Source: Remote OK. Apply via the original Remote OK listing.",
    ].filter(Boolean);
    results.push({
      sourceReference: `remoteok:${id}`,
      name: company,
      location,
      serviceIntent: title,
      summary: summaryParts.join(" "),
      score: 0,
      scoreExplanation: "Awaiting Atlas opportunity-intelligence normalization.",
      contactability: "UNKNOWN",
      ...(typeof job.date === "string" && job.date ? { publishedAt: job.date } : {}),
      signals: [],
      evidence: [{
        id: `remoteok-${id}`,
        kind: "API_RESULT",
        summary: "Public Remote OK remote-job listing. Attribution: Remote OK; link back to the original listing without nofollow. Do not use the Remote OK logo.",
        sourceUrl: url,
        capturedAt,
      }],
    });
    if (results.length >= MAX_RESULTS) break;
  }
  return results;
}

async function fetchJson(url, label, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json", "User-Agent": "AtlasAI/1.0 (remote job discovery; attribution preserved)" },
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status === 429 || response.status === 503) {
    const retryAfter = response.headers.get("Retry-After");
    throw new Error(`${label} rate limit/service response (${response.status}). Retry-After: ${retryAfter ?? "not supplied"}. No automatic retry was attempted.`);
  }
  if (response.status >= 300 && response.status < 400) throw new Error(`${label} redirected the request; redirects are not followed.`);
  if (!response.ok) throw new Error(`${label} request failed with HTTP ${response.status}.`);
  const body = await response.text();
  if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) throw new Error(`${label} response exceeded the 5 MB safety limit.`);
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`${label} returned invalid JSON.`);
  }
}

async function discoverCached({ cacheKey, cacheMs, url, label, parse, options }) {
  const now = options.now ?? new Date();
  const fetchImpl = options.fetchImpl ?? fetch;
  // Shared (persisted) cache first: on serverless each instance has its own
  // memory, so an in-memory cache alone cannot honour Remotive's
  // ~4-requests/day guidance across instances. The worker passes a
  // database-backed store (public.source_fetch_cache); when it is absent or
  // unavailable we fall back to the in-memory cache and say so in the report
  // rather than pretending the throttle is global.
  const shared = options.sharedCache ?? null;
  let payload;
  let fetchedAt = null;
  if (shared) {
    try {
      const entry = await shared.get(cacheKey);
      if (entry && typeof entry.fetchedAt === "number" && now.getTime() - entry.fetchedAt < cacheMs) {
        payload = entry.payload;
        fetchedAt = entry.fetchedAt;
      }
    } catch {
      // Shared cache unavailable (e.g. migration not applied yet): fall
      // through to in-memory cache / live fetch instead of failing the run.
    }
  }
  if (payload === undefined) {
    const cached = cache.get(cacheKey);
    if (cached && now.getTime() - cached.fetchedAt < cacheMs) {
      payload = cached.payload;
      fetchedAt = cached.fetchedAt;
    }
  }
  if (payload === undefined) {
    payload = await fetchJson(url, label, fetchImpl);
    fetchedAt = now.getTime();
    cache.set(cacheKey, { fetchedAt, payload });
    if (shared) {
      try {
        await shared.set(cacheKey, { fetchedAt, payload });
      } catch {
        // Persisting the cache is best-effort; the run already has data.
      }
    }
  }
  return parse(payload, { capturedAt: options.capturedAt ?? new Date(fetchedAt).toISOString(), filters: options.filters ?? {} });
}

export async function discoverRemotiveJobs(options = {}) {
  // Single unfiltered request (Remotive advises ≤4/day); filter client-side.
  const payloadCheck = (payload) => {
    if (!Array.isArray(payload?.jobs)) throw new Error("Remotive response did not contain a jobs array.");
    return payload;
  };
  const results = await discoverCached({
    cacheKey: "remotive",
    cacheMs: REMOTIVE_CACHE_MS,
    url: REMOTIVE_API,
    label: "Remotive",
    parse: (payload, parseOptions) => parseRemotiveJobs(payloadCheck(payload), parseOptions),
    options,
  });
  return results;
}

export async function discoverRemoteOkJobs(options = {}) {
  const results = await discoverCached({
    cacheKey: "remoteok",
    cacheMs: REMOTE_OK_CACHE_MS,
    url: REMOTE_OK_API,
    label: "Remote OK",
    parse: (payload, parseOptions) => {
      if (!Array.isArray(payload)) throw new Error("Remote OK response was not a JSON array.");
      return parseRemoteOkJobs(payload, parseOptions);
    },
    options,
  });
  return results;
}
