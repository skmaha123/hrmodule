export function Card({ children, style, tone = "light", ...props }) {
  const bg = tone === "navy" ? "var(--navy)" : tone === "dark" ? "var(--navy-dark)" : "var(--card-bg)";
  const border = tone === "light" ? "1px solid var(--card-border)" : "none";
  return (
    <div {...props} style={{ background: bg, borderRadius: "var(--radius)", border, boxShadow: tone === "light" ? "var(--shadow-card)" : "none", ...style }}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = "navy" }) {
  const styles = {
    navy: { bg: "var(--navy)", fg: "var(--white)" },
    teal: { bg: "var(--teal)", fg: "var(--navy-dark)" },
    outline: { bg: "transparent", fg: "var(--navy)" },
  };
  const s = styles[tone] || styles.navy;
  return (
    <span style={{
      display: "inline-block", background: s.bg, color: s.fg, fontFamily: "var(--font-body)",
      fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase",
      padding: "5px 12px", borderRadius: 999, border: tone === "outline" ? "1.5px solid var(--navy)" : "none",
    }}>
      {children}
    </span>
  );
}

export function Button({ children, variant = "primary", onClick, disabled, style, type = "button", ...props }) {
  const variants = {
    primary: { bg: "var(--navy)", fg: "var(--white)", border: "none" },
    teal: { bg: "var(--teal)", fg: "var(--navy-dark)", border: "none" },
    ghost: { bg: "transparent", fg: "var(--navy)", border: "1.5px solid var(--navy)" },
    ghostLight: { bg: "transparent", fg: "var(--white)", border: "1.5px solid rgba(255,255,255,0.5)" },
  };
  const v = variants[variant] || variants.primary;
  return (
    <button type={type} onClick={onClick} disabled={disabled} {...props}
      style={{
        background: v.bg, color: v.fg, border: v.border, fontWeight: 600, fontSize: 14.5,
        padding: "11px 22px", borderRadius: 10, opacity: disabled ? 0.5 : 1,
        cursor: disabled ? "not-allowed" : "pointer", transition: "transform 0.12s ease", ...style,
      }}
      onMouseDown={(e) => { if (!disabled) e.currentTarget.style.transform = "scale(0.97)"; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value, max = 1, tone = "navy", height = 10 }) {
  const pct = Math.max(0, Math.min(1, value / max)) * 100;
  const fill = tone === "teal" ? "var(--teal)" : tone === "success" ? "var(--success)" : tone === "danger" ? "var(--danger)" : tone === "warning" ? "var(--warning)" : "var(--navy)";
  return (
    <div style={{ background: "#dbe4ea", borderRadius: 999, height, overflow: "hidden", width: "100%" }}>
      <div style={{ width: `${pct}%`, background: fill, height: "100%", borderRadius: 999, transition: "width 0.4s ease" }} />
    </div>
  );
}

export function Slider({ label, value, onChange, min, max, step = 1, unit = "", format }) {
  const display = format ? format(value) : `${value}${unit}`;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dark)" }}>{label}</span>
        <span style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: "var(--navy)", fontWeight: 600 }}>{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </div>
  );
}
