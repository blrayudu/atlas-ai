import type { EngineeringCapability, EngineeringExecutionAdapter, EngineeringExecutionPolicy } from "./types";
import { createControlledExecutor } from "./types";
import type { EngineeringExecutorMap } from "../scheduler/types";

export type EngineeringAdapterRegistry = Partial<Record<EngineeringCapability, EngineeringExecutionAdapter>>;

export const createEngineeringExecutorMap = (
  policy: EngineeringExecutionPolicy,
  adapters: EngineeringAdapterRegistry = {},
): EngineeringExecutorMap => {
  const capabilityByStage: Partial<Record<keyof EngineeringExecutorMap, EngineeringCapability>> = {
    IMPLEMENT: "IMPLEMENT_CODE",
    REPAIR: "REPAIR_CODE",
    PR: "CREATE_PR",
    GATE: "RUN_GATE",
    MERGE: "MERGE_PR",
    VERIFY: "VERIFY_MERGE",
  };

  const executors: EngineeringExecutorMap = {
    INSPECT: async () => ({ status: "COMPLETED" }),
    PLAN: async () => ({ status: "COMPLETED" }),
    VALIDATE: async () => ({ status: "COMPLETED" }),
  };

  for (const [stage, capability] of Object.entries(capabilityByStage) as Array<
    [keyof EngineeringExecutorMap, EngineeringCapability]
  >) {
    executors[stage] = createControlledExecutor(policy, capability, adapters[capability]);
  }

  return executors;
};
