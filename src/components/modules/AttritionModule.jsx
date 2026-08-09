import { useState, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { Card, Badge, Slider, ProgressBar } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { computeRiskScore, forecastAttrition, computeRiskScoresBatch } from "../../lib/attrition";
import { requireColumns, numericColumn, toCsvDownload } from "../../lib/csvParse";

const RISK_COLOR = { low: "#16a34a", medium: "#d97706", high: "#dc2626" };
const REQUIRED_COLS = ["engagementScore", "managerRating", "compRatio", "monthsSincePromotion", "tenureMonths"];
const SAMPLE_HREF = toCsvDownload([
  { engagementScore: 4.2, managerRating: 4.0, compRatio: 1.05, monthsSincePromotion: 10, tenureMonths: 30 },
  { engagementScore: 2.1, managerRating: 2.5, compRatio: 0.82, monthsSincePromotion: 48, tenureMonths: 60 },
], REQUIRED_COLS);

export function AttritionModule() {
  const [engagementScore, setEngagementScore] = useState(3.5);
  const [managerRating, setManagerRating] = useState(3.5);
  const [compRatio, setCompRatio] = useState(0.95);
  const [monthsSincePromotion, setMonthsSincePromotion] = useState(18);
  const [tenureMonths, setTenureMonths] = useState(24);

  const [headcount, setHeadcount] = useState(500);
  const [baselineRate, setBaselineRate] = useState(1.2);
  const [months, setMonths] = useState(24);

  const [uploaded, setUploaded] = useState(null); // { fileName, scored, distribution }
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      const colMap = requireColumns(fields, REQUIRED_COLS);
      const records = rows.map((r) => ({
        engagementScore: Number(r[colMap.engagementScore]),
        managerRating: Number(r[colMap.managerRating]),
        compRatio: Number(r[colMap.compRatio]),
        monthsSincePromotion: Number(r[colMap.monthsSincePromotion]),
        tenureMonths: Number(r[colMap.tenureMonths]),
      })).filter((r) => Object.values(r).every((v) => !Number.isNaN(v)));
      if (records.length === 0) throw new Error("No valid numeric rows found across the required columns.");
      const { scored, distribution } = computeRiskScoresBatch(records);
      setUploadError(null);
      setUploaded({ fileName, scored, distribution, count: records.length });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const risk = useMemo(() => computeRiskScore({ engagementScore, managerRating, compRatio, monthsSincePromotion, tenureMonths }),
    [engagementScore, managerRating, compRatio, monthsSincePromotion, tenureMonths]);

  const riskDistribution = uploaded ? uploaded.distribution : { low: 0.55, medium: 0.30, high: 0.15 };
  const forecast = useMemo(() => forecastAttrition({ headcount, baselineMonthlyRatePct: baselineRate, riskDistribution, months }),
    [headcount, baselineRate, riskDistribution.low, riskDistribution.medium, riskDistribution.high, months]);

  const driverData = risk.drivers.map((d) => ({ name: d.name, value: Math.round(d.contribution * 1000) / 10 }));
  const finalHC = forecast[forecast.length - 1].headcount;
  const totalLoss = headcount - finalHC;

  const uploadedDistData = uploaded ? [
    { name: "Low", value: uploaded.distribution.low, color: RISK_COLOR.low },
    { name: "Medium", value: uploaded.distribution.medium, color: RISK_COLOR.medium },
    { name: "High", value: uploaded.distribution.high, color: RISK_COLOR.high },
  ] : [];

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 03 &middot; Retention</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Engagement & Attrition Risk</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        A transparent, weighted risk score — not a black-box model — for one profile at a time,
        or upload a real team roster to score everyone at once.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="team roster"
          columnsHint="Columns: engagementScore, managerRating, compRatio, monthsSincePromotion, tenureMonths"
          sampleHref={SAMPLE_HREF}
          sampleFileName="attrition_roster_template.csv"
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
              SAMPLE EMPLOYEE PROFILE {uploaded && "(paused \u2014 using upload)"}
            </div>
            <Slider label="Engagement score" value={engagementScore} onChange={setEngagementScore} min={1} max={5} step={0.1} />
            <Slider label="Manager relationship" value={managerRating} onChange={setManagerRating} min={1} max={5} step={0.1} />
            <Slider label="Comp ratio (vs. market)" value={compRatio} onChange={setCompRatio} min={0.6} max={1.3} step={0.01} format={(v) => v.toFixed(2)} />
            <Slider label="Months since promotion" value={monthsSincePromotion} onChange={setMonthsSincePromotion} min={0} max={72} />
            <Slider label="Tenure (months)" value={tenureMonths} onChange={setTenureMonths} min={0} max={120} />
          </Card>
          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>WORKFORCE FORECAST</div>
            <Slider label="Starting headcount" value={headcount} onChange={setHeadcount} min={50} max={2000} step={10} />
            <Slider label="Baseline monthly attrition %" value={baselineRate} onChange={setBaselineRate} min={0.2} max={3} step={0.1} format={(v) => `${v}%`} />
            <Slider label="Forecast horizon (months)" value={months} onChange={setMonths} min={6} max={36} />
            {uploaded && (
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 8 }}>
                Risk mix now uses your uploaded roster ({uploaded.count} employees): {(uploaded.distribution.low * 100).toFixed(0)}% low / {(uploaded.distribution.medium * 100).toFixed(0)}% medium / {(uploaded.distribution.high * 100).toFixed(0)}% high.
              </div>
            )}
          </Card>
        </div>

        <div>
          {!uploaded && (
            <Card style={{ padding: 26, marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 18 }}>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>RISK SCORE</div>
                  <div style={{ fontSize: 32, fontWeight: 700, fontFamily: "var(--font-mono)", color: RISK_COLOR[risk.category] }}>
                    {(risk.score * 100).toFixed(0)}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <ProgressBar value={risk.score} tone={risk.category === "high" ? "danger" : risk.category === "medium" ? "warning" : "success"} height={12} />
                  <div style={{ fontSize: 13, fontWeight: 700, marginTop: 8, textTransform: "capitalize", color: RISK_COLOR[risk.category] }}>
                    {risk.category} risk
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Top risk drivers for this profile</div>
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={driverData} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12, fill: "var(--text-dark)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => `${v} pts`} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {driverData.map((d, i) => <Cell key={d.name} fill={["#dc2626", "#d97706", "#1d4e78", "#64748b"][i]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          {uploaded && (
            <Card style={{ padding: 26, marginBottom: 18 }}>
              <h3 style={{ fontSize: 16, marginBottom: 14 }}>Risk distribution across {uploaded.count} employees</h3>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={uploadedDistData} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={70} tick={{ fontSize: 12.5, fill: "var(--text-dark)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {uploadedDistData.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>Projected headcount over {months} months</h3>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>
              Starting at {headcount}, projected to {finalHC} &mdash; a loss of {totalLoss} ({((totalLoss / headcount) * 100).toFixed(1)}%), assuming no hiring.
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={forecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--card-border)" }} tickLine={false} label={{ value: "Month", position: "insideBottom", offset: -5, fontSize: 11, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="headcount" stroke="var(--navy)" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
            <MethodNote>
              The risk score combines five signals with fixed, documented weights (engagement
              30%, manager relationship 20%, pay vs. market 20%, promotion stall 20%, minus a
              tenure protection factor) — a transparent heuristic, not a trained model. With no
              upload, the workforce forecast assumes a 55/30/15% low/medium/high risk split;
              with an upload, it uses your roster's actual computed split instead. Each band
              gets a different attrition multiplier against your baseline rate. Uploaded files
              are parsed entirely in your browser and never leave it — only aggregate scores
              and counts are ever displayed, never individual rows.
            </MethodNote>
          </Card>
        </div>
      </div>
    </div>
  );
}
