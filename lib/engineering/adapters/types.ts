import type { EngineeringRunnerState, EngineeringStageExecutor } from "../runner/types";

export type EngineeringCapability =
  | "IMPLEMENT_CODE"
  | "REPAIR_CODE"
  | "CREATE_PR"
  | "RUN_GATE"
  | "MERGE_PR"
  | "VERIFY_MERGE";

export type EngineeringExecutionPolicy = {
  allowedCapabilities: EngineeringCapability[];
  blockedCapabilities?: EngineeringCapability[];
};

export type EngineeringExecutionAdapter = {
  capability: EngineeringCapability;
  execute: EngineeringStageExecutor;
};

export const isCapabilityAllowed = (
  policy: EngineeringExecutionPolicy,
  capability: EngineeringCapability,
): boolean =>
  policy.allowedCapabilities.includes(capability) &&
  !policy.blockedCapabilities?.includes(capability);

export const createControlledExecutor = (
  policy: EngineeringExecutionPolicy,
  capability: EngineeringCapability,
  adapter?: EngineeringExecutionAdapter,
): EngineeringStageExecutor => {
  return async (state: EngineeringRunnerState) => {
    if (!isCapabilityAllowed(policy, capability)) {
      return {
        status: "BLOCKED" as const,
        reason: `Capability ${capability} is not allowed by the execution policy`,
      };
    }

    if (!adapter || adapter.capability !== capability) {
      return {
        status: "BLOCKED" as const,
        reason: `No controlled executor configured for ${capability}`,
      };
    }

    return adapter.execute(state);
  };
};