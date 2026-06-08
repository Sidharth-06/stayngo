export type RawRow = Record<string, unknown>;

export type PartnerType = "Hotel" | "Restaurant" | "Unknown";

export interface PartnerRecord {
  id: string;
  sourceFile: string;
  sourceSheet: string;
  rowNumber: number;
  type: PartnerType;
  name: string;
  city: string;
  area: string;
  address: string;
  contactName: string;
  phone: string;
  email: string;
  price: number | null;
  commission: number | null;
  gst: string;
  status: string;
  notes: string;
  raw: RawRow;
}

export interface UploadSummary {
  fileName: string;
  sheetName: string;
  rows: number;
}

export interface DataIssue {
  id: string;
  severity: "High" | "Medium" | "Low";
  title: string;
  detail: string;
  recordIds: string[];
}

export interface InsightBundle {
  totalRecords: number;
  hotels: number;
  restaurants: number;
  unknownType: number;
  completeRecords: number;
  missingPhone: number;
  missingEmail: number;
  missingPrice: number;
  duplicateGroups: number;
  cityCounts: Array<{ city: string; count: number }>;
  statusCounts: Array<{ status: string; count: number }>;
  typeCounts: Array<{ type: string; count: number }>;
  priceBands: Array<{ band: string; count: number }>;
  issues: DataIssue[];
}
