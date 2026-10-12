import type { EngineeringExecutionPolicy } from "./types";

export const SAFE_ENGINEERING_POLICY: EngineeringExecutionPolicy = {
  allowedCapabilities: [],
};

export const createEngineeringPolicy = (
  allowedCapabilities: EngineeringExecutionPolicy["allowedCapabilities"],
): EngineeringExecutionPolicy => ({
  allowedCapabilities: [...allowedCapabilities],
});
