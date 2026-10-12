import type { EngineeringExecutionPolicy } from "./types";

export const SAFE_ENGINEERING_POLICY: EngineeringExecutionPolicy = {
  allowedCapabilities: [],
  blockedCapabilities: [
    "IMPLEMENT_CODE",
    "REPAIR_CODE",
    "CREATE_PR",
    "RUN_GATE",
    "MERGE_PR",
    "VERIFY_MERGE",
  ],
};

export const createEngineeringPolicy = (
  allowedCapabilities: EngineeringExecutionPolicy["allowedCapabilities"],
): EngineeringExecutionPolicy => ({
  allowedCapabilities: [...allowedCapabilities],
  blockedCapabilities: SAFE_ENGINEERING_POLICY.blockedCapabilities,
});
