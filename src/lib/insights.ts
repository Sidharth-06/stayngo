import type { DataIssue, InsightBundle, PartnerRecord } from "../types";

export function buildInsights(records: PartnerRecord[]): InsightBundle {
  const issues: DataIssue[] = [];
  const duplicateGroups = findDuplicateGroups(records);

  records.forEach((record) => {
    if (!record.name) {
      issues.push(issue("High", "Missing partner name", rowDetail(record), [record.id]));
    }
    if (!isValidPhone(record.phone)) {
      issues.push(issue("High", "Invalid or missing phone", rowDetail(record), [record.id]));
    }
    if (record.email && !isValidEmail(record.email)) {
      issues.push(issue("Medium", "Email format looks invalid", rowDetail(record), [record.id]));
    }
    if (record.price === null) {
      issues.push(issue("Medium", "Missing price or tariff", rowDetail(record), [record.id]));
    }
    if (!record.gst) {
      issues.push(issue("Low", "GSTIN not captured", rowDetail(record), [record.id]));
    }
    if (record.type === "Unknown") {
      issues.push(issue("Low", "Partner type is unclear", rowDetail(record), [record.id]));
    }
  });

  duplicateGroups.forEach((group, index) => {
    issues.push(
      issue(
        "High",
        "Possible duplicate partner",
        group.map((record) => `${displayName(record)} in ${record.sourceFile}`).join(" | "),
        group.map((record) => record.id),
        `duplicate-${index}`
      )
    );
  });

  return {
    totalRecords: records.length,
    hotels: records.filter((record) => record.type === "Hotel").length,
    restaurants: records.filter((record) => record.type === "Restaurant").length,
    unknownType: records.filter((record) => record.type === "Unknown").length,
    completeRecords: records.filter(isComplete).length,
    missingPhone: records.filter((record) => !isValidPhone(record.phone)).length,
    missingEmail: records.filter((record) => !record.email).length,
    missingPrice: records.filter((record) => record.price === null).length,
    duplicateGroups: duplicateGroups.length,
    cityCounts: topCounts(records.map((record) => record.city || "Unknown"), "city"),
    statusCounts: topCounts(records.map((record) => record.status || "Unmarked"), "status"),
    typeCounts: topCounts(records.map((record) => record.type), "type"),
    priceBands: priceBands(records),
    issues
  };
}

export function compactDataset(records: PartnerRecord[], maxRecords = 120): string {
  const sample = records.slice(0, maxRecords).map((record) => ({
    type: record.type,
    name: record.name,
    city: record.city,
    area: record.area,
    phone: record.phone,
    email: record.email,
    price: record.price,
    commission: record.commission,
    gst: record.gst,
    status: record.status,
    notes: record.notes
  }));

  return JSON.stringify(sample, null, 2);
}

function isComplete(record: PartnerRecord): boolean {
  return Boolean(record.name && record.city && isValidPhone(record.phone) && record.price !== null && record.type !== "Unknown");
}

function findDuplicateGroups(records: PartnerRecord[]): PartnerRecord[][] {
  const groups = records.reduce<Map<string, PartnerRecord[]>>((acc, record) => {
    const key = [record.name, record.city, record.area]
      .join("|")
      .toLowerCase()
      .replace(/[^a-z0-9|]+/g, "");
    if (!record.name || key.length < 4) return acc;
    acc.set(key, [...(acc.get(key) ?? []), record]);
    return acc;
  }, new Map());

  return Array.from(groups.values()).filter((group) => group.length > 1);
}

function topCounts<T extends string>(values: T[], key: "city" | "status" | "type"): Array<Record<typeof key, string> & { count: number }> {
  const counts = values.reduce<Map<string, number>>((acc, value) => {
    acc.set(value, (acc.get(value) ?? 0) + 1);
    return acc;
  }, new Map());

  return Array.from(counts.entries())
    .map(([label, count]) => ({ [key]: label, count }) as Record<typeof key, string> & { count: number })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function priceBands(records: PartnerRecord[]): Array<{ band: string; count: number }> {
  const bands = [
    { band: "Missing", count: 0, match: (price: number | null) => price === null },
    { band: "< 1k", count: 0, match: (price: number | null) => price !== null && price < 1000 },
    { band: "1k-3k", count: 0, match: (price: number | null) => price !== null && price >= 1000 && price < 3000 },
    { band: "3k-7k", count: 0, match: (price: number | null) => price !== null && price >= 3000 && price < 7000 },
    { band: "7k+", count: 0, match: (price: number | null) => price !== null && price >= 7000 }
  ];

  records.forEach((record) => {
    const band = bands.find((candidate) => candidate.match(record.price));
    if (band) band.count += 1;
  });

  return bands.map(({ band, count }) => ({ band, count }));
}

function issue(
  severity: DataIssue["severity"],
  title: string,
  detail: string,
  recordIds: string[],
  id: string = crypto.randomUUID()
): DataIssue {
  return { id, severity, title, detail, recordIds };
}

function rowDetail(record: PartnerRecord): string {
  return `${displayName(record)} | ${record.sourceFile}, ${record.sourceSheet}, row ${record.rowNumber}`;
}

function displayName(record: PartnerRecord): string {
  return record.name || "Unnamed partner";
}

function isValidPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
