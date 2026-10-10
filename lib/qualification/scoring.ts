import type { Opportunity } from "@/lib/opportunities";
import type { IdealCustomerProfile } from "./types";

function normalize(value?: string) {
  return value?.trim().toLowerCase() ?? "";
}

function matchesAny(value: string | undefined, candidates: string[]) {
  const normalized = normalize(value);
  return Boolean(normalized && candidates.some((candidate) => normalized.includes(normalize(candidate))));
}

function signalScore(opportunity: Opportunity, type: Opportunity["signals"][number]["type"]) {
  return opportunity.signals.find((signal) => signal.type === type)?.score ?? 0;
}

export function scoreQualification(opportunity: Opportunity, profile: IdealCustomerProfile) {
  const serviceSignal = signalScore(opportunity, "SERVICE_RELEVANCE");
  const geographicSignal = signalScore(opportunity, "GEOGRAPHIC_FIT");
  const customerSignal = signalScore(opportunity, "CUSTOMER_FIT");
  const intentSignal = signalScore(opportunity, "BUYING_INTENT");
  const recencySignal = signalScore(opportunity, "RECENCY");

  const serviceFit = profile.serviceKeywords.length
    ? Math.max(serviceSignal, matchesAny(opportunity.serviceIntent, profile.serviceKeywords) ? 100 : 0)
    : serviceSignal;
  const geographicFit = profile.locations.length
    ? Math.max(geographicSignal, matchesAny(opportunity.location, profile.locations) ? 100 : 0)
    : geographicSignal;
  const customerFit = profile.customerTypes.length
    ? Math.max(customerSignal, matchesAny(opportunity.summary, profile.customerTypes) ? 100 : 0)
    : customerSignal;

  const fitScore = Math.round(serviceFit * 0.45 + geographicFit * 0.2 + customerFit * 0.35);
  const intentScore = Math.round(intentSignal * 0.7 + recencySignal * 0.3);
  const qualificationScore = Math.round(fitScore * 0.55 + intentScore * 0.45);

  return { fitScore, intentScore, qualificationScore };
}
