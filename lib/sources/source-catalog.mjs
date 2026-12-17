export const SOURCE_CATALOG = [
  {
    id: "workspace-csv",
    name: "Your CSV / CRM exports",
    availability: "AVAILABLE",
    regions: ["Workspace-defined"],
    audiences: ["BUSINESS", "CONSUMER"],
    category: "Customer-provided records",
    access: "User-provided data",
    contactPolicy: "Importing contact details does not establish permission to contact.",
    description: "Bring your own enquiry or customer records. Atlas scores them locally; it does not independently verify intent.",
  },
  {
    id: "uk-find-tender",
    name: "UK Find a Tender",
    availability: "CONNECTED_SOURCE",
    regions: ["United Kingdom"],
    audiences: ["BUSINESS"],
    category: "Public procurement",
    access: "Official public API · no key",
    contactPolicy: "Contact permission remains unknown.",
    description: "Live source adapter for published UK public-sector procurement notices.",
  },
  {
    id: "eu-ted",
    name: "EU Tenders Electronic Daily (TED)",
    availability: "ELIGIBLE_NOT_CONNECTED",
    regions: ["European Union"],
    audiences: ["BUSINESS"],
    category: "Public procurement",
    access: "Official anonymous Search API · no key",
    contactPolicy: "Published notice visibility does not grant marketing consent.",
    description: "Official public search API verified; adapter and field mapping are a separate implementation step.",
  },
  {
    id: "consumer-public-demand",
    name: "Public consumer demand signals",
    availability: "NOT_CONNECTED",
    regions: ["Global goal · not yet covered"],
    audiences: ["CONSUMER"],
    category: "Consumer requests and buying intent",
    access: "Source-by-source permission review required",
    contactPolicy: "No scraping, login bypass, or unsolicited outreach.",
    description: "No external consumer-demand source is active yet. Only workspace-provided consumer records are currently supported.",
  },
] ;

export const SOURCE_AVAILABILITY = ["AVAILABLE", "CONNECTED_SOURCE", "ELIGIBLE_NOT_CONNECTED", "NOT_CONNECTED"];

export function getSourceAvailabilityLabel(availability) {
  const labels = {
    AVAILABLE: "Available",
    CONNECTED_SOURCE: "Live adapter",
    ELIGIBLE_NOT_CONNECTED: "Verified candidate",
    NOT_CONNECTED: "Not connected",
  };
  return labels[availability] ?? "Unknown";
}
