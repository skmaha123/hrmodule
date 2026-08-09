import { useState, useMemo } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Card, Badge, Slider } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { computeSkillGaps, computeTrainingPlan, computeTrainingROI, SKILL_NAMES, averageSkillsFromRecords } from "../../lib/learning";
import { requireColumns, toCsvDownload } from "../../lib/csvParse";

function inr(n) { return `\u20B9${Math.round(n).toLocaleString("en-IN")}`; }

const REQUIRED_COLS = ["skill1", "skill2", "skill3", "skill4", "skill5"];
const SAMPLE_HREF = toCsvDownload([
  { skill1: 2, skill2: 3, skill3: 2, skill4: 3, skill5: 4 },
  { skill1: 3, skill2: 4, skill3: 2, skill4: 2, skill5: 3 },
], REQUIRED_COLS);

export function LearningModule() {
  const [required, setRequired] = useState([4, 4, 3, 4, 4]);
  const [current, setCurrent] = useState([2, 3, 2, 3, 3]);
  const [upliftPerHour, setUpliftPerHour] = useState(0.08);
  const [costPerHour, setCostPerHour] = useState(600);
  const [valuePerSkillPoint, setValuePerSkillPoint] = useState(25000);

  const [uploaded, setUploaded] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      requireColumns(fields, REQUIRED_COLS); // validates presence; averageSkillsFromRecords reads skill1..5 directly
      const normalizedRows = rows.map((r) => {
        const out = {};
        REQUIRED_COLS.forEach((c) => {
          const key = Object.keys(r).find((f) => f.toLowerCase().replace(/[\s_-]/g, "") === c.toLowerCase());
          out[c] = Number(r[key]);
        });
        return out;
      }).filter((r) => REQUIRED_COLS.every((c) => !Number.isNaN(r[c])));
      if (normalizedRows.length === 0) throw new Error("No valid numeric rows found across skill1\u2013skill5.");
      const avgCurrent = averageSkillsFromRecords(normalizedRows);
      setUploadError(null);
      setUploaded({ fileName, count: normalizedRows.length, avgCurrent });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const effectiveCurrent = uploaded ? uploaded.avgCurrent : current;
  const gaps = useMemo(() => computeSkillGaps({ required, current: effectiveCurrent }), [required, effectiveCurrent]);
  const plan = useMemo(() => computeTrainingPlan({ gaps, upliftPerHour, costPerHour }), [gaps, upliftPerHour, costPerHour]);
  const roi = useMemo(() => computeTrainingROI({ trainingPlan: plan, valuePerSkillPoint }), [plan, valuePerSkillPoint]);

  const radarData = SKILL_NAMES.map((name, i) => ({ skill: name, Required: required[i], Current: effectiveCurrent[i] }));

  function updateArr(setter, arr, idx, val) {
    const next = [...arr]; next[idx] = val; setter(next);
  }

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 05 &middot; Capability Building</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Learning & Development</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        Set a role's required skill profile against a team's current level — manually, or by
        uploading a real skills-assessment roster to use the team's actual average.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="team skills"
          columnsHint="Columns: skill1, skill2, skill3, skill4, skill5 (0\u20135) \u2014 one row per employee"
          sampleHref={SAMPLE_HREF}
          sampleFileName="skills_roster_template.csv"
          onData={handleUpload}
          onClear={() => { setUploaded(null); setUploadError(null); }}
          active={Boolean(uploaded)}
          fileName={uploaded?.fileName}
        />
        {uploadError && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 6 }}>{uploadError}</div>}
        {uploaded && (
          <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 6 }}>
            Averaged across {uploaded.count} employees: {SKILL_NAMES.map((n, i) => `${n} ${uploaded.avgCurrent[i].toFixed(1)}`).join(" \u00b7 ")}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 24 }}>
        <div>
          <Card style={{ padding: 22, marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>SKILL PROFILE (0&ndash;5)</div>
            {SKILL_NAMES.map((name, i) => (
              <div key={name} style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>{name}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <Slider label="Required" value={required[i]} onChange={(v) => updateArr(setRequired, required, i, v)} min={0} max={5} step={0.5} />
                  <div style={{ opacity: uploaded ? 0.45 : 1, pointerEvents: uploaded ? "none" : "auto" }}>
                    <Slider label="Current" value={current[i]} onChange={(v) => updateArr(setCurrent, current, i, v)} min={0} max={5} step={0.5} />
                  </div>
                </div>
              </div>
            ))}
          </Card>
          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>TRAINING ECONOMICS</div>
            <Slider label="Skill uplift per training hour" value={upliftPerHour} onChange={setUpliftPerHour} min={0.02} max={0.2} step={0.01} format={(v) => v.toFixed(2)} />
            <Slider label="Cost per training hour (&#8377;)" value={costPerHour} onChange={setCostPerHour} min={100} max={2000} step={50} format={inr} />
            <Slider label="Value per skill point closed (&#8377;)" value={valuePerSkillPoint} onChange={setValuePerSkillPoint} min={5000} max={80000} step={1000} format={inr} />
          </Card>
        </div>

        <div>
          <Card style={{ padding: 26, marginBottom: 18 }}>
            <h3 style={{ fontSize: 16, marginBottom: 14 }}>Required vs. current skill profile</h3>
            <ResponsiveContainer width="100%" height={320}>
              <RadarChart data={radarData} outerRadius={110}>
                <PolarGrid stroke="#dbe4ea" />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12, fill: "var(--text-dark)" }} />
                <PolarRadiusAxis angle={90} domain={[0, 5]} tick={{ fontSize: 10, fill: "var(--text-muted)" }} />
                <Radar name="Required" dataKey="Required" stroke="#dc2626" fill="#dc2626" fillOpacity={0.12} strokeWidth={2} />
                <Radar name="Current" dataKey="Current" stroke="var(--teal)" fill="var(--teal)" fillOpacity={0.25} strokeWidth={2} />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </Card>

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 14 }}>Training plan</h3>
            <div style={{ marginBottom: 16 }}>
              {plan.map((p) => (
                <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderTop: "1px solid var(--card-border)" }}>
                  <div style={{ width: 130, fontSize: 12.5, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ flex: 1, fontSize: 12, color: "var(--text-muted)" }}>Gap {p.gap.toFixed(1)} pts</div>
                  <div style={{ width: 90, fontSize: 12.5, fontFamily: "var(--font-mono)", textAlign: "right" }}>{p.hoursNeeded.toFixed(0)} hrs</div>
                  <div style={{ width: 100, fontSize: 12.5, fontFamily: "var(--font-mono)", textAlign: "right", fontWeight: 600 }}>{inr(p.cost)}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
              <MiniStat label="Total gap to close" value={`${roi.totalGapClosed.toFixed(1)} pts`} />
              <MiniStat label="Total training cost" value={inr(roi.totalCost)} />
              <MiniStat label="ROI index" value={roi.roiIndex.toFixed(1) + "x"} />
            </div>
            <MethodNote>
              Training hours = skill gap &divide; uplift-per-hour rate you set (a simplification
              — real skill growth has diminishing returns, which this doesn't model). With an
              upload, "current" skill levels are the average across your uploaded roster
              instead of a manual guess. ROI index is a relative comparison figure, meant for
              comparing training options against each other — not a finance-grade ROI
              calculation. Uploaded files are parsed entirely in your browser and never leave
              it; only the averaged, aggregate skill levels are ever shown.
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
