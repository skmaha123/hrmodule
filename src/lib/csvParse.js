import Papa from "papaparse";

// Parses a CSV File object entirely in the browser (nothing is ever sent
// anywhere). Returns { rows, fields, errors } where rows are objects keyed
// by header, numeric-looking values are coerced to numbers.
export function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        resolve({
          rows: results.data,
          fields: results.meta.fields || [],
          errors: results.errors || [],
        });
      },
      error: (err) => reject(err),
    });
  });
}

// Validates that a parsed CSV has all required columns (case-insensitive,
// tolerant of spaces/underscores) and returns a normalized column map, or
// throws a friendly error naming exactly what's missing.
export function requireColumns(fields, required) {
  const normalize = (s) => String(s).toLowerCase().replace(/[\s_-]/g, "");
  const normalizedFields = fields.map(normalize);
  const missing = [];
  const map = {};
  required.forEach((req) => {
    const idx = normalizedFields.indexOf(normalize(req));
    if (idx === -1) missing.push(req);
    else map[req] = fields[idx];
  });
  if (missing.length > 0) {
    throw new Error(`Missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Found columns: ${fields.join(", ") || "(none)"}.`);
  }
  return map;
}

// Pulls a numeric column out of parsed rows using a normalized column map,
// skipping rows where the value isn't a usable number.
export function numericColumn(rows, colMap, key) {
  const field = colMap[key];
  return rows
    .map((r) => r[field])
    .filter((v) => typeof v === "number" && !Number.isNaN(v));
}

export function toCsvDownload(rows, headers) {
  const csv = Papa.unparse({ fields: headers, data: rows });
  return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
}
