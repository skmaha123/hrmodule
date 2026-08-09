import { useRef, useState } from "react";
import { Upload, CheckCircle2, AlertCircle, X } from "lucide-react";
import { parseCsvFile } from "../../lib/csvParse";

// A self-contained "upload your own data" panel. Parses entirely in the
// browser (nothing is sent anywhere) and hands the parsed rows/fields up to
// the caller via onData. Shows a sample-template download link so trainees
// know exactly what column headers are expected.
export function CsvUploadPanel({ label, columnsHint, sampleHref, sampleFileName, onData, onClear, active, fileName }) {
  const inputRef = useRef(null);
  const [error, setError] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setError(null);
    try {
      const { rows, fields, errors } = await parseCsvFile(file);
      if (errors.length > 0) throw new Error(errors[0].message || "Couldn't parse that CSV.");
      if (rows.length === 0) throw new Error("That file looks empty — no data rows found.");
      onData({ rows, fields, fileName: file.name });
    } catch (e) {
      setError(e.message || String(e));
    }
  }

  return (
    <Card>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}
        style={{
          border: "2px dashed var(--card-border)", borderRadius: 10, padding: "16px 14px",
          textAlign: "center", cursor: "pointer", background: active ? "#f0fdfa" : "var(--offwhite)",
        }}
      >
        <input ref={inputRef} type="file" accept=".csv" style={{ display: "none" }} onChange={(e) => handleFile(e.target.files?.[0])} />
        <Upload size={18} color="var(--navy)" style={{ marginBottom: 6 }} />
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-dark)" }}>
          {active ? fileName : `Upload ${label} CSV`}
        </div>
        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{columnsHint}</div>
      </div>

      {active && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 12, color: "var(--success)" }}>
          <CheckCircle2 size={14} />
          <span style={{ flex: 1 }}>Using your uploaded data</span>
          <button onClick={onClear} style={{ background: "none", border: "none", padding: 2, color: "var(--text-muted)" }} title="Clear and use demo data">
            <X size={14} />
          </button>
        </div>
      )}
      {error && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 6, marginTop: 8, fontSize: 12, color: "var(--danger)" }}>
          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}
      {sampleHref && (
        <a href={sampleHref} download={sampleFileName} style={{ display: "block", marginTop: 8, fontSize: 11.5, color: "var(--navy)", textDecoration: "underline" }}>
          Download sample template
        </a>
      )}
    </Card>
  );
}

function Card({ children }) {
  return <div style={{ background: "var(--card-bg)", borderRadius: 12, padding: 14 }}>{children}</div>;
}
