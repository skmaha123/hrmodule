import {
  Home, Users, Target, HeartPulse, Wallet, GraduationCap, Building2, Users2,
} from "lucide-react";

const NAV = [
  { id: "home", label: "Dashboard", icon: Home },
  { id: "recruitment", label: "Recruitment & Hiring", icon: Users },
  { id: "performance", label: "Performance Mgmt", icon: Target },
  { id: "attrition", label: "Engagement & Attrition", icon: HeartPulse },
  { id: "compensation", label: "Compensation & Benefits", icon: Wallet },
  { id: "learning", label: "Learning & Development", icon: GraduationCap },
  { id: "workforce", label: "Workforce Planning", icon: Users2 },
];

export function Shell({ current, onNavigate, children }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside style={{
        width: 258, flexShrink: 0, background: "var(--navy-dark)", color: "var(--white)",
        display: "flex", flexDirection: "column", padding: "26px 16px", position: "sticky", top: 0, height: "100vh", overflowY: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 30 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: "var(--teal)",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>
            <Building2 size={20} color="var(--navy-dark)" />
          </div>
          <div>
            <div style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 14.5, lineHeight: 1.15 }}>HR Digital Twin</div>
            <div style={{ fontSize: 11, color: "var(--text-onnavy-muted)", marginTop: 1 }}>Training &amp; Practice Platform</div>
          </div>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = current === id;
            return (
              <button key={id} onClick={() => onNavigate(id)} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 10,
                background: active ? "var(--navy)" : "transparent", border: "none",
                color: active ? "var(--white)" : "var(--text-onnavy-muted)", textAlign: "left",
                fontSize: 13.5, fontWeight: 600, cursor: "pointer", width: "100%",
              }}>
                <Icon size={16} />
                {label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", fontSize: 11, color: "var(--text-onnavy-muted)", padding: "12px 8px 0", lineHeight: 1.6, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
          All figures on this platform are synthetic or aggregate — no individual
          employee records are used or required.
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
    </div>
  );
}
