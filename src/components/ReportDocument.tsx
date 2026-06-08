import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { InsightBundle, PartnerRecord, UploadSummary } from "../types";

interface ReportDocumentProps {
  records: PartnerRecord[];
  insights: InsightBundle;
  summaries: UploadSummary[];
}

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#172033"
  },
  title: {
    fontSize: 22,
    marginBottom: 8,
    fontWeight: 700
  },
  subtitle: {
    fontSize: 10,
    color: "#5c667a",
    marginBottom: 20
  },
  section: {
    marginBottom: 18
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 700,
    marginBottom: 8
  },
  metricGrid: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  metric: {
    width: "31%",
    border: "1 solid #d9dee8",
    padding: 8
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 700
  },
  metricLabel: {
    color: "#5c667a",
    marginTop: 2
  },
  table: {
    border: "1 solid #d9dee8"
  },
  row: {
    display: "flex",
    flexDirection: "row",
    borderBottom: "1 solid #edf0f5",
    minHeight: 22
  },
  headerRow: {
    backgroundColor: "#eef3ff",
    fontWeight: 700
  },
  cell: {
    padding: 5,
    width: "20%"
  },
  wideCell: {
    padding: 5,
    width: "40%"
  },
  barRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5
  },
  barLabel: {
    width: 90
  },
  barTrack: {
    flexGrow: 1,
    height: 8,
    backgroundColor: "#edf0f5"
  },
  barFill: {
    height: 8,
    backgroundColor: "#2962ff"
  },
  issue: {
    marginBottom: 6,
    paddingBottom: 6,
    borderBottom: "1 solid #edf0f5"
  },
  issueTitle: {
    fontWeight: 700
  },
  issueDetail: {
    color: "#5c667a",
    marginTop: 2
  }
});

export function ReportDocument({ records, insights, summaries }: ReportDocumentProps) {
  const topIssues = insights.issues.slice(0, 14);
  const topRecords = records.slice(0, 18);

  return (
    <Document title="StaynGo Data Quality Report">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>StaynGo Partner Data Report</Text>
        <Text style={styles.subtitle}>
          Generated from {summaries.length} sheet(s) and {records.length} normalized partner rows.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Executive Summary</Text>
          <View style={styles.metricGrid}>
            <Metric label="Total records" value={insights.totalRecords} />
            <Metric label="Hotels" value={insights.hotels} />
            <Metric label="Restaurants" value={insights.restaurants} />
            <Metric label="Complete rows" value={insights.completeRecords} />
            <Metric label="Data doubts" value={insights.issues.length} />
            <Metric label="Duplicate groups" value={insights.duplicateGroups} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>City Coverage</Text>
          {insights.cityCounts.map((item) => (
            <Bar key={item.city} label={item.city} value={item.count} max={Math.max(...insights.cityCounts.map((city) => city.count), 1)} />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Important Doubts</Text>
          {topIssues.length === 0 ? (
            <Text>No major data issues found.</Text>
          ) : (
            topIssues.map((item) => (
              <View key={item.id} style={styles.issue}>
                <Text style={styles.issueTitle}>
                  [{item.severity}] {item.title}
                </Text>
                <Text style={styles.issueDetail}>{item.detail}</Text>
              </View>
            ))
          )}
        </View>
      </Page>

      <Page size="A4" style={styles.page}>
        <Text style={styles.sectionTitle}>Partner Sample</Text>
        <View style={styles.table}>
          <View style={[styles.row, styles.headerRow]}>
            <Text style={styles.wideCell}>Name</Text>
            <Text style={styles.cell}>Type</Text>
            <Text style={styles.cell}>City</Text>
            <Text style={styles.cell}>Price</Text>
          </View>
          {topRecords.map((record) => (
            <View key={record.id} style={styles.row}>
              <Text style={styles.wideCell}>{record.name || "Unnamed"}</Text>
              <Text style={styles.cell}>{record.type}</Text>
              <Text style={styles.cell}>{record.city || "Unknown"}</Text>
              <Text style={styles.cell}>{record.price ?? "Missing"}</Text>
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.max(4, (value / max) * 100)}%` }]} />
      </View>
      <Text style={{ width: 28, textAlign: "right" }}>{value}</Text>
    </View>
  );
}
