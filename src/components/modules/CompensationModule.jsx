import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, Badge, Slider } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { computeCompaRatio, computeTotalRewards, simulateMeritBudget, computeCompaRatiosBatch } from "../../lib/compensation";
import { requireColumns, numericColumn, toCsvDownload } from "../../lib/csvParse";

const POSITION_COLOR = { "below range": "#dc2626", "in range": "#16a34a", "above range": "#d97706" };
const REWARD_COLORS = ["#143a5c", "#14b8a6", "#5eead4"];
const REQUIRED_COLS = ["salary", "bandMin", "bandMid", "bandMax"];
const SAMPLE_HREF = toCsvDownload([
  { salary: 850000, bandMin: 800000, bandMid: 1000000, bandMax: 1200000 },
  { salary: 1050000, bandMin: 800000, bandMid: 1000000, bandMax: 1200000 },
], REQUIRED_COLS);

function inr(n) { return `\u20B9${Math.round(n).toLocaleString("en-IN")}`; }

export function CompensationModule() {
  const [salary, setSalary] = useState(950000);
  const [bandMin, setBandMin] = useState(800000);
  const [bandMid, setBandMid] = useState(1000000);
  const [bandMax, setBandMax] = useState(1200000);
  const [bonusTargetPct, setBonusTargetPct] = useState(12);
  const [benefitsValue, setBenefitsValue] = useState(150000);

  const [headcount, setHeadcount] = useState(200);
  const [avgSalary, setAvgSalary] = useState(900000);
  const [meritPoolPct, setMeritPoolPct] = useState(6);
  const [belowRangeCount, setBelowRangeCount] = useState(15);
  const [avgGapToMinPct, setAvgGapToMinPct] = useState(8);

  const [uploaded, setUploaded] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      const colMap = requireColumns(fields, REQUIRED_COLS);
      const records = rows.map((r) => ({
        salary: Number(r[colMap.salary]),
        bandMin: Number(r[colMap.bandMin]),
        bandMid: Number(r[colMap.bandMid]),
        bandMax: Number(r[colMap.bandMax]),
      })).filter((r) => Object.values(r).every((v) => !Number.isNaN(v)));
      if (records.length === 0) throw new Error("No valid numeric rows found across the required columns.");
      const result = computeCompaRatiosBatch(records);
      setUploadError(null);
      setUploaded({ fileName, ...result });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const compa = useMemo(() => computeCompaRatio({ salary, bandMin, bandMid, bandMax }), [salary, bandMin, bandMid, bandMax]);
  const rewards = useMemo(() => computeTotalRewards({ salary, bonusTargetPct, benefitsValue }), [salary, bonusTargetPct, benefitsValue]);
  const budget = useMemo(() => simulateMeritBudget({ headcount, avgSalary, meritPoolPct, belowRangeCount, avgGapToMinPct }),
    [headcount, avgSalary, meritPoolPct, belowRangeCount, avgGapToMinPct]);

  const rewardChart = rewards.breakdown.map((b) => ({ name: b.name, value: Math.round(b.value) }));
  const uploadedDistChart = uploaded ? [
    { name: "Below range", value: uploaded.distribution.belowRange, color: POSITION_COLOR["below range"] },
    { name: "In range", value: uploaded.distribution.inRange, color: POSITION_COLOR["in range"] },
    { name: "Above range", value: uploaded.distribution.aboveRange, color: POSITION_COLOR["above range"] },
  ] : [];

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 04 &middot; Total Rewards</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Compensation & Benefits</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        Standard comp-analyst tools: compa-ratio positioning, a total rewards breakdown, a merit
        budget simulator — or upload real salary-band data to see the whole team's positioning.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="salary bands"
          columnsHint="Columns: salary, bandMin, bandMid, bandMax \u2014 one row per employee"
          sampleHref={SAMPLE_HREF}
          sampleFileName="compensation_bands_template.csv"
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
              SALARY BAND (&#8377;) {uploaded && "(paused)"}
            </div>
            <Slider label="Employee salary" value={salary} onChange={setSalary} min={500000} max={2000000} step={10000} format={inr} />
            <Slider label="Band minimum" value={bandMin} onChange={setBandMin} min={400000} max={1800000} step={10000} format={inr} />
            <Slider label="Band midpoint" value={bandMid} onChange={setBandMid} min={500000} max={2000000} step={10000} format={inr} />
            <Slider label="Band maximum" value={bandMax} onChange={setBandMax} min={600000} max={2500000} step={10000} format={inr} />
          </Card>
          <Card style={{ padding: 22, marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>REWARDS MIX</div>
            <Slider label="Target bonus %" value={bonusTargetPct} onChange={setBonusTargetPct} min={0} max={40} format={(v) => `${v}%`} />
            <Slider label="Benefits value (&#8377;)" value={benefitsValue} onChange={setBenefitsValue} min={0} max={400000} step={5000} format={inr} />
          </Card>
          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>MERIT CYCLE (TEAM)</div>
            <Slider label="Headcount" value={headcount} onChange={setHeadcount} min={10} max={1000} step={5} />
            <Slider label="Average salary (&#8377;)" value={avgSalary} onChange={setAvgSalary} min={400000} max={2000000} step={10000} format={inr} />
            <Slider label="Merit pool %" value={meritPoolPct} onChange={setMeritPoolPct} min={1} max={12} step={0.5} format={(v) => `${v}%`} />
            <Slider label="Employees below range" value={belowRangeCount} onChange={setBelowRangeCount} min={0} max={Math.floor(headcount / 2)} />
            <Slider label="Avg gap to band min %" value={avgGapToMinPct} onChange={setAvgGapToMinPct} min={1} max={25} format={(v) => `${v}%`} />
          </Card>
        </div>

        <div>
          {!uploaded && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 18 }}>
              <Card style={{ padding: 20 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>COMPA-RATIO</div>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{compa.compaRatio.toFixed(2)}</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 6, color: POSITION_COLOR[compa.position], textTransform: "capitalize" }}>{compa.position}</div>
              </Card>
              <Card style={{ padding: 20 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>RANGE PENETRATION</div>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{(compa.rangePenetration * 100).toFixed(0)}%</div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 6 }}>Position within band min&ndash;max</div>
              </Card>
            </div>
          )}

          {uploaded && (
            <Card style={{ padding: 26, marginBottom: 18 }}>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>Compa-ratio positioning across {uploaded.counts.total} employees</h3>
              <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>Average compa-ratio: {uploaded.avgCompaRatio.toFixed(2)}</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={uploadedDistChart} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 11, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: "var(--text-dark)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {uploadedDistChart.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}

          <Card style={{ padding: 26, marginBottom: 18 }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>Total rewards: {inr(rewards.total)}</h3>
            <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>Base + target bonus + estimated benefits value</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={rewardChart} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" tickFormatter={inr} tick={{ fontSize: 10.5, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12.5, fill: "var(--text-dark)" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={inr} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {rewardChart.map((d, i) => <Cell key={d.name} fill={REWARD_COLORS[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 14 }}>Merit budget check</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 8 }}>
              <MiniStat label="Merit budget" value={inr(budget.meritBudget)} />
              <MiniStat label="Cost to close below-range gaps" value={inr(budget.costToCloseBelowRange)} />
              <MiniStat label="Remaining for merit increases" value={inr(budget.remainingForMerit)} />
              <MiniStat label="Avg. achievable merit increase" value={`${budget.avgMeritIncreasePct.toFixed(1)}%`} />
            </div>
            <div style={{
              marginTop: 10, padding: "10px 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 600,
              background: budget.fundsCoverBelowRange ? "#ecfdf5" : "#fef2f2",
              color: budget.fundsCoverBelowRange ? "#166534" : "#991b1b",
            }}>
              {budget.fundsCoverBelowRange
                ? "The merit pool comfortably covers bringing below-range employees up to the band minimum, with room left for merit increases."
                : "The merit pool alone would not fully cover closing below-range gaps \u2014 worth flagging before the cycle is finalized."}
            </div>
            <MethodNote>
              Compa-ratio = salary &divide; band midpoint. Merit budget = headcount &times;
              average salary &times; merit pool %. With an upload, compa-ratio and its
              distribution are computed directly from your real salary/band rows instead of
              the single-employee sliders. All figures shown are aggregates or ratios —
              individual uploaded rows are never displayed, only summarized. Uploaded files
              are parsed entirely in your browser and never leave it.
            </MethodNote>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div style={{ background: "var(--card-bg)", borderRadius: 10, padding: "12px 14px" }}>
      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{value}</div>
    </div>
  );
}
