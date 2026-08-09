import { useState, useMemo } from "react";
import { AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, Badge, Slider } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { simulateHeadcount, monthsToTarget, computeSpanOfControl, mergeActualWithProjection } from "../../lib/workforce";
import { requireColumns, numericColumn, toCsvDownload } from "../../lib/csvParse";

function inr(n) { return `\u20B9${Math.round(n).toLocaleString("en-IN")}`; }
function crores(n) { return `\u20B9${(n / 10000000).toFixed(2)}Cr`; }

const REQUIRED_COLS = ["month", "headcount"];
const SAMPLE_HREF = toCsvDownload([
  { month: 0, headcount: 400 }, { month: 3, headcount: 410 }, { month: 6, headcount: 405 }, { month: 12, headcount: 420 },
], REQUIRED_COLS);

export function WorkforceModule() {
  const [startingHeadcount, setStartingHeadcount] = useState(400);
  const [monthlyAttritionRatePct, setMonthlyAttritionRatePct] = useState(1.0);
  const [monthlyHires, setMonthlyHires] = useState(6);
  const [months, setMonths] = useState(24);
  const [avgFullyLoadedCost, setAvgFullyLoadedCost] = useState(1100000);
  const [targetHeadcount, setTargetHeadcount] = useState(500);

  const [totalManagers, setTotalManagers] = useState(45);
  const [totalICs, setTotalICs] = useState(355);

  const [uploaded, setUploaded] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      const colMap = requireColumns(fields, REQUIRED_COLS);
      const records = rows.map((r) => ({
        month: Number(r[colMap.month]),
        headcount: Number(r[colMap.headcount]),
      })).filter((r) => !Number.isNaN(r.month) && !Number.isNaN(r.headcount));
      if (records.length === 0) throw new Error("No valid numeric rows found in month/headcount columns.");
      setUploadError(null);
      setUploaded({ fileName, records, count: records.length });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const series = useMemo(() => simulateHeadcount({ startingHeadcount, monthlyAttritionRatePct, monthlyHires, months, avgFullyLoadedCost }),
    [startingHeadcount, monthlyAttritionRatePct, monthlyHires, months, avgFullyLoadedCost]);
  const targetMonth = useMemo(() => monthsToTarget(series, targetHeadcount), [series, targetHeadcount]);
  const span = useMemo(() => computeSpanOfControl({ totalManagers, totalIndividualContributors: totalICs }), [totalManagers, totalICs]);

  const chartSeries = uploaded ? mergeActualWithProjection(uploaded.records, series) : series;
  const finalCost = series[series.length - 1].cost;

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 06 &middot; Strategic Planning</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Workforce Planning</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        Project headcount and cost forward, or upload real historical headcount to see it
        plotted against your projection.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="historical headcount"
          columnsHint="Columns: month (0, 1, 2...), headcount"
          sampleHref={SAMPLE_HREF}
          sampleFileName="workforce_history_template.csv"
          onData={handleUpload}
          onClear={() => { setUploaded(null); setUploadError(null); }}
          active={Boolean(uploaded)}
          fileName={uploaded?.fileName}
        />
        {uploadError && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 6 }}>{uploadError}</div>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 24 }}>
        <div>
          <Card style={{ padding: 22, marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>HEADCOUNT TRAJECTORY</div>
            <Slider label="Starting headcount" value={startingHeadcount} onChange={setStartingHeadcount} min={20} max={3000} step={10} />
            <Slider label="Monthly attrition %" value={monthlyAttritionRatePct} onChange={setMonthlyAttritionRatePct} min={0.1} max={4} step={0.1} format={(v) => `${v}%`} />
            <Slider label="Monthly hires" value={monthlyHires} onChange={setMonthlyHires} min={0} max={60} />
            <Slider label="Horizon (months)" value={months} onChange={setMonths} min={6} max={48} />
            <Slider label="Avg. fully loaded cost (&#8377;/yr)" value={avgFullyLoadedCost} onChange={setAvgFullyLoadedCost} min={400000} max={3000000} step={50000} format={inr} />
            <Slider label="Target headcount" value={targetHeadcount} onChange={setTargetHeadcount} min={20} max={3000} step={10} />
          </Card>
          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>SPAN OF CONTROL</div>
            <Slider label="Total managers" value={totalManagers} onChange={setTotalManagers} min={1} max={300} />
            <Slider label="Individual contributors" value={totalICs} onChange={setTotalICs} min={1} max={3000} step={5} />
          </Card>
        </div>

        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 18 }}>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>PROJECTED AT MONTH {months}</div>
              <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{series[series.length - 1].headcount}</div>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>ANNUAL COST AT END</div>
              <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{crores(finalCost)}</div>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>REACH TARGET IN</div>
              <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                {targetMonth === null ? "not reached" : `${targetMonth} mo`}
              </div>
            </Card>
          </div>

          <Card style={{ padding: 26, marginBottom: 18 }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>Headcount projection {uploaded && "vs. actuals"}</h3>
            {uploaded && <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>Teal line: your uploaded actuals ({uploaded.count} points). Shaded area: projection from the sliders.</p>}
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartSeries}>
                <defs>
                  <linearGradient id="hcFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--navy)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--navy)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--card-border)" }} tickLine={false} label={{ value: "Month", position: "insideBottom", offset: -5, fontSize: 11, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                <Tooltip />
                {uploaded && <Legend />}
                <Area type="monotone" dataKey="headcount" name="Projected" stroke="var(--navy)" strokeWidth={2.5} fill="url(#hcFill)" />
                {uploaded && <Line type="monotone" dataKey="actual" name="Actual" stroke="var(--teal)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />}
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 10 }}>Span of control</h3>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 8 }}>
              <div style={{ fontSize: 30, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{span.avgSpan.toFixed(1)}</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>reports per manager, on average</div>
            </div>
            <div style={{
              display: "inline-block", padding: "5px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700,
              background: span.assessment === "balanced" ? "#ecfdf5" : "#fffbeb",
              color: span.assessment === "balanced" ? "#166534" : "#92400e",
            }}>
              {span.assessment}
            </div>
            <MethodNote>
              Headcount each month = previous month's headcount &minus; (headcount &times;
              monthly attrition rate) + monthly hires, run forward month by month &mdash; a
              standard workforce-planning simulation. With an upload, your real historical
              headcount is overlaid on the same chart so you can see how the projection
              compares to what actually happened. Span of control = individual
              contributors &divide; managers. Uploaded files are parsed entirely in your
              browser and never leave it.
            </MethodNote>
          </Card>
        </div>
      </div>
    </div>
  );
}
