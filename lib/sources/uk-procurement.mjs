const FIND_TENDER_API = "https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages";
const FIND_TENDER_ORIGIN = new URL(FIND_TENDER_API).origin;

export function buildFindTenderQuery(now = new Date(), lookbackDays = 7) {
  const days = Math.min(30, Math.max(1, Math.floor(Number(lookbackDays) || 7)));
  const from = new Date(now.getTime() - days * 86_400_000);
  const format = (date) => date.toISOString().slice(0, 19);
  const url = new URL(FIND_TENDER_API);
  url.searchParams.set("updatedFrom", format(from));
  url.searchParams.set("updatedTo", format(now));
  url.searchParams.set("limit", "100");
  return url;
}

export function isSafeFindTenderNextUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === FIND_TENDER_ORIGIN && url.pathname === new URL(FIND_TENDER_API).pathname;
  } catch {
    return false;
  }
}

function matchesFilters(release, filters) {
  const tender = release.tender ?? {};
  const searchable = [tender.title, tender.description, release.buyer?.name]
    .filter((value) => typeof value === "string").join(" ").toLowerCase();
  const keywords = Array.isArray(filters.keywords) ? filters.keywords.filter((value) => typeof value === "string" && value.trim()).map((value) => value.trim().toLowerCase()) : [];
  if (keywords.length && !keywords.some((keyword) => searchable.includes(keyword))) return false;
  const prefixes = Array.isArray(filters.cpvPrefixes) ? filters.cpvPrefixes.filter((value) => typeof value === "string" && value.trim()) : [];
  if (prefixes.length) {
    const codes = (Array.isArray(tender.items) ? tender.items : [])
      .map((item) => item?.classification?.id)
      .filter((value) => typeof value === "string");
    if (!codes.some((code) => prefixes.some((prefix) => code.startsWith(prefix)))) return false;
  }
  return true;
}

export function parseFindTenderReleases(payload, options = {}) {
  const releases = Array.isArray(payload?.releases) ? payload.releases : [];
  const capturedAt = options.capturedAt ?? new Date().toISOString();
  const filters = options.filters ?? {};
  return releases.flatMap((release) => {
    const tender = release?.tender;
    const id = typeof release?.id === "string" ? release.id : "";
    const ocid = typeof release?.ocid === "string" ? release.ocid : "";
    const title = typeof tender?.title === "string" ? tender.title.trim() : "";
    const tags = Array.isArray(release?.tag) ? release.tag : typeof release?.tag === "string" ? [release.tag] : [];
    if (tags.length && !tags.some((tag) => tag === "tender" || tag === "tenderUpdate")) return [];
    if (!id || !ocid || !title || !matchesFilters(release, filters)) return [];
    const buyer = typeof release.buyer?.name === "string" ? release.buyer.name.trim() : "UK public-sector buyer";
    const parties = Array.isArray(release.parties) ? release.parties : [];
    const buyerParty = parties.find((party) => party && release.buyer?.id && party.id === release.buyer.id)
      ?? parties.find((party) => party && Array.isArray(party.roles) && party.roles.includes("buyer"));
    const contactPoint = buyerParty?.contactPoint ?? release.buyer?.contactPoint ?? {};
    const email = typeof contactPoint.email === "string" ? contactPoint.email.trim() : "";
    const phone = typeof contactPoint.telephone === "string" ? contactPoint.telephone.trim() : "";
    const buyerWebsite = typeof contactPoint.url === "string" ? contactPoint.url.trim() : typeof buyerParty?.url === "string" ? buyerParty.url.trim() : "";
    const description = typeof tender.description === "string" ? tender.description.trim() : "";
    const deadline = typeof tender.tenderPeriod?.endDate === "string" ? tender.tenderPeriod.endDate : "";
    const amount = typeof tender.value?.amount === "number" ? tender.value.amount : null;
    const currency = typeof tender.value?.currency === "string" ? tender.value.currency : "";
    const cpv = (Array.isArray(tender.items) ? tender.items : [])
      .map((item) => item?.classification)
      .filter((item) => item && typeof item.id === "string")
      .map((item) => [item.id, item.description].filter(Boolean).join(" — "));
    const summaryParts = [
      `Public procurement notice published by ${buyer}: ${title}.`,
      description,
      deadline ? `Tender deadline: ${deadline}.` : "",
      amount !== null ? `Published estimated value: ${amount} ${currency}.` : "",
      cpv.length ? `Procurement classifications: ${cpv.join("; ")}.` : "",
    ].filter(Boolean);
    const sourceUrl = `https://www.find-tender.service.gov.uk/Notice/${encodeURIComponent(id)}`;
    return [{
      sourceReference: `${ocid}:${id}`,
      name: buyer,
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      location: "United Kingdom",
      serviceIntent: title,
      summary: summaryParts.join(" "),
      score: 0,
      scoreExplanation: "Awaiting Atlas opportunity-intelligence normalization.",
      contactability: "UNKNOWN",
      publishedAt: typeof release.date === "string" ? release.date : undefined,
      signals: [],
      evidence: [{
        id: `find-tender-${id}`,
        kind: "API_RESULT",
        summary: "Public UK Find a Tender OCDS notice. Review the original notice and its licence/terms before any downstream use.",
        sourceUrl,
        capturedAt,
      }, ...(buyerWebsite ? [{
        id: `buyer-website-${id}`,
        kind: "API_RESULT",
        summary: "Buyer website URL published in the procurement notice; verify the site identity before use.",
        sourceUrl: buyerWebsite,
        capturedAt,
      }] : [])],
    }];
  });
}

export { FIND_TENDER_API };
