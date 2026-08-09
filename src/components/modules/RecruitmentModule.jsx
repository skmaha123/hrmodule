import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Card, Badge, Slider } from "../ui/Primitives";
import { MethodNote } from "../ui/MethodNote";
import { CsvUploadPanel } from "../ui/CsvUploadPanel";
import { computeFunnel, computeTimeToHire, computeCostPerHire, funnelFromCounts } from "../../lib/recruitment";
import { requireColumns } from "../../lib/csvParse";
import { toCsvDownload } from "../../lib/csvParse";

const FUNNEL_COLORS = ["#0c1f33", "#143a5c", "#1d4e78", "#14b8a6", "#5eead4"];
const REQUIRED_COLS = ["applied", "screened", "interviewed", "offered", "hired"];
const SAMPLE_HREF = toCsvDownload([{ applied: 1000, screened: 400, interviewed: 200, offered: 110, hired: 88 }], REQUIRED_COLS);

export function RecruitmentModule() {
  const [applicants, setApplicants] = useState(1000);
  const [screenRate, setScreenRate] = useState(0.4);
  const [interviewRate, setInterviewRate] = useState(0.5);
  const [offerRate, setOfferRate] = useState(0.55);
  const [acceptRate, setAcceptRate] = useState(0.8);

  const [daysToScreen, setDaysToScreen] = useState(3);
  const [daysToInterview, setDaysToInterview] = useState(10);
  const [daysToOffer, setDaysToOffer] = useState(4);
  const [daysToAccept, setDaysToAccept] = useState(5);

  const [advertisingCost, setAdvertisingCost] = useState(4000);
  const [recruiterCost, setRecruiterCost] = useState(9000);
  const [interviewOverheadCost, setInterviewOverheadCost] = useState(3000);

  const [uploaded, setUploaded] = useState(null); // { fileName, funnel }
  const [uploadError, setUploadError] = useState(null);

  function handleUpload({ rows, fields, fileName }) {
    try {
      const colMap = requireColumns(fields, REQUIRED_COLS);
      const row = rows[0]; // aggregate totals — one row is expected
      const applied = Number(row[colMap.applied]);
      const screened = Number(row[colMap.screened]);
      const interviewed = Number(row[colMap.interviewed]);
      const offered = Number(row[colMap.offered]);
      const hired = Number(row[colMap.hired]);
      if ([applied, screened, interviewed, offered, hired].some((v) => Number.isNaN(v))) {
        throw new Error("All five columns must contain numbers in the first data row.");
      }
      setUploadError(null);
      setUploaded({ fileName, funnelData: funnelFromCounts({ applied, screened, interviewed, offered, hired }) });
    } catch (e) {
      setUploadError(e.message || String(e));
      setUploaded(null);
    }
  }

  const simulatedFunnel = useMemo(() => computeFunnel({ applicants, screenRate, interviewRate, offerRate, acceptRate }),
    [applicants, screenRate, interviewRate, offerRate, acceptRate]);
  const funnel = uploaded ? uploaded.funnelData : simulatedFunnel;

  const timeToHire = useMemo(() => computeTimeToHire({ daysToScreen, daysToInterview, daysToOffer, daysToAccept }),
    [daysToScreen, daysToInterview, daysToOffer, daysToAccept]);
  const cost = useMemo(() => computeCostPerHire({ advertisingCost, recruiterCost, interviewOverheadCost, hired: funnel.hired }),
    [advertisingCost, recruiterCost, interviewOverheadCost, funnel.hired]);

  const chartData = funnel.stages.map((s) => ({ name: s.name, count: Math.round(s.count) }));

  return (
    <div style={{ padding: "48px 56px", maxWidth: 1100 }}>
      <Badge tone="outline">Module 01 &middot; Talent Acquisition</Badge>
      <h1 style={{ fontSize: 28, marginTop: 12, marginBottom: 8 }}>Recruitment & Hiring Funnel</h1>
      <p style={{ color: "var(--text-muted)", fontSize: 14.5, marginBottom: 20, maxWidth: 640, lineHeight: 1.55 }}>
        Adjust conversion rates to simulate a funnel, or upload your own real stage counts —
        either way, time-to-hire and cost-per-hire respond immediately.
      </p>

      <div style={{ marginBottom: 24, maxWidth: 460 }}>
        <CsvUploadPanel
          label="funnel counts"
          columnsHint="Columns: applied, screened, interviewed, offered, hired"
          sampleHref={SAMPLE_HREF}
          sampleFileName="recruitment_funnel_template.csv"
          onData={handleUpload}
          onClear={() => { setUploaded(null); setUploadError(null); }}
          active={Boolean(uploaded)}
          fileName={uploaded?.fileName}
        />
        {uploadError && <div style={{ color: "var(--danger)", fontSize: 12.5, marginTop: 6 }}>{uploadError}</div>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 24 }}>
        <div>
          <Card style={{ padding: 22, marginBottom: 18, opacity: uploaded ? 0.45 : 1, pointerEvents: uploaded ? "none" : "auto" }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>
              FUNNEL CONVERSION {uploaded && "(using uploaded data)"}
            </div>
            <Slider label="Applicants" value={applicants} onChange={setApplicants} min={100} max={5000} step={50} />
            <Slider label="Screen rate" value={screenRate} onChange={setScreenRate} min={0.1} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="Interview rate" value={interviewRate} onChange={setInterviewRate} min={0.1} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="Offer rate" value={offerRate} onChange={setOfferRate} min={0.1} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} />
            <Slider label="Accept rate" value={acceptRate} onChange={setAcceptRate} min={0.1} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} />
          </Card>

          <Card style={{ padding: 22, marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>TIME PER STAGE (DAYS)</div>
            <Slider label="Screening" value={daysToScreen} onChange={setDaysToScreen} min={1} max={14} />
            <Slider label="Interviewing" value={daysToInterview} onChange={setDaysToInterview} min={1} max={30} />
            <Slider label="Offer process" value={daysToOffer} onChange={setDaysToOffer} min={1} max={14} />
            <Slider label="Accept & onboarding prep" value={daysToAccept} onChange={setDaysToAccept} min={1} max={21} />
          </Card>

          <Card style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: "var(--navy)" }}>COST INPUTS (&#8377;)</div>
            <Slider label="Advertising" value={advertisingCost} onChange={setAdvertisingCost} min={0} max={20000} step={500} />
            <Slider label="Recruiter time" value={recruiterCost} onChange={setRecruiterCost} min={0} max={30000} step={500} />
            <Slider label="Interview overhead" value={interviewOverheadCost} onChange={setInterviewOverheadCost} min={0} max={15000} step={500} />
          </Card>
        </div>

        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 18 }}>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>HIRES</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{Math.round(funnel.hired)}</div>
              <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 4 }}>{(funnel.overallYield * 100).toFixed(1)}% overall yield</div>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>TIME TO HIRE</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{timeToHire.total}<span style={{ fontSize: 14 }}> days</span></div>
            </Card>
            <Card style={{ padding: 20 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>COST PER HIRE</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "var(--font-mono)" }}>&#8377;{Math.round(cost.costPerHire).toLocaleString("en-IN")}</div>
            </Card>
          </div>

          <Card style={{ padding: 26 }}>
            <h3 style={{ fontSize: 16, marginBottom: 16 }}>Funnel drop-off by stage</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-muted)" }} axisLine={{ stroke: "var(--card-border)" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11.5, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {chartData.map((d, i) => <Cell key={d.name} fill={FUNNEL_COLORS[i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <MethodNote>
              Each stage count is the previous stage multiplied by that stage's conversion
              rate (standard TA funnel math) — or, if you've uploaded real counts, the actual
              numbers from your CSV, with conversion rates derived backward from them.
              Cost-per-hire = total spend across advertising, recruiter time, and interview
              overhead, divided by hires. Time-to-hire is the sum of average days spent per
              stage. Uploaded files are parsed entirely in your browser and never leave it.
            </MethodNote>
          </Card>
        </div>
      </div>
    </div>
  );
}
