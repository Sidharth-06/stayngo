import { PDFDownloadLink } from "@react-pdf/renderer";
import { AlertTriangle, BarChart3, Bot, FileDown, FileSpreadsheet, Loader2, Search, UploadCloud } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ReportDocument } from "./components/ReportDocument";
import { parseExcelFiles } from "./lib/excel";
import { buildInsights, compactDataset } from "./lib/insights";
import type { PartnerRecord, UploadSummary } from "./types";

const colors = ["#2962ff", "#00a67e", "#f5a524", "#e5484d", "#7c3aed"];

export function App() {
  const [records, setRecords] = useState<PartnerRecord[]>([]);
  const [summaries, setSummaries] = useState<UploadSummary[]>([]);
  const [uploading, setUploading] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  const insights = useMemo(() => buildInsights(records), [records]);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    try {
      const parsed = await parseExcelFiles(Array.from(files));
      setRecords(parsed.records);
      setSummaries(parsed.summaries);
      setAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse the selected files.");
    } finally {
      setUploading(false);
    }
  }

  async function askData() {
    if (!question.trim() || records.length === 0) return;
    setAsking(true);
    setError("");
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          dataset: compactDataset(records),
          insights
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "OpenCode Zen request failed.");
      setAnswer(payload.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not ask the data.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">StaynGo internal</p>
          <h1>Partner Data Desk</h1>
        </div>
        <label className="uploadBox">
          <UploadCloud size={28} />
          <span>{uploading ? "Reading files..." : "Upload Excel files"}</span>
          <input type="file" accept=".xlsx" multiple onChange={(event) => handleFiles(event.target.files)} />
        </label>
        <div className="sourceList">
          {summaries.map((summary) => (
            <div className="sourceItem" key={`${summary.fileName}-${summary.sheetName}`}>
              <FileSpreadsheet size={16} />
              <span>{summary.fileName}</span>
              <strong>{summary.rows}</strong>
            </div>
          ))}
        </div>
      </aside>

      <section className="workspace">
        <div className="topbar">
          <div>
            <h2>Upload, inspect, question, export</h2>
            <p>{records.length ? `${records.length} normalized records ready` : "Start with the field team's Excel sheets."}</p>
          </div>
          {records.length > 0 && (
            <PDFDownloadLink
              className="primaryButton"
              document={<ReportDocument records={records} insights={insights} summaries={summaries} />}
              fileName="stayngo-partner-data-report.pdf"
            >
              {({ loading }) => (
                <>
                  {loading ? <Loader2 className="spin" size={18} /> : <FileDown size={18} />}
                  PDF report
                </>
              )}
            </PDFDownloadLink>
          )}
        </div>

        {error && <div className="error">{error}</div>}

        <div className="metrics">
          <Metric label="Records" value={insights.totalRecords} />
          <Metric label="Hotels" value={insights.hotels} />
          <Metric label="Restaurants" value={insights.restaurants} />
          <Metric label="Doubts" value={insights.issues.length} tone="warning" />
          <Metric label="Duplicates" value={insights.duplicateGroups} tone="danger" />
        </div>

        <div className="grid">
          <section className="panel chartPanel">
            <div className="panelHeader">
              <BarChart3 size={18} />
              <h3>City coverage</h3>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={insights.cityCounts}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="city" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2962ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </section>

          <section className="panel chartPanel">
            <div className="panelHeader">
              <BarChart3 size={18} />
              <h3>Partner mix</h3>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={insights.typeCounts} dataKey="count" nameKey="type" outerRadius={88} label>
                  {insights.typeCounts.map((_, index) => (
                    <Cell key={index} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>

        <section className="panel askPanel">
          <div className="panelHeader">
            <Bot size={18} />
            <h3>Ask the uploaded data</h3>
          </div>
          <div className="askRow">
            <Search size={18} />
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Example: Which hotels in Goa are missing manager contact?"
              onKeyDown={(event) => {
                if (event.key === "Enter") askData();
              }}
            />
            <button disabled={asking || records.length === 0} onClick={askData}>
              {asking ? <Loader2 className="spin" size={18} /> : "Ask"}
            </button>
          </div>
          {answer && <div className="answer">{answer}</div>}
        </section>

        <div className="grid">
          <section className="panel">
            <div className="panelHeader">
              <AlertTriangle size={18} />
              <h3>Data doubts</h3>
            </div>
            <div className="issueList">
              {insights.issues.slice(0, 12).map((issue) => (
                <div className={`issue issue${issue.severity}`} key={issue.id}>
                  <strong>{issue.title}</strong>
                  <span>{issue.detail}</span>
                </div>
              ))}
              {records.length === 0 && <p className="muted">Upload Excel files to see validation doubts.</p>}
              {records.length > 0 && insights.issues.length === 0 && <p className="muted">No obvious doubts found.</p>}
            </div>
          </section>

          <section className="panel">
            <div className="panelHeader">
              <FileSpreadsheet size={18} />
              <h3>Extracted rows</h3>
            </div>
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>City</th>
                    <th>Phone</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {records.slice(0, 12).map((record) => (
                    <tr key={record.id}>
                      <td>{record.name || "Unnamed"}</td>
                      <td>{record.type}</td>
                      <td>{record.city || "Unknown"}</td>
                      <td>{record.phone || "Missing"}</td>
                      <td>{record.price ?? "Missing"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone?: "warning" | "danger" }) {
  return (
    <div className={`metric ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
