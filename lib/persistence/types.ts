export type TenantRecord = {
  id: string;
  business_id: string;
};

export type TenantRepository<T extends TenantRecord> = {
  list(): Promise<T[]>;
  get(id: string): Promise<T | null>;
  upsert(record: T): Promise<T>;
  remove(id: string): Promise<void>;
};
