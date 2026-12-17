export type CsvDiscoveryRecord = {
  sourceReference: string;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  serviceIntent?: string;
  summary: string;
};

function normalizeHeader(value) {
  return value.trim().toLowerCase().replace(/[ _-]+/g, "");
}

export function parseCsvRecords(input) {
  if (typeof input !== "string") throw new Error("CSV content must be text.");
  const text = input.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  let afterQuote = false;
  let line = 1;

  const finishRow = () => {
    row.push(cell);
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
    cell = "";
    afterQuote = false;
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
        afterQuote = true;
      } else {
        cell += char;
        if (char === "\n" || (char === "\r" && text[index + 1] !== "\n")) line += 1;
      }
      continue;
    }

    if (afterQuote) {
      if (char === ",") {
        row.push(cell);
        cell = "";
        afterQuote = false;
      } else if (char === "\n" || char === "\r") {
        if (char === "\r" && text[index + 1] === "\n") index += 1;
        finishRow();
        line += 1;
      } else if (char !== " " && char !== "\t") {
        throw new Error(`Unexpected character after a quoted value on line ${line}.`);
      }
      continue;
    }

    if (char === '"') {
      if (cell.length > 0) throw new Error(`Unexpected quote inside an unquoted value on line ${line}.`);
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      finishRow();
      line += 1;
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error(`Unclosed quoted value beginning before line ${line}.`);
  if (cell.length > 0 || row.length > 0 || afterQuote) finishRow();
  if (rows.length < 2) throw new Error("Include a header row and at least one data row.");

  const headers = rows[0].map(normalizeHeader);
  if (headers.some((header) => !header)) throw new Error("Every CSV column must have a header.");
  if (new Set(headers).size !== headers.length) throw new Error("CSV contains duplicate column headers.");
  const indexOf = (key) => headers.indexOf(key);
  const nameIndex = indexOf("name");
  const emailIndex = indexOf("email");
  const phoneIndex = indexOf("phone");
  if (nameIndex < 0 || (emailIndex < 0 && phoneIndex < 0)) {
    throw new Error("CSV needs name and at least one email or phone column.");
  }

  return rows.slice(1).flatMap((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(`CSV row ${index + 2} has ${values.length} columns; expected ${headers.length}.`);
    }
    const get = (key, maxLength) => {
      const column = indexOf(key);
      return column < 0 ? "" : (values[column] ?? "").trim().slice(0, maxLength);
    };
    const name = get("name", 120);
    const email = get("email", 254);
    const phone = get("phone", 40);
    if (!name || (!email && !phone)) return [];
    const location = get("location", 120);
    const serviceIntent = get("serviceintent", 120);
    const summary = get("summary", 500);
    return [{
      sourceReference: `csv-row-${index + 2}`,
      name,
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(location ? { location } : {}),
      ...(serviceIntent ? { serviceIntent } : {}),
      summary: summary || "Imported from a user-provided CSV file; intent has not been independently verified.",
    }];
  });
}
