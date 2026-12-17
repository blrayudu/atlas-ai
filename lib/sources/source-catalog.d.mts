export type SourceAvailability =
  | "AVAILABLE"
  | "CONNECTED_SOURCE"
  | "ELIGIBLE_NOT_CONNECTED"
  | "NOT_CONNECTED";

export type SourceCatalogEntry = {
  id: string;
  name: string;
  availability: SourceAvailability;
  regions: string[];
  audiences: Array<"BUSINESS" | "CONSUMER">;
  category: string;
  access: string;
  contactPolicy: string;
  description: string;
};

export const SOURCE_CATALOG: SourceCatalogEntry[];

export const SOURCE_AVAILABILITY: SourceAvailability[];

export function getSourceAvailabilityLabel(
  availability: SourceAvailability | string,
): string;
