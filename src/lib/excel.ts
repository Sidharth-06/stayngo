import readXlsxFile, { readSheetNames } from "read-excel-file";
import type { PartnerRecord, PartnerType, RawRow, UploadSummary } from "../types";

const columnAliases = {
  type: ["type", "category", "business type", "property type", "listing type"],
  name: ["name", "hotel name", "restaurant name", "property name", "partner name", "business name"],
  city: ["city", "town", "district"],
  area: ["area", "locality", "location", "neighbourhood", "neighborhood"],
  address: ["address", "full address", "property address"],
  contactName: ["contact", "contact person", "manager", "owner", "owner name", "poc", "person"],
  phone: ["phone", "mobile", "contact number", "phone number", "mobile number", "whatsapp"],
  email: ["email", "email id", "mail", "contact email"],
  price: ["price", "room price", "avg price", "average price", "tariff", "rate", "cost", "avg cost"],
  commission: ["commission", "commission %", "margin", "take rate"],
  gst: ["gst", "gstin", "tax id"],
  status: ["status", "verification", "onboarding status", "stage"],
  notes: ["notes", "remarks", "comments", "doubt", "doubts", "issues"]
} as const;

type CanonicalKey = keyof typeof columnAliases;

export async function parseExcelFiles(files: File[]): Promise<{
  records: PartnerRecord[];
  summaries: UploadSummary[];
}> {
  const allRecords: PartnerRecord[] = [];
  const summaries: UploadSummary[] = [];

  for (const file of files) {
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      throw new Error(`${file.name} is not supported yet. Please upload .xlsx files for this MVP.`);
    }

    const sheetNames = await readSheetNames(file);

    for (const sheetName of sheetNames) {
      const sheetRows = await readXlsxFile(file, { sheet: sheetName });
      const rows = worksheetToObjects(sheetRows);
      summaries.push({ fileName: file.name, sheetName, rows: rows.length });

      rows.forEach((row, index) => {
        if (isBlankRow(row)) return;
        allRecords.push(normalizeRow(row, file.name, sheetName, index + 2));
      });
    }
  }

  return { records: allRecords, summaries };
}

function worksheetToObjects(sheetRows: unknown[][]): RawRow[] {
  const [headerRow, ...dataRows] = sheetRows;
  const headers = (headerRow ?? []).map((value, index) => valueAsString(value) || `Column ${index + 1}`);

  return dataRows.map((row) =>
    headers.reduce<RawRow>((acc, header, index) => {
      acc[header] = row[index] ?? "";
      return acc;
    }, {})
  );
}

function normalizeRow(row: RawRow, sourceFile: string, sourceSheet: string, rowNumber: number): PartnerRecord {
  const mapped = mapRow(row);
  const name = valueAsString(mapped.name);
  const type = detectType(valueAsString(mapped.type), row, name);

  return {
    id: `${sourceFile}:${sourceSheet}:${rowNumber}:${name || "unnamed"}`,
    sourceFile,
    sourceSheet,
    rowNumber,
    type,
    name,
    city: valueAsString(mapped.city),
    area: valueAsString(mapped.area),
    address: valueAsString(mapped.address),
    contactName: valueAsString(mapped.contactName),
    phone: normalizePhone(valueAsString(mapped.phone)),
    email: valueAsString(mapped.email).toLowerCase(),
    price: valueAsNumber(mapped.price),
    commission: valueAsNumber(mapped.commission),
    gst: valueAsString(mapped.gst).toUpperCase(),
    status: valueAsString(mapped.status) || "Unmarked",
    notes: valueAsString(mapped.notes),
    raw: row
  };
}

function mapRow(row: RawRow): Partial<Record<CanonicalKey, unknown>> {
  const normalizedColumns = new Map<string, string>();
  Object.keys(row).forEach((key) => normalizedColumns.set(normalizeKey(key), key));

  return Object.entries(columnAliases).reduce<Partial<Record<CanonicalKey, unknown>>>((acc, [canonical, aliases]) => {
    const sourceColumn = aliases.map(normalizeKey).map((alias) => normalizedColumns.get(alias)).find(Boolean);
    if (sourceColumn) acc[canonical as CanonicalKey] = row[sourceColumn];
    return acc;
  }, {});
}

function detectType(explicitType: string, row: RawRow, name: string): PartnerType {
  const haystack = `${explicitType} ${name} ${Object.values(row).join(" ")}`.toLowerCase();
  if (/\bhotel|resort|stay|room|suite|villa|homestay\b/.test(haystack)) return "Hotel";
  if (/\brestaurant|cafe|diner|kitchen|bar|eatery|food\b/.test(haystack)) return "Restaurant";
  return "Unknown";
}

function isBlankRow(row: RawRow): boolean {
  return Object.values(row).every((value) => valueAsString(value) === "");
}

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function valueAsString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function valueAsNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const cleaned = String(value).replace(/[%,$,\s]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) return digits.slice(-10);
  return digits;
}
