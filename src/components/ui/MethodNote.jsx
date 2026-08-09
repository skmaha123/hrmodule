import { useState } from "react";
import { Info, ChevronDown } from "lucide-react";

export function MethodNote({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 22, background: "var(--card-bg)", borderRadius: 12, overflow: "hidden" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 16px",
          background: "transparent", border: "none", textAlign: "left",
        }}
      >
        <Info size={15} color="var(--navy)" />
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--navy)", flex: 1 }}>How this is calculated</span>
        <ChevronDown size={16} color="var(--text-muted)" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </button>
      {open && (
        <div style={{ padding: "0 16px 16px", fontSize: 12.5, color: "var(--text-muted)", lineHeight: 1.6 }}>
          {children}
        </div>
      )}
    </div>
  );
}
