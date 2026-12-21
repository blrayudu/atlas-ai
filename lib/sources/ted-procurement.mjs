const TED_SEARCH_API = "https://api.ted.europa.eu/v3/notices/search";
const TED_ORIGIN = new URL(TED_SEARCH_API).origin;
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 20_000;
const TED_FIELDS = [
  "publication-number",
  "publication-date",
  "notice-version",
  "notice-title",
  "notice-type",
  "form-type",
  "buyer-name",
  "buyer-contact-point",
  "buyer-email",
  "buyer-internet-address",
  "buyer-touchpoint-contact-point",
  "buyer-touchpoint-email",
  "buyer-touchpoint-internet-address",
  "buyer-touchpoint-name",
  "touchpoint-tel-buyer",
  "buyer-country",
  "classification-cpv",
  "deadline-receipt-tender-date-lot",
  "estimated-value-proc",
  "estimated-value-cur-proc",
  "description-proc",
];

function clampLookback(value) {
  return Math.min(30, Math.max(1, Math.floor(Number(value) || 7)));
}

function formatDate(value) {
  return value.toISOString().slice(0, 10).replaceAll("-", "");
}

export function buildTedSearchRequest(now = new Date(), lookbackDays = 7, page = 1) {
  const days = clampLookback(lookbackDays);
  const from = new Date(now.getTime() - days * 86_400_000);
  const pageNumber = Math.min(MAX_PAGES, Math.max(1, Math.floor(Number(page) || 1)));
  return {
    query: `form-type = competition AND publication-date = (${formatDate(from)} <> ${formatDate(now)}) SORT BY publication-date DESC`,
    fields: [...TED_FIELDS],
    page: pageNumber,
    limit: PAGE_SIZE,
    scope: "ACTIVE",
    checkQuerySyntax: false,
    paginationMode: "PAGE_NUMBER",
  };
}

export function isSafeTedApiUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === TED_ORIGIN && url.pathname === new URL(TED_SEARCH_API).pathname;
  } catch {
    return false;
  }
}

function localizedText(value) {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const entries = Object.entries(value);
  const preferred = entries.find(([language]) => language.toLowerCase() === "eng") ?? entries[0];
  if (!preferred) return "";
  const content = Array.isArray(preferred[1]) ? preferred[1].find((item) => typeof item === "string") : preferred[1];
  return typeof content === "string" ? content.trim() : "";
}

function stringList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim());
}

function firstString(value) {
  return stringList(Array.isArray(value) ? value : [value])[0] ?? "";
}

function findTedLink(value) {
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findTedLink(item);
      if (found) return found;
    }
    return "";
  }
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string" && /^https:\/\/ted\.europa\.eu\//i.test(item)) return item;
    if (key !== "xml" && key !== "pdf") {
      const found = findTedLink(item);
      if (found) return found;
    }
  }
  return "";
}

function matchesFilters(notice, filters) {
  const title = localizedText(notice["notice-title"]);
  const buyer = localizedText(notice["buyer-name"]);
  const description = localizedText(notice["description-proc"]);
  const searchable = [title, buyer, description].join(" ").toLowerCase();
  const keywords = Array.isArray(filters.keywords)
    ? filters.keywords.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim().toLowerCase())
    : [];
  if (keywords.length && !keywords.some((keyword) => searchable.includes(keyword))) return false;
  const prefixes = Array.isArray(filters.cpvPrefixes)
    ? filters.cpvPrefixes.filter((item) => typeof item === "string" && item.trim())
    : [];
  const codes = stringList(notice["classification-cpv"]);
  if (prefixes.length && !codes.some((code) => prefixes.some((prefix) => code.startsWith(prefix)))) return false;
  return true;
}

export function parseTedNotices(payload, options = {}) {
  const notices = Array.isArray(payload?.notices) ? payload.notices : [];
  const capturedAt = options.capturedAt ?? new Date().toISOString();
  const filters = options.filters ?? {};
  return notices.flatMap((notice) => {
    if (!notice || typeof notice !== "object" || Array.isArray(notice)) return [];
    const publicationNumber = typeof notice["publication-number"] === "string" ? notice["publication-number"].trim() : "";
    const title = localizedText(notice["notice-title"]);
    const buyer = localizedText(notice["buyer-name"]);
    if (!publicationNumber || !title || !buyer || !matchesFilters(notice, filters)) return [];
    const publicationDate = typeof notice["publication-date"] === "string" ? notice["publication-date"] : undefined;
    const version = typeof notice["notice-version"] === "string" ? notice["notice-version"] : "";
    const countryCodes = stringList(notice["buyer-country"]);
    const cpvCodes = stringList(notice["classification-cpv"]);
    const deadline = firstString(notice["deadline-receipt-tender-date-lot"]);
    const amount = typeof notice["estimated-value-proc"] === "string" || typeof notice["estimated-value-proc"] === "number"
      ? String(notice["estimated-value-proc"])
      : "";
    const currency = firstString(notice["estimated-value-cur-proc"]);
    const description = localizedText(notice["description-proc"]);
    const buyerEmail = firstString(notice["buyer-email"]) || firstString(notice["buyer-touchpoint-email"]);
    const buyerPhone = firstString(notice["touchpoint-tel-buyer"]);
    const buyerWebsite = firstString(notice["buyer-internet-address"]) || firstString(notice["buyer-touchpoint-internet-address"]);
    const buyerContactPoint = localizedText(notice["buyer-contact-point"]) || localizedText(notice["buyer-touchpoint-contact-point"]) || localizedText(notice["buyer-touchpoint-name"]);
    const summaryParts = [
      `EU public procurement competition notice published by ${buyer}: ${title}.`,
      description,
      buyerContactPoint ? `Buyer contact point: ${buyerContactPoint}.` : "",
      countryCodes.length ? `Buyer country code(s): ${countryCodes.join(", ")}.` : "",
      deadline ? `Tender deadline: ${deadline}.` : "",
      amount ? `Published estimated value: ${amount}${currency ? ` ${currency}` : ""}.` : "",
      cpvCodes.length ? `CPV classification(s): ${cpvCodes.join(", ")}.` : "",
    ].filter(Boolean);
    const sourceUrl = findTedLink(notice.links)
      || `https://ted.europa.eu/en/search/result?query=${encodeURIComponent(`ND = ${publicationNumber}`)}`;
    return [{
      sourceReference: `ted:${publicationNumber}${version ? `:${version}` : ""}`,
      name: buyer,
      ...(buyerEmail ? { email: buyerEmail } : {}),
      ...(buyerPhone ? { phone: buyerPhone } : {}),
      location: "European Union",
      serviceIntent: title,
      summary: summaryParts.join(" "),
      score: 0,
      scoreExplanation: "Awaiting Atlas opportunity-intelligence normalization.",
      contactability: "UNKNOWN",
      ...(publicationDate ? { publishedAt: publicationDate } : {}),
      signals: [],
      evidence: [{
        id: `ted-${publicationNumber.replace(/[^a-zA-Z0-9-]/g, "-")}`,
        kind: "API_RESULT",
        summary: "Published EU TED competition notice. Review the original notice and applicable reuse conditions before downstream use.",
        sourceUrl,
        capturedAt,
      }, ...(buyerWebsite ? [{
        id: `buyer-website-${publicationNumber.replace(/[^a-zA-Z0-9-]/g, "-")}`,
        kind: "API_RESULT",
        summary: "Buyer website URL published in the procurement notice; verify the site identity before use.",
        sourceUrl: buyerWebsite,
        capturedAt,
      }] : [])],
    }];
  });
}

export async function discoverTedNotices(options = {}) {
  const now = options.now ?? new Date();
  const lookbackDays = clampLookback(options.lookbackDays ?? 7);
  const filters = options.filters ?? {};
  const capturedAt = options.capturedAt ?? now.toISOString();
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const opportunities = [];
  const seen = new Set();

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const requestBody = buildTedSearchRequest(now, lookbackDays, page);
    if (!isSafeTedApiUrl(TED_SEARCH_API)) throw new Error("TED API endpoint failed the official-host safety check.");
    const response = await fetchImpl(TED_SEARCH_API, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "AtlasAI/1.0 (public procurement discovery)" },
      body: JSON.stringify(requestBody),
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 429 || response.status === 503) {
      const retryAfter = response.headers.get("Retry-After");
      throw new Error(`TED Search API rate limit/service response (${response.status}). Retry-After: ${retryAfter ?? "not supplied"}. No automatic retry was attempted.`);
    }
    if (response.status >= 300 && response.status < 400) throw new Error("TED Search API redirected the request; redirects are not followed.");
    if (!response.ok) throw new Error(`TED Search API request failed with HTTP ${response.status}.`);
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) throw new Error("TED Search API response exceeded the 5 MB safety limit.");
    let payload;
    try { payload = JSON.parse(body); } catch { throw new Error("TED Search API returned invalid JSON."); }
    if (payload?.timedOut === true) throw new Error("TED Search API reported a timed-out search; partial results were discarded.");
    if (!Array.isArray(payload?.notices)) throw new Error("TED Search API response did not contain a notices array.");

    for (const item of parseTedNotices(payload, { capturedAt, filters })) {
      if (!seen.has(item.sourceReference)) {
        seen.add(item.sourceReference);
        opportunities.push(item);
      }
    }
    if (payload.notices.length < PAGE_SIZE) break;
    if (page < MAX_PAGES) await sleep(750);
  }
  return opportunities;
}

export { TED_SEARCH_API };
