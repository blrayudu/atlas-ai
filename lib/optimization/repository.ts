import type { ExperimentAssignment, OptimizationAnalysis, OptimizationExperiment } from "./types";

const EXPERIMENTS_KEY = "atlas-optimization-experiments";
const ASSIGNMENTS_KEY = "atlas-optimization-assignments";
const ANALYSES_KEY = "atlas-optimization-analyses";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(value));
}

export function saveOptimizationExperiment(experiment: OptimizationExperiment) {
  const next = [...read<OptimizationExperiment>(EXPERIMENTS_KEY).filter((item) => item.id !== experiment.id), experiment];
  write(EXPERIMENTS_KEY, next);
  return experiment;
}

export function getOptimizationExperiment(experimentId: string, businessId: string) {
  return read<OptimizationExperiment>(EXPERIMENTS_KEY).find((item) => item.id === experimentId && item.businessId === businessId);
}

export function listOptimizationExperiments(businessId: string) {
  return read<OptimizationExperiment>(EXPERIMENTS_KEY).filter((item) => item.businessId === businessId);
}

export function saveExperimentAssignment(assignment: ExperimentAssignment) {
  const next = [
    ...read<ExperimentAssignment>(ASSIGNMENTS_KEY).filter(
      (item) => !(item.experimentId === assignment.experimentId && item.subjectId === assignment.subjectId),
    ),
    assignment,
  ];
  write(ASSIGNMENTS_KEY, next);
  return assignment;
}

export function listExperimentAssignments(experimentId: string, businessId: string) {
  return read<ExperimentAssignment>(ASSIGNMENTS_KEY).filter(
    (item) => item.experimentId === experimentId && item.businessId === businessId,
  );
}

export function saveOptimizationAnalysis(analysis: OptimizationAnalysis) {
  const next = [...read<OptimizationAnalysis>(ANALYSES_KEY).filter((item) => item.experimentId !== analysis.experimentId), analysis];
  write(ANALYSES_KEY, next);
  return analysis;
}

export function getOptimizationAnalysis(experimentId: string, businessId: string) {
  return read<OptimizationAnalysis>(ANALYSES_KEY).find(
    (item) => item.experimentId === experimentId && item.businessId === businessId,
  );
}