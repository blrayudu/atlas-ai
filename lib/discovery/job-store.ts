import type { DiscoveryJob } from "./jobs";

export type DiscoveryJobStore = {
  list(): DiscoveryJob[];
  get(id: string): DiscoveryJob | undefined;
  getByIdempotencyKey(idempotencyKey: string): DiscoveryJob | undefined;
  save(job: DiscoveryJob): DiscoveryJob;
};

const STORAGE_KEY = "atlas-discovery-jobs";

function readLocalStorage(): DiscoveryJob[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as DiscoveryJob[];
  } catch {
    return [];
  }
}

function writeLocalStorage(items: DiscoveryJob[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }
}

export function createLocalStorageDiscoveryJobStore(): DiscoveryJobStore {
  return {
    list: readLocalStorage,
    get: (id) => readLocalStorage().find((job) => job.id === id),
    getByIdempotencyKey: (idempotencyKey) =>
      readLocalStorage().find((job) => job.idempotencyKey === idempotencyKey),
    save: (job) => {
      const items = readLocalStorage();
      const index = items.findIndex((item) => item.id === job.id);
      if (index < 0) items.push(job);
      else items[index] = job;
      writeLocalStorage(items);
      return job;
    },
  };
}
