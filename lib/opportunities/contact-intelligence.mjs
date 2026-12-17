const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
const PHONE_PATTERN = /^\+?[0-9][0-9\s().-]{5,38}$/;

function safeSourceUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function sourceDescription(source) {
  if (source?.type === "CUSTOMER_IMPORT") return "Workspace-provided record; not independently verified.";
  if (source?.type === "PUBLIC_WEB" || source?.type === "OFFICIAL_API") return `Published by ${source.name || "the discovery source"}; review the original notice.`;
  if (source?.type === "OTHER") return `Provided by ${source.name || "the source"}; verify before use.`;
  return `Available in ${source?.name || "the source record"}.`;
}

/**
 * Builds a conservative, explainable contact view from fields already attached
 * to an opportunity. It performs no enrichment, guessing, network requests,
 * permission inference, or outbound communication.
 */
export function buildBuyerContactIntelligence(opportunity) {
  const source = opportunity?.source ?? {};
  const provenance = sourceDescription(source);
  const channels = [];
  const email = typeof opportunity?.email === "string" ? opportunity.email.trim() : "";
  const phone = typeof opportunity?.phone === "string" ? opportunity.phone.trim() : "";

  if (email && EMAIL_PATTERN.test(email)) {
    channels.push({
      id: "email",
      type: "EMAIL",
      label: "Email",
      value: email,
      href: `mailto:${email}`,
      provenance,
      permission: "UNKNOWN",
    });
  }

  if (phone && PHONE_PATTERN.test(phone) && phone.replace(/\D/g, "").length >= 6) {
    channels.push({
      id: "phone",
      type: "PHONE",
      label: "Phone",
      value: phone,
      href: `tel:${phone.replace(/[^+\d]/g, "")}`,
      provenance,
      permission: "UNKNOWN",
    });
  }

  const evidenceUrl = Array.isArray(opportunity?.evidence)
    ? opportunity.evidence.find((item) => safeSourceUrl(item?.sourceUrl))?.sourceUrl
    : "";
  const sourceUrl = safeSourceUrl(opportunity?.sourceUrl) || safeSourceUrl(evidenceUrl);
  const buyerWebsiteEvidence = Array.isArray(opportunity?.evidence)
    ? opportunity.evidence.find((item) => typeof item?.id === "string" && item.id.startsWith("buyer-website-") && safeSourceUrl(item.sourceUrl))
    : null;
  const buyerWebsiteUrl = safeSourceUrl(buyerWebsiteEvidence?.sourceUrl);
  if (sourceUrl) {
    channels.push({
      id: "source-record",
      type: "SOURCE_RECORD",
      label: source?.type === "PUBLIC_WEB" || source?.type === "OFFICIAL_API" ? "Open published notice" : "Open source record",
      value: source?.name || "Original source",
      href: sourceUrl,
      provenance,
      permission: "UNKNOWN",
    });
  }

  if (buyerWebsiteUrl) {
    channels.push({
      id: "buyer-website",
      type: "BUYER_WEBSITE",
      label: "Buyer website listed in notice",
      value: buyerWebsiteUrl,
      href: buyerWebsiteUrl,
      provenance: "Website URL published in the procurement notice; verify that it belongs to the buyer.",
      permission: "UNKNOWN",
    });
  }

  const hasDirectContact = channels.some((channel) => channel.type === "EMAIL" || channel.type === "PHONE");
  return {
    buyerName: typeof opportunity?.name === "string" && opportunity.name.trim() ? opportunity.name.trim() : "Buyer not identified",
    channels,
    hasDirectContact,
    directContactStatus: hasDirectContact ? "SOURCE_PROVIDED" : "NOT_FOUND_IN_RECORD",
    nextStep: hasDirectContact
      ? "These details came from the opportunity record. Confirm they are current and that your intended contact is permitted before reaching out."
      : buyerWebsiteUrl
        ? "No direct email or phone is included, but the notice lists a buyer website. Verify the website identity and use its published procurement/contact page."
        : sourceUrl
        ? "No direct email or phone is included. Open the original notice and follow its published buyer-contact or procurement-portal instructions."
        : "No direct contact details or source link are available. Verify the buyer through an official website or source before contacting them.",
    contactPermission: "UNKNOWN",
  };
}
