export type CsvDiscoveryRecord = {
  sourceReference: string;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  serviceIntent?: string;
  summary: string;
};
export function parseCsvRecords(input: string): CsvDiscoveryRecord[];
