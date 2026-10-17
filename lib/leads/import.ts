import { createHash } from "node:crypto";
import { LEAD_STATUSES, type LeadStatus } from "./types";

export type ParsedLeadImport = {
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  status?: LeadStatus;
  score?: number;
  service: string | null;
  preferredTime: string | null;
  notes: string;
  importKey: string;
};

const MAX_ROWS = 250;
const MAX_BYTES = 512 * 1024;

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function value(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const result = row[normalizeHeader(key)];
    if (result) return result.trim();
  }
  return "";
}

function importKey(email: string, phone: string): string {
  const identity = email || phone.replace(/\D/g, "");
  return createHash("sha256").update(identity).digest("hex");
}

export function parseLeadCsv(input: string): ParsedLeadImport[] {
  const bytes = Buffer.byteLength(input, "utf8");
  if (bytes > MAX_BYTES) throw new Error("CSV file is too large. Maximum size is 512 KB.");

  const lines = input.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) throw new Error("CSV must contain a header row and at least one lead.");
  if (lines.length - 1 > MAX_ROWS) throw new Error("CSV contains too many rows. Maximum is 250 leads per import.");

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  if (!headers.includes("name")) throw new Error("CSV must include a name column.");
  if (!headers.includes("email") && !headers.includes("phone")) {
    throw new Error("CSV must include an email or phone column for deduplication.");
  }

  const seen = new Set<string>();
  return lines.slice(1).map((line, index) => {
    const cells = parseCsvLine(line);
    const record = Object.fromEntries(headers.map((header, cellIndex) => [header, cells[cellIndex] ?? ""]));
    const name = value(record, "name");
    const email = value(record, "email").toLowerCase() || null;
    const phone = value(record, "phone") || null;
    const identity = email || phone?.replace(/\D/g, "") || "";
    if (!name || !identity) throw new Error(`Row ${index + 2} needs a name and email or phone.`);

    const key = importKey(email ?? "", phone ?? "");
    if (seen.has(key)) throw new Error(`Row ${index + 2} duplicates another row in this import.`);
    seen.add(key);

    const status = value(record, "status").toUpperCase();
    const parsedScore = Number(value(record, "score"));
    return {
      name,
      email,
      phone,
      source: value(record, "source") || null,
      status: status && LEAD_STATUSES.includes(status as LeadStatus) ? (status as LeadStatus) : undefined,
      score: Number.isFinite(parsedScore) ? Math.max(0, Math.min(100, Math.round(parsedScore))) : undefined,
      service: value(record, "service") || null,
      preferredTime: value(record, "preferred_time", "preferredTime") || null,
      notes: value(record, "notes"),
      importKey: key,
    };
  });
}
