import type { Opportunity } from "./types";

export type BuyerContactChannel = {
  id: string;
  type: "EMAIL" | "PHONE" | "SOURCE_RECORD" | "BUYER_WEBSITE";
  label: string;
  value: string;
  href: string;
  provenance: string;
  permission: "UNKNOWN";
};

export type BuyerContactIntelligence = {
  buyerName: string;
  channels: BuyerContactChannel[];
  hasDirectContact: boolean;
  directContactStatus: "SOURCE_PROVIDED" | "NOT_FOUND_IN_RECORD";
  nextStep: string;
  contactPermission: "UNKNOWN";
};

export function buildBuyerContactIntelligence(
  opportunity: Partial<Opportunity> | null | undefined,
): BuyerContactIntelligence;
