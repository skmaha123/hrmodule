import {
  Building2, Users, Target, HeartPulse, Wallet, GraduationCap, Users2, ArrowRight, ShieldCheck,
} from "lucide-react";
import { Card, Badge, Button } from "./ui/Primitives";

const MODULES = [
  { id: "recruitment", icon: Users, label: "Recruitment & Hiring", desc: "Funnel conversion, time-to-hire, cost-per-hire" },
  { id: "performance", icon: Target, label: "Performance Management", desc: "Rating calibration & 9-box talent grid" },
  { id: "attrition", icon: HeartPulse, label: "Engagement & Attrition", desc: "Transparent risk scoring & workforce forecast" },
  { id: "compensation", icon: Wallet, label: "Compensation & Benefits", desc: "Compa-ratio, total rewards, merit budgeting" },
  { id: "learning", icon: GraduationCap, label: "Learning & Development", desc: "Skill gaps, training plans, ROI index" },
  { id: "workforce", icon: Users2, label: "Workforce Planning", desc: "Headcount trajectory & span of control" },
];

export function Home({ onNavigate }) {
  return (
    <div>
      <div style={{ background: "var(--navy-dark)", padding: "56px 56px 64px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -160, right: -120, width: 380, height: 380, borderRadius: "50%", background: "var(--navy)", opacity: 0.6 }} />
        <div style={{ position: "absolute", bottom: -140, right: 160, width: 220, height: 220, borderRadius: "50%", background: "var(--navy-mid)", opacity: 0.5 }} />
        <div style={{ position: "relative", maxWidth: 760 }}>
          <div style={{ width: 62, height: 62, borderRadius: "50%", background: "var(--teal)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 22 }}>
            <Building2 size={30} color="var(--navy-dark)" />
          </div>
          <div style={{ color: "var(--teal-light)", fontWeight: 700, fontSize: 13, letterSpacing: 2, marginBottom: 12 }}>
            HR DIGITAL TWIN &middot; TRAINING &amp; PRACTICE PLATFORM
          </div>
          <h1 style={{ color: "var(--white)", fontSize: 36, lineHeight: 1.18, marginBottom: 14 }}>
            Practice real HR decisions on a living model of a workforce
          </h1>
          <p style={{ color: "var(--text-onnavy)", fontSize: 16, lineHeight: 1.55, maxWidth: 620 }}>
            Six modules, each built on standard People Analytics methods &mdash; adjust the
            inputs, see the impact immediately, then bring the same tool into your own role
            using your team&apos;s real numbers.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
            <Button variant="teal" onClick={() => onNavigate("recruitment")}>
              Start with Recruitment <ArrowRight size={15} style={{ verticalAlign: -2, marginLeft: 4 }} />
            </Button>
          </div>
        </div>
      </div>

      <div style={{ padding: "44px 56px" }}>
        <Badge tone="outline">Six Modules</Badge>
        <h2 style={{ fontSize: 24, marginTop: 12, marginBottom: 22 }}>Explore the HR Digital Twin</h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 32 }}>
          {MODULES.map(({ id, icon: Icon, label, desc }) => (
            <Card key={id} style={{ padding: 22, cursor: "pointer" }} onClick={() => onNavigate(id)}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                <Icon size={21} color="var(--teal-light)" />
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 5 }}>{label}</div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.45 }}>{desc}</div>
            </Card>
          ))}
        </div>

        <Card style={{ padding: 24, display: "flex", gap: 16, alignItems: "flex-start" }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <ShieldCheck size={19} color="var(--teal-light)" />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 4 }}>Built for training and for real use</div>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.55, maxWidth: 760 }}>
              Every module runs on aggregate rates, ratios, and counts &mdash; never a real
              employee&apos;s name or record. That's what makes this safe for a training room
              full of synthetic scenarios today, and just as usable back at your desk next
              month with your own team's real numbers typed in as inputs.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
