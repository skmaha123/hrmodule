import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ScatterChart, Scatter, ReferenceLine } from "recharts";
import { Card, Badge, Slider } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { generateRatings, bucketRatings, calibrationGap, generateNineBox, nineBoxFromRecords } from "../../lib/performance";
import { requireColumns, numericColumn, toCsvDownload } from "../../lib/csvParse";

const BOX_COLORS = {
  "high-high": "#14b8a6", "mid-high": "#5eead4", "low-high": "#93c5fd",
  "high-mid": "#1d4e78", "mid-mid": "#64748b", "low-mid": "#94a3b8",
  "high-low": "#d97706", "mid-low": "#f59e0b", "low-low": "#dc2626",
};

const REQUIRED_COLS = ["rating"];
const SAMPLE_ROWS = [
  { rating: 4.2, potential: 4.5 }, { rating: 3.1, potential: 3.0 }, { rating: 2.6, potential: 3.8 },
];
const SAMPLE_HREF = toCsvDownload(SAMPLE_ROWS, ["rating", "potential"]);

export function PerformanceModule() {
  const [workforceSize, setWorkforceSize] = useState(300);
  const [meanRating, setMeanRating] = useState(3.3);
  const [stdDev, setStdDev] = useState(0.7);
  const [targetTop, setTargetTop] = useState(20);
  const [targetBottom, setTargetBottom] = useState(10);

  const [uploaded, setUploaded] = useState(null); // { fileName, ratings, potentials }
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      const colMap = requireColumns(fields, REQUIRED_COLS);
      const ratings = numericColumn(rows, colMap, "rating").map((r) => Math.min(5, Math.max(1, r)));
      if (ratings.length === 0) throw new Error("No valid numeric values found in the 'rating' column.");
      let potentials = [];
      if (fields.some((f) => f.toLowerCase().replace(/[\s_-]/g, "") === "potential")) {
        const potMap = requireColumns(fields, ["potential"]);
        potentials = numericColumn(rows, potMap, "potential").map((r) => Math.min(5, Math.max(1, r)));
      }
      setUploadError(null);
      setUploaded({ fileName, ratings, potentials });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const simulatedRatings = useMemo(() => generateRatings({ workforceSize, meanRating, stdDev, seed: 42 }), [workforceSize, meanRating, stdDev]);
  const ratings = uploaded ? uploaded.ratings : simulatedRatings;
  const buckets = useMemo(() => bucketRatings(ratings), [ratings]);
  const targetPct = { top: targetTop / 100, bottom: targetBottom / 100, middle: 1 - targetTop / 100 - targetBottom / 100 };
  const gap = useMemo(() => calibrationGap(buckets, targetPct), [buckets, targetPct.top, targetPct.bottom, targetPct.middle]);

  const simulatedNineBox = useMemo(() => generateNineBox({ workforceSize: Math.min(workforceSize, 300), seed: 7 }), [workforceSize]);
  const nineBox = uploaded ? nineBoxFromRecords(uploaded.ratings, uploaded.potentials) : simulatedNineBox;

  const chartData = buckets.map((b) => ({ name: b.label.split(" - ")[1], count: b.count }));

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 02 &middot; Talent Management</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Performance Calibration & 9-Box Grid</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        Simulate a rating cycle for a synthetic workforce, or upload real ratings from your own
        team, and compare against a target distribution.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="ratings"
          columnsHint="Columns: rating (required), potential (optional) — one row per employee"
          sampleHref={SAMPLE_HREF}
          sampleFileName="performance_ratings_template.csv"
          onData={handleUpload}
          onClear={() => { setUploaded(null); setUploadError(null); }}
          active={Boolean(uploaded)}
          fileName={uploaded?.fileName}
        />
        {uploadError && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 6 }}>{uploadError}</div>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 24 }}>
        <div>
          <Card style={{ padding: 22, marginBottom: 18, opacity: uploaded ? 0.45 : 1, pointerEvents: uploaded ? "none" : "auto" }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>
              RATING CYCLE {uploaded && "(using uploaded data)"}
            </div>
            <Slider label="Workforce size" value={workforceSize} onChange={setWorkforceSize} min={50} max={1000} step={10} />
            <Slider label="Mean rating (1-5)" value={meanRating} onChange={setMeanRating} min={1} max={5} step={0.1} />
            <Slider label="Spread (std. dev.)" value={stdDev} onChange={setStdDev} min={0.2} max={1.5} step={0.05} />
          </Card>
          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>TARGET DISTRIBUTION</div>
            <Slider label="Target top-rated %" value={targetTop} onChange={setTargetTop} min={5} max={40} format={(v) => `${v}%`} />
            <Slider label="Target low-rated %" value={targetBottom} onChange={setTargetBottom} min={0} max={30} format={(v) => `${v}%`} />
          </Card>
        </div>

        <div>
          <Card style={{ padding: 26, marginBottom: 18 }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>Rating distribution vs. target</h3>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>
              Top: {(gap.top.actual * 100).toFixed(0)}% (target {targetTop}%, gap {gap.top.gap >= 0 ? "+" : ""}{(gap.top.gap * 100).toFixed(0)}pt) &middot;
              {" "}Bottom: {(gap.bottom.actual * 100).toFixed(0)}% (target {targetBottom}%, gap {gap.bottom.gap >= 0 ? "+" : ""}{(gap.bottom.gap * 100).toFixed(0)}pt)
            </p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--card-border)" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11.5, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="var(--navy)" />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>9-box: performance vs. potential</h3>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>
              {uploaded
                ? (uploaded.potentials.length > 0 ? "Using your uploaded rating and potential columns." : "No 'potential' column found — plotting rating against itself as a placeholder.")
                : "Each point is one synthetic employee (capped at 300 shown for readability)."}
            </p>
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                <CartesianGrid stroke="#eee" />
                <XAxis type="number" dataKey="performance" name="Performance" domain={[1, 5]} tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--card-border)" }} tickLine={false} label={{ value: "Performance", position: "insideBottom", offset: -5, fontSize: 12, fill: "var(--text-muted)" }} />
                <YAxis type="number" dataKey="potential" name="Potential" domain={[1, 5]} tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} label={{ value: "Potential", angle: -90, position: "insideLeft", fontSize: 12, fill: "var(--text-muted)" }} />
                <ReferenceLine x={2.33} stroke="#dbe4ea" />
                <ReferenceLine x={3.67} stroke="#dbe4ea" />
                <ReferenceLine y={2.33} stroke="#dbe4ea" />
                <ReferenceLine y={3.67} stroke="#dbe4ea" />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                <Scatter data={nineBox} fill="var(--navy)">
                  {nineBox.map((p) => <Cell key={p.id} fill={BOX_COLORS[p.box]} fillOpacity={0.75} />)}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            <MethodNote>
              With no upload, ratings are drawn from a normal distribution around your chosen
              mean and spread (a standard way to simulate a rating cycle), then clamped to the
              1-5 scale. With an upload, your real rating (and optional potential) columns are
              used directly instead. The 9-box splits performance and potential into
              low/mid/high thirds — the top-right (teal) cluster is your highest
              performance + highest potential group. Uploaded files are parsed entirely in
              your browser and never leave it.
            </MethodNote>
          </Card>
        </div>
      </div>
    </div>
  );
}
