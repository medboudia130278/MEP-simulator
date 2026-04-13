import { useState, useCallback, useMemo, useEffect } from "react";

// ─── CONSTANTS & DATA ────────────────────────────────────────────────────────

const MEP_MODULES = [
  { id: "hvac", label: "HVAC", icon: "❄️", active: true },
  { id: "fire", label: "Détection Incendie", icon: "🔥", active: false },
  { id: "tvs", label: "Ventilateurs Tunnel", icon: "🌀", active: false },
  { id: "tunnel_light", label: "Éclairage Tunnel", icon: "💡", active: false },
  { id: "depot_light", label: "Éclairage Dépôt", icon: "🏭", active: false },
  { id: "pumps", label: "Pompes Relevage", icon: "💧", active: false },
];

const ZONE_TYPES = {
  depot: [
    { id: "atelier", label: "Atelier / Workshop", icon: "🔧" },
    { id: "bureau", label: "Bureaux", icon: "🏢" },
    { id: "pcc", label: "PCC (Poste Commande)", icon: "🖥️" },
    { id: "local_tech", label: "Local Technique", icon: "⚡" },
    { id: "magasin", label: "Magasin / Stockage", icon: "📦" },
    { id: "sanitaire", label: "Sanitaires / Vestiaires", icon: "🚿" },
    { id: "salle_reunion", label: "Salle de Réunion", icon: "👥" },
  ],
  station: [
    { id: "quai_sout", label: "Quais (Souterrain)", icon: "🚇" },
    { id: "quai_aerien", label: "Quais (Aérien)", icon: "🚉" },
    { id: "hall", label: "Hall Voyageurs", icon: "🏛️" },
    { id: "local_tech_st", label: "Local Technique Station", icon: "⚡" },
    { id: "pcl", label: "PCL / Poste de Contrôle", icon: "🖥️" },
    { id: "billetterie", label: "Billetterie / Guichet", icon: "🎫" },
    { id: "local_telecom", label: "Local Télécom", icon: "📡" },
  ],
};

const HVAC_MATRIX = {
  atelier:        { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Aérothermes / Radiants IR", coolingType: "—", ventType: "Extraction mécanique + air neuf" },
  bureau:         { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC / Chaudière + radiateurs", coolingType: "Splits / VRV-VRF", ventType: "VMC double flux" },
  pcc:            { heating: "oui", cooling: "précision", ventilation: "forcée", heatingType: "PAC réversible", coolingType: "Clim. précision (Uniflair)", ventType: "CTA avec filtration" },
  local_tech:     { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Splits / DX précision", ventType: "Ventilation forcée" },
  magasin:        { heating: "hors-gel", cooling: "non", ventilation: "naturelle", heatingType: "Convecteurs hors-gel", coolingType: "—", ventType: "Naturelle / grilles" },
  sanitaire:      { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Radiateurs sèche-serviettes", coolingType: "—", ventType: "VMC extraction" },
  salle_reunion:  { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC / Radiateurs", coolingType: "Splits / Cassettes", ventType: "VMC double flux" },
  quai_sout:      { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS (désenfumage)" },
  quai_aerien:    { heating: "option", cooling: "non", ventilation: "naturelle", heatingType: "Radiants (option)", coolingType: "—", ventType: "Naturelle" },
  hall:           { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS" },
  local_tech_st:  { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Chiller eau glacée / Splits", ventType: "Ventilation forcée 24/7" },
  pcl:            { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC réversible", coolingType: "Clim. précision", ventType: "CTA avec filtration" },
  billetterie:    { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Splits réversibles", coolingType: "Splits", ventType: "VMC" },
  local_telecom:  { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Splits DX", ventType: "Ventilation forcée" },
};

const LOAD_DATA = {
  atelier:        { coolWm2: 0, heatWm2: 40, airChanges: 10, tSummer: null, tWinter: 16 },
  bureau:         { coolWm2: 100, heatWm2: 70, airChanges: 5, tSummer: 24, tWinter: 20 },
  pcc:            { coolWm2: 250, heatWm2: 60, airChanges: 8, tSummer: 22, tWinter: 20 },
  local_tech:     { coolWm2: 350, heatWm2: 15, airChanges: 15, tSummer: 25, tWinter: 5 },
  magasin:        { coolWm2: 0, heatWm2: 15, airChanges: 1.5, tSummer: null, tWinter: 5 },
  sanitaire:      { coolWm2: 0, heatWm2: 80, airChanges: 10, tSummer: null, tWinter: 20 },
  salle_reunion:  { coolWm2: 120, heatWm2: 70, airChanges: 6, tSummer: 24, tWinter: 20 },
  quai_sout:      { coolWm2: 0, heatWm2: 0, airChanges: 0, tSummer: null, tWinter: null },
  quai_aerien:    { coolWm2: 0, heatWm2: 20, airChanges: 0, tSummer: null, tWinter: 12 },
  hall:           { coolWm2: 0, heatWm2: 0, airChanges: 0, tSummer: null, tWinter: null },
  local_tech_st:  { coolWm2: 300, heatWm2: 15, airChanges: 12, tSummer: 25, tWinter: 5 },
  pcl:            { coolWm2: 200, heatWm2: 60, airChanges: 8, tSummer: 22, tWinter: 20 },
  billetterie:    { coolWm2: 90, heatWm2: 70, airChanges: 5, tSummer: 24, tWinter: 20 },
  local_telecom:  { coolWm2: 250, heatWm2: 15, airChanges: 10, tSummer: 25, tWinter: 5 },
};

const CLIMATE_ZONES = [
  { id: "paris", label: "Paris / Île-de-France", tExtHiver: -7, tExtEte: 35, hr: 50 },
  { id: "lyon", label: "Lyon / Rhône-Alpes", tExtHiver: -10, tExtEte: 36, hr: 50 },
  { id: "marseille", label: "Marseille / PACA", tExtHiver: -2, tExtEte: 37, hr: 55 },
  { id: "lille", label: "Lille / Nord", tExtHiver: -9, tExtEte: 32, hr: 55 },
  { id: "dubai", label: "Dubai / Golfe", tExtHiver: 10, tExtEte: 48, hr: 70 },
  { id: "riyadh", label: "Riyadh / Arabie", tExtHiver: 5, tExtEte: 50, hr: 20 },
  { id: "singapore", label: "Singapour / Tropical", tExtHiver: 23, tExtEte: 35, hr: 80 },
  { id: "montreal", label: "Montréal / Canada", tExtHiver: -25, tExtEte: 33, hr: 55 },
  { id: "custom", label: "Personnalisé...", tExtHiver: 0, tExtEte: 35, hr: 50 },
];

// ─── UTILITY FUNCTIONS ───────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2, 9);

const formatKW = (w) => {
  if (w === 0) return "—";
  if (w < 1000) return `${Math.round(w)} W`;
  return `${(w / 1000).toFixed(1)} kW`;
};

const formatM3h = (v) => {
  if (v === 0) return "—";
  return `${Math.round(v)} m³/h`;
};

// ─── STYLES ──────────────────────────────────────────────────────────────────

const C = {
  bg: "#0a0e17",
  bgCard: "#111827",
  bgCardHover: "#1a2236",
  bgInput: "#0d1321",
  border: "#1e293b",
  borderAccent: "#334155",
  accent: "#38bdf8",
  accentDim: "#0c4a6e",
  accentGlow: "rgba(56,189,248,0.12)",
  warn: "#f59e0b",
  warnDim: "#78350f",
  danger: "#ef4444",
  success: "#10b981",
  successDim: "#064e3b",
  text: "#e2e8f0",
  textDim: "#64748b",
  textMuted: "#475569",
  white: "#f8fafc",
  frost: "#1e3a5f",
  heatHigh: "#dc2626",
  heatMed: "#f97316",
  coolHigh: "#06b6d4",
  coolMed: "#3b82f6",
};

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function Badge({ children, color = C.accent, bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 10px", borderRadius: 4, fontSize: 11, fontWeight: 700,
      letterSpacing: "0.05em", textTransform: "uppercase",
      color: color, background: bg || `${color}18`,
      border: `1px solid ${color}30`,
    }}>{children}</span>
  );
}

function StatusBadge({ value }) {
  const map = {
    oui: { color: C.success, bg: C.successDim + "60", label: "OUI" },
    non: { color: C.textMuted, bg: C.bgInput, label: "NON" },
    "hors-gel": { color: C.warn, bg: C.warnDim + "60", label: "HORS-GEL" },
    "précision": { color: C.coolHigh, bg: C.accentDim + "60", label: "PRÉCISION" },
    option: { color: C.warn, bg: C.warnDim + "40", label: "OPTION" },
    "forcée": { color: C.accent, bg: C.accentDim + "60", label: "FORCÉE" },
    naturelle: { color: C.textDim, bg: C.bgInput, label: "NATURELLE" },
    "ECS/TVS": { color: C.heatMed, bg: "#1e3a8a40", label: "ECS / TVS" },
  };
  const m = map[value] || { color: C.textDim, bg: C.bgInput, label: value };
  return <Badge color={m.color} bg={m.bg}>{m.label}</Badge>;
}

function Input({ label, value, onChange, type = "number", unit, min, max, step, placeholder, style: sx }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: C.textDim, ...sx }}>
      <span>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <input
          type={type} value={value} onChange={e => onChange(type === "number" ? +e.target.value : e.target.value)}
          min={min} max={max} step={step || 1} placeholder={placeholder}
          style={{
            flex: 1, padding: "7px 10px", borderRadius: 4, border: `1px solid ${C.border}`,
            background: C.bgInput, color: C.text, fontSize: 13, fontFamily: "'JetBrains Mono', monospace",
            outline: "none", width: "100%", minWidth: 0,
          }}
        />
        {unit && <span style={{ fontSize: 11, color: C.textMuted, whiteSpace: "nowrap" }}>{unit}</span>}
      </div>
    </label>
  );
}

function Select({ label, value, onChange, options, style: sx }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: C.textDim, ...sx }}>
      <span>{label}</span>
      <select
        value={value} onChange={e => onChange(e.target.value)}
        style={{
          padding: "7px 10px", borderRadius: 4, border: `1px solid ${C.border}`,
          background: C.bgInput, color: C.text, fontSize: 13, outline: "none",
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Btn({ children, onClick, variant = "primary", disabled, small, style: sx }) {
  const base = {
    padding: small ? "5px 12px" : "8px 18px", borderRadius: 4, border: "1px solid",
    fontSize: small ? 11 : 13, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
    display: "inline-flex", alignItems: "center", gap: 6, transition: "all 0.15s",
    opacity: disabled ? 0.4 : 1, fontFamily: "inherit",
  };
  const styles = {
    primary: { ...base, background: C.accent, color: C.bg, borderColor: C.accent },
    secondary: { ...base, background: "transparent", color: C.accent, borderColor: C.accent + "60" },
    danger: { ...base, background: C.danger + "20", color: C.danger, borderColor: C.danger + "40" },
    ghost: { ...base, background: "transparent", color: C.textDim, borderColor: "transparent" },
  };
  return <button onClick={onClick} disabled={disabled} style={{ ...styles[variant], ...sx }}>{children}</button>;
}

function Card({ children, title, subtitle, actions, style: sx }) {
  return (
    <div style={{
      background: C.bgCard, borderRadius: 8, border: `1px solid ${C.border}`,
      padding: 20, ...sx,
    }}>
      {(title || actions) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: subtitle ? 4 : 16 }}>
          {title && <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: C.white }}>{title}</h3>}
          {actions && <div style={{ display: "flex", gap: 6 }}>{actions}</div>}
        </div>
      )}
      {subtitle && <p style={{ margin: "0 0 16px", fontSize: 12, color: C.textDim }}>{subtitle}</p>}
      {children}
    </div>
  );
}

function TabBar({ tabs, active, onChange }) {
  return (
    <div style={{
      display: "flex", gap: 2, borderBottom: `2px solid ${C.border}`,
      overflowX: "auto", paddingBottom: 0,
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          style={{
            padding: "10px 18px", border: "none", borderBottom: `2px solid ${active === t.id ? C.accent : "transparent"}`,
            background: active === t.id ? C.accentGlow : "transparent",
            color: active === t.id ? C.accent : C.textDim,
            fontSize: 13, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
            transition: "all 0.15s", marginBottom: -2, fontFamily: "inherit",
          }}
        >{t.icon} {t.label}</button>
      ))}
    </div>
  );
}

// ─── ZONE FORM ───────────────────────────────────────────────────────────────

function ZoneForm({ zone, onChange, onDelete, zoneTypes }) {
  const zt = zoneTypes.find(z => z.id === zone.type) || zoneTypes[0];
  return (
    <div style={{
      padding: 16, borderRadius: 6, border: `1px solid ${C.border}`,
      background: C.bgCardHover, marginBottom: 10,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: C.white }}>
          {zt.icon} {zone.name || zt.label}
        </span>
        <Btn variant="danger" small onClick={onDelete}>✕ Supprimer</Btn>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
        <Input label="Nom de la zone" type="text" value={zone.name} onChange={v => onChange({ ...zone, name: v })} placeholder={zt.label} />
        <Select label="Type" value={zone.type} onChange={v => onChange({ ...zone, type: v })}
          options={zoneTypes.map(z => ({ value: z.id, label: `${z.icon} ${z.label}` }))} />
        <Input label="Surface" value={zone.surface} onChange={v => onChange({ ...zone, surface: v })} unit="m²" min={1} />
        <Input label="Hauteur sous plafond" value={zone.height} onChange={v => onChange({ ...zone, height: v })} unit="m" min={2} max={30} step={0.5} />
        <Input label="Nombre d'étages" value={zone.floors} onChange={v => onChange({ ...zone, floors: v })} min={1} max={20} />
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Bureaux par étage" value={zone.officesPerFloor} onChange={v => onChange({ ...zone, officesPerFloor: v })} min={0} max={100} />
        )}
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Surface par bureau" value={zone.officeSurface} onChange={v => onChange({ ...zone, officeSurface: v })} unit="m²" min={5} />
        )}
        <Input label="Occupants estimés" value={zone.occupants} onChange={v => onChange({ ...zone, occupants: v })} min={0} />
      </div>
    </div>
  );
}

// ─── BUILDING FORM ───────────────────────────────────────────────────────────

function BuildingForm({ building, onChange, onDelete, category }) {
  const zoneTypes = ZONE_TYPES[category];
  const addZone = () => {
    const def = zoneTypes[0];
    onChange({
      ...building,
      zones: [...building.zones, {
        id: uid(), type: def.id, name: "", surface: 100, height: category === "depot" ? 8 : 4,
        floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 5,
      }],
    });
  };
  const updateZone = (idx, z) => {
    const nz = [...building.zones]; nz[idx] = z;
    onChange({ ...building, zones: nz });
  };
  const deleteZone = (idx) => {
    onChange({ ...building, zones: building.zones.filter((_, i) => i !== idx) });
  };

  return (
    <Card
      title={`🏗️ ${building.name || "Bâtiment sans nom"}`}
      actions={<Btn variant="danger" small onClick={onDelete}>Supprimer bâtiment</Btn>}
      style={{ marginBottom: 16 }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <Input label="Nom du bâtiment" type="text" value={building.name} onChange={v => onChange({ ...building, name: v })} placeholder="Ex: Bâtiment A - Ateliers" />
        <Input label="Surface totale bâtiment" value={building.totalSurface} onChange={v => onChange({ ...building, totalSurface: v })} unit="m²" min={0} />
      </div>
      <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.textDim }}>
          Zones ({building.zones.length})
        </span>
        <Btn variant="secondary" small onClick={addZone}>+ Ajouter zone</Btn>
      </div>
      {building.zones.map((z, i) => (
        <ZoneForm key={z.id} zone={z} zoneTypes={zoneTypes}
          onChange={zn => updateZone(i, zn)} onDelete={() => deleteZone(i)} />
      ))}
    </Card>
  );
}

// ─── HVAC MATRIX VIEW ────────────────────────────────────────────────────────

function HVACMatrixView({ buildings }) {
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: C.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones pour voir la matrice HVAC.</p>;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: `2px solid ${C.border}` }}>
            {["Bâtiment", "Zone", "Type", "Surface", "Chauffage", "Climatisation", "Ventilation", "Équip. Chaud", "Équip. Froid", "Ventilation Type"].map(h => (
              <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: C.textDim, fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {allZones.map((z, i) => {
            const mx = HVAC_MATRIX[z.type] || {};
            return (
              <tr key={z.id + i} style={{ borderBottom: `1px solid ${C.border}20` }}>
                <td style={{ padding: "8px", color: C.textDim }}>{z.building}</td>
                <td style={{ padding: "8px", color: C.white, fontWeight: 600 }}>{z.name || z.type}</td>
                <td style={{ padding: "8px" }}><Badge>{z.type}</Badge></td>
                <td style={{ padding: "8px", color: C.text, fontFamily: "'JetBrains Mono', monospace" }}>{z.surface * z.floors} m²</td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.heating} /></td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.cooling} /></td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.ventilation} /></td>
                <td style={{ padding: "8px", color: C.textDim, fontSize: 11 }}>{mx.heatingType}</td>
                <td style={{ padding: "8px", color: C.textDim, fontSize: 11 }}>{mx.coolingType}</td>
                <td style={{ padding: "8px", color: C.textDim, fontSize: 11 }}>{mx.ventType}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── DIMENSIONING VIEW ───────────────────────────────────────────────────────

function DimensioningView({ buildings, climate }) {
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: C.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones pour le dimensionnement.</p>;

  const results = allZones.map(z => {
    const ld = LOAD_DATA[z.type] || {};
    const totalSurface = z.surface * z.floors;
    const volume = totalSurface * z.height;
    const coolW = ld.coolWm2 * totalSurface;
    const heatW = ld.heatWm2 * totalSurface;
    const airFlow = volume * ld.airChanges;
    // Simple climate adjustment factor
    const cz = CLIMATE_ZONES.find(c => c.id === climate) || CLIMATE_ZONES[0];
    const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
    const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;
    const adjCoolW = coolW * coolFactor;
    const adjHeatW = heatW * heatFactor;
    const tons = adjCoolW > 0 ? adjCoolW / 3517 : 0; // 1 TR = 3517 W

    return {
      ...z, totalSurface, volume, coolW: adjCoolW, heatW: adjHeatW,
      airFlow, tons, ld,
    };
  });

  const totals = results.reduce((acc, r) => ({
    surface: acc.surface + r.totalSurface,
    coolW: acc.coolW + r.coolW,
    heatW: acc.heatW + r.heatW,
    airFlow: acc.airFlow + r.airFlow,
    tons: acc.tons + r.tons,
  }), { surface: 0, coolW: 0, heatW: 0, airFlow: 0, tons: 0 });

  return (
    <div>
      {/* Summary KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Surface totale", value: `${totals.surface.toLocaleString()} m²`, color: C.accent },
          { label: "Puiss. Froid totale", value: formatKW(totals.coolW), color: C.coolHigh },
          { label: "Puiss. Chaud totale", value: formatKW(totals.heatW), color: C.heatMed },
          { label: "Tonnage Froid", value: `${totals.tons.toFixed(1)} TR`, color: C.coolMed },
          { label: "Débit air total", value: formatM3h(totals.airFlow), color: C.success },
        ].map(k => (
          <div key={k.label} style={{
            padding: 16, borderRadius: 6, border: `1px solid ${k.color}30`,
            background: `${k.color}08`, textAlign: "center",
          }}>
            <div style={{ fontSize: 11, color: C.textDim, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>{k.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, fontFamily: "'JetBrains Mono', monospace" }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Detail table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${C.border}` }}>
              {["Bâtiment", "Zone", "Surface (m²)", "Volume (m³)", "Froid (W/m²)", "Puiss. Froid", "Chaud (W/m²)", "Puiss. Chaud", "Tonnage (TR)", "Débit air (m³/h)", "T° été", "T° hiver"].map(h => (
                <th key={h} style={{ textAlign: "right", padding: "10px 8px", color: C.textDim, fontWeight: 600, whiteSpace: "nowrap", ...(["Bâtiment", "Zone"].includes(h) ? { textAlign: "left" } : {}) }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={r.id + i} style={{ borderBottom: `1px solid ${C.border}20` }}>
                <td style={{ padding: "8px", color: C.textDim, textAlign: "left" }}>{r.building}</td>
                <td style={{ padding: "8px", color: C.white, fontWeight: 600, textAlign: "left" }}>{r.name || r.type}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.text }}>{r.totalSurface}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.textDim }}>{Math.round(r.volume)}</td>
                <td style={{ padding: "8px", textAlign: "right", color: r.ld.coolWm2 > 0 ? C.coolHigh : C.textMuted }}>{r.ld.coolWm2 || "—"}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: r.coolW > 0 ? C.coolHigh : C.textMuted, fontWeight: 700 }}>{formatKW(r.coolW)}</td>
                <td style={{ padding: "8px", textAlign: "right", color: r.ld.heatWm2 > 0 ? C.heatMed : C.textMuted }}>{r.ld.heatWm2 || "—"}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: r.heatW > 0 ? C.heatMed : C.textMuted, fontWeight: 700 }}>{formatKW(r.heatW)}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: r.tons > 0 ? C.coolMed : C.textMuted }}>{r.tons > 0 ? r.tons.toFixed(1) : "—"}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: r.airFlow > 0 ? C.success : C.textMuted }}>{formatM3h(r.airFlow)}</td>
                <td style={{ padding: "8px", textAlign: "right", color: C.textDim }}>{r.ld.tSummer ? `${r.ld.tSummer}°C` : "—"}</td>
                <td style={{ padding: "8px", textAlign: "right", color: C.textDim }}>{r.ld.tWinter !== null ? `${r.ld.tWinter}°C` : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: `2px solid ${C.accent}40`, fontWeight: 800 }}>
              <td colSpan={2} style={{ padding: "10px 8px", color: C.accent }}>TOTAL</td>
              <td style={{ padding: "8px", textAlign: "right", color: C.accent, fontFamily: "'JetBrains Mono', monospace" }}>{totals.surface}</td>
              <td></td><td></td>
              <td style={{ padding: "8px", textAlign: "right", color: C.coolHigh, fontFamily: "'JetBrains Mono', monospace" }}>{formatKW(totals.coolW)}</td>
              <td></td>
              <td style={{ padding: "8px", textAlign: "right", color: C.heatMed, fontFamily: "'JetBrains Mono', monospace" }}>{formatKW(totals.heatW)}</td>
              <td style={{ padding: "8px", textAlign: "right", color: C.coolMed, fontFamily: "'JetBrains Mono', monospace" }}>{totals.tons.toFixed(1)} TR</td>
              <td style={{ padding: "8px", textAlign: "right", color: C.success, fontFamily: "'JetBrains Mono', monospace" }}>{formatM3h(totals.airFlow)}</td>
              <td colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ─── EQUIPMENT RECOMMENDATIONS VIEW ──────────────────────────────────────────

function EquipmentView({ buildings, climate }) {
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: C.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones pour les recommandations.</p>;

  const cz = CLIMATE_ZONES.find(c => c.id === climate) || CLIMATE_ZONES[0];

  const groups = {};
  allZones.forEach(z => {
    const mx = HVAC_MATRIX[z.type] || {};
    const ld = LOAD_DATA[z.type] || {};
    const totalSurface = z.surface * z.floors;
    const volume = totalSurface * z.height;
    const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
    const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;
    const coolW = ld.coolWm2 * totalSurface * coolFactor;
    const heatW = ld.heatWm2 * totalSurface * heatFactor;

    const key = z.type;
    if (!groups[key]) groups[key] = { type: z.type, mx, zones: [], totalCool: 0, totalHeat: 0, totalSurface: 0 };
    groups[key].zones.push(z);
    groups[key].totalCool += coolW;
    groups[key].totalHeat += heatW;
    groups[key].totalSurface += totalSurface;
  });

  const equipRecommendations = (type, totalCool, totalHeat, totalSurface) => {
    const recs = [];
    const mx = HVAC_MATRIX[type] || {};

    if (mx.heating === "oui" || mx.heating === "option") {
      if (type === "atelier") {
        const qty = Math.max(1, Math.ceil(totalHeat / 30000));
        recs.push({ cat: "Chauffage", equip: "Aérothermes gaz/élec.", puissance: `${(totalHeat / 1000).toFixed(0)} kW total`, qty: `${qty} unité(s) de ~${Math.ceil(totalHeat / qty / 1000)} kW`, prio: "Haute" });
        if (totalSurface > 500) {
          recs.push({ cat: "Chauffage", equip: "Panneaux radiants IR (complément)", puissance: `alt. ou complément zones ponctuelles`, qty: "Selon postes de travail", prio: "Moyenne" });
        }
      } else {
        const coolKW = totalCool / 1000;
        const heatKW = totalHeat / 1000;
        if (coolKW > 0 && type !== "sanitaire") {
          recs.push({ cat: "Chauff./Clim.", equip: mx.coolingType || "PAC réversible", puissance: `Froid: ${coolKW.toFixed(1)} kW / Chaud: ${heatKW.toFixed(1)} kW`, qty: totalCool > 50000 ? "Système centralisé recommandé" : `${Math.max(1, Math.ceil(coolKW / 14))} unité(s)`, prio: "Haute" });
        } else {
          recs.push({ cat: "Chauffage", equip: mx.heatingType, puissance: `${heatKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 20))} radiateurs`, prio: "Haute" });
        }
      }
    }

    if (mx.heating === "hors-gel") {
      recs.push({ cat: "Hors-gel", equip: "Convecteurs électriques hors-gel", puissance: `${(totalHeat / 1000).toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 30))} convecteur(s)`, prio: "Basse" });
    }

    if ((mx.cooling === "oui" || mx.cooling === "précision") && !(mx.heating === "oui" && type !== "atelier" && type !== "sanitaire")) {
      const coolKW = totalCool / 1000;
      const tons = totalCool / 3517;
      if (mx.cooling === "précision") {
        recs.push({ cat: "Climatisation", equip: "Unité de précision (Uniflair / Schneider)", puissance: `${coolKW.toFixed(1)} kW froid / ${tons.toFixed(1)} TR`, qty: `${Math.max(2, Math.ceil(coolKW / 30))} unités (N+1)`, prio: "Critique" });
      } else if (coolKW > 100) {
        recs.push({ cat: "Climatisation", equip: "Groupe eau glacée (chiller)", puissance: `${coolKW.toFixed(1)} kW / ${tons.toFixed(1)} TR`, qty: "1 groupe + 1 secours", prio: "Haute" });
      } else {
        recs.push({ cat: "Climatisation", equip: mx.coolingType || "Splits DX", puissance: `${coolKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(coolKW / 7))} split(s)`, prio: "Haute" });
      }
    }

    if (mx.ventilation === "forcée" || mx.ventilation === "ECS/TVS") {
      const ld2 = LOAD_DATA[type] || {};
      const airFlow = totalSurface * (type === "atelier" ? 8 : 3) * ld2.airChanges / (ld2.airChanges || 5);
      recs.push({ cat: "Ventilation", equip: mx.ventType, puissance: `${Math.round(totalSurface * (type === "atelier" ? 8 : 3) * (ld2.airChanges || 5) / (ld2.airChanges || 5))} m³/h estimé`, qty: type === "atelier" ? "Extracteurs + CTA" : "CTA / VMC", prio: "Haute" });
    }

    return recs;
  };

  const prioColor = { Critique: C.danger, Haute: C.heatMed, Moyenne: C.warn, Basse: C.textDim };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {Object.values(groups).map(g => {
        const recs = equipRecommendations(g.type, g.totalCool, g.totalHeat, g.totalSurface);
        const zt = [...ZONE_TYPES.depot, ...ZONE_TYPES.station].find(z => z.id === g.type);
        return (
          <Card key={g.type} title={`${zt?.icon || "📦"} ${zt?.label || g.type}`}
            subtitle={`${g.zones.length} zone(s) — ${g.totalSurface} m² total`}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  {["Catégorie", "Équipement", "Puissance / Capacité", "Quantité", "Priorité"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "8px", color: C.textDim, fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recs.map((r, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${C.border}15` }}>
                    <td style={{ padding: "8px" }}><Badge color={r.cat.includes("Froid") || r.cat.includes("Clim") ? C.coolHigh : r.cat.includes("Vent") ? C.success : C.heatMed}>{r.cat}</Badge></td>
                    <td style={{ padding: "8px", color: C.white, fontWeight: 600 }}>{r.equip}</td>
                    <td style={{ padding: "8px", color: C.text, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{r.puissance}</td>
                    <td style={{ padding: "8px", color: C.text }}>{r.qty}</td>
                    <td style={{ padding: "8px" }}><Badge color={prioColor[r.prio]}>{r.prio}</Badge></td>
                  </tr>
                ))}
                {recs.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: 16, textAlign: "center", color: C.textMuted }}>Aucun équipement HVAC requis pour ce type de zone.</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}

// ─── SUMMARY VIEW ────────────────────────────────────────────────────────────

function SummaryView({ buildings, climate }) {
  const cz = CLIMATE_ZONES.find(c => c.id === climate) || CLIMATE_ZONES[0];
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: C.textDim, textAlign: "center", padding: 40 }}>Aucune donnée à récapituler.</p>;

  const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
  const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;

  const byBuilding = {};
  buildings.forEach(b => {
    let bCool = 0, bHeat = 0, bSurf = 0, bAir = 0;
    b.zones.forEach(z => {
      const ld = LOAD_DATA[z.type] || {};
      const ts = z.surface * z.floors;
      bCool += ld.coolWm2 * ts * coolFactor;
      bHeat += ld.heatWm2 * ts * heatFactor;
      bSurf += ts;
      bAir += ts * z.height * (ld.airChanges || 0);
    });
    byBuilding[b.name] = { cool: bCool, heat: bHeat, surface: bSurf, air: bAir, zones: b.zones.length };
  });

  const grand = Object.values(byBuilding).reduce((a, b) => ({
    cool: a.cool + b.cool, heat: a.heat + b.heat, surface: a.surface + b.surface, air: a.air + b.air, zones: a.zones + b.zones,
  }), { cool: 0, heat: 0, surface: 0, air: 0, zones: 0 });

  return (
    <div>
      <Card title="📊 Récapitulatif Global" subtitle={`Zone climatique: ${cz.label} — T° ext. hiver: ${cz.tExtHiver}°C / T° ext. été: ${cz.tExtEte}°C`}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 24 }}>
          {[
            { l: "Bâtiments", v: buildings.length, u: "", c: C.accent },
            { l: "Zones totales", v: grand.zones, u: "", c: C.accent },
            { l: "Surface totale", v: grand.surface.toLocaleString(), u: "m²", c: C.text },
            { l: "Puiss. Froid", v: (grand.cool / 1000).toFixed(0), u: "kW", c: C.coolHigh },
            { l: "Puiss. Chaud", v: (grand.heat / 1000).toFixed(0), u: "kW", c: C.heatMed },
            { l: "Tonnage Froid", v: (grand.cool / 3517).toFixed(1), u: "TR", c: C.coolMed },
            { l: "Débit air", v: Math.round(grand.air).toLocaleString(), u: "m³/h", c: C.success },
          ].map(k => (
            <div key={k.l} style={{ padding: 14, borderRadius: 6, background: `${k.c}08`, border: `1px solid ${k.c}25`, textAlign: "center" }}>
              <div style={{ fontSize: 10, color: C.textDim, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>{k.l}</div>
              <span style={{ fontSize: 26, fontWeight: 800, color: k.c, fontFamily: "'JetBrains Mono', monospace" }}>{k.v}</span>
              <span style={{ fontSize: 12, color: C.textDim, marginLeft: 4 }}>{k.u}</span>
            </div>
          ))}
        </div>

        <h4 style={{ color: C.white, fontSize: 14, margin: "20px 0 12px" }}>Détail par bâtiment</h4>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${C.border}` }}>
              {["Bâtiment", "Zones", "Surface (m²)", "Froid (kW)", "Chaud (kW)", "Tonnage (TR)", "Débit air (m³/h)"].map(h => (
                <th key={h} style={{ textAlign: h === "Bâtiment" ? "left" : "right", padding: "8px", color: C.textDim, fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(byBuilding).map(([name, d]) => (
              <tr key={name} style={{ borderBottom: `1px solid ${C.border}20` }}>
                <td style={{ padding: "8px", color: C.white, fontWeight: 600 }}>{name}</td>
                <td style={{ padding: "8px", textAlign: "right", color: C.text }}>{d.zones}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.text }}>{d.surface}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.coolHigh }}>{(d.cool / 1000).toFixed(1)}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.heatMed }}>{(d.heat / 1000).toFixed(1)}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.coolMed }}>{(d.cool / 3517).toFixed(1)}</td>
                <td style={{ padding: "8px", textAlign: "right", fontFamily: "'JetBrains Mono', monospace", color: C.success }}>{Math.round(d.air).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="📐 Hypothèses de calcul" style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, color: C.textDim, lineHeight: 1.8 }}>
          <p style={{ margin: "0 0 8px" }}>Les charges thermiques sont estimées par des <strong style={{ color: C.text }}>règles empiriques (W/m²)</strong> calibrées par type d'espace, conformes aux ordres de grandeur ASHRAE et aux pratiques industrielles ferroviaires.</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {["Type", "Froid (W/m²)", "Chaud (W/m²)", "Renouv. air (vol/h)", "T° été", "T° hiver"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: C.textDim, fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(LOAD_DATA).map(([k, v]) => {
                const zt = [...ZONE_TYPES.depot, ...ZONE_TYPES.station].find(z => z.id === k);
                return (
                  <tr key={k} style={{ borderBottom: `1px solid ${C.border}10` }}>
                    <td style={{ padding: "5px 8px", color: C.text }}>{zt?.icon} {zt?.label || k}</td>
                    <td style={{ padding: "5px 8px", color: v.coolWm2 ? C.coolHigh : C.textMuted }}>{v.coolWm2 || "—"}</td>
                    <td style={{ padding: "5px 8px", color: v.heatWm2 ? C.heatMed : C.textMuted }}>{v.heatWm2 || "—"}</td>
                    <td style={{ padding: "5px 8px", color: C.text }}>{v.airChanges || "—"}</td>
                    <td style={{ padding: "5px 8px", color: C.textDim }}>{v.tSummer ? `${v.tSummer}°C` : "—"}</td>
                    <td style={{ padding: "5px 8px", color: C.textDim }}>{v.tWinter !== null ? `${v.tWinter}°C` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p style={{ margin: "12px 0 0", fontStyle: "italic" }}>
            Facteurs d'ajustement climatique appliqués — Hiver: ×{heatFactor.toFixed(2)} / Été: ×{coolFactor.toFixed(2)} pour {cz.label}
          </p>
        </div>
      </Card>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────

export default function MEPSimulator() {
  const [activeModule, setActiveModule] = useState("hvac");
  const [activeTab, setActiveTab] = useState("config_depot");
  const [climate, setClimate] = useState("paris");
  const [customClimate, setCustomClimate] = useState({ tExtHiver: 0, tExtEte: 35, hr: 50 });

  const [depotBuildings, setDepotBuildings] = useState([
    {
      id: uid(), name: "Bâtiment A — Ateliers", totalSurface: 3000,
      zones: [
        { id: uid(), type: "atelier", name: "Atelier Principal", surface: 2000, height: 10, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 30 },
        { id: uid(), type: "magasin", name: "Magasin Pièces", surface: 500, height: 6, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 3 },
        { id: uid(), type: "local_tech", name: "Local TGBT", surface: 80, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      ],
    },
    {
      id: uid(), name: "Bâtiment B — Administration", totalSurface: 1200,
      zones: [
        { id: uid(), type: "bureau", name: "Bureaux RDC", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
        { id: uid(), type: "bureau", name: "Bureaux R+1", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
        { id: uid(), type: "pcc", name: "PCC", surface: 200, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 12 },
        { id: uid(), type: "salle_reunion", name: "Salles de réunion", surface: 120, height: 3, floors: 1, officesPerFloor: 3, officeSurface: 40, occupants: 30 },
        { id: uid(), type: "sanitaire", name: "Sanitaires & Vestiaires", surface: 100, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      ],
    },
  ]);

  const [stationBuildings, setStationBuildings] = useState([
    {
      id: uid(), name: "Station Type — Souterraine", totalSurface: 2500,
      zones: [
        { id: uid(), type: "quai_sout", name: "Quais", surface: 800, height: 5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 200 },
        { id: uid(), type: "hall", name: "Hall voyageurs", surface: 400, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 150 },
        { id: uid(), type: "local_tech_st", name: "Local technique signalisation", surface: 60, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
        { id: uid(), type: "local_telecom", name: "Local télécom", surface: 30, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
        { id: uid(), type: "pcl", name: "PCL Station", surface: 25, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
        { id: uid(), type: "billetterie", name: "Guichet", surface: 20, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
      ],
    },
  ]);

  const addBuilding = (setter, category) => {
    const defZone = ZONE_TYPES[category][0];
    setter(prev => [...prev, {
      id: uid(), name: `Nouveau bâtiment ${category}`, totalSurface: 500,
      zones: [{ id: uid(), type: defZone.id, name: "", surface: 200, height: category === "depot" ? 8 : 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 5 }],
    }]);
  };

  const allBuildings = [...depotBuildings, ...stationBuildings];

  const TABS = [
    { id: "config_depot", label: "Dépôt", icon: "🏭" },
    { id: "config_station", label: "Station", icon: "🚇" },
    { id: "matrix", label: "Matrice HVAC", icon: "📋" },
    { id: "dimensioning", label: "Dimensionnement", icon: "📐" },
    { id: "equipment", label: "Équipements", icon: "⚙️" },
    { id: "summary", label: "Récapitulatif", icon: "📊" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: C.bg, color: C.text,
      fontFamily: "'Segoe UI', 'SF Pro Display', -apple-system, sans-serif",
    }}>
      {/* HEADER */}
      <div style={{
        background: `linear-gradient(135deg, ${C.bgCard} 0%, ${C.frost} 100%)`,
        borderBottom: `1px solid ${C.border}`,
        padding: "16px 24px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 28 }}>🚆</span>
            <div>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.white, letterSpacing: "-0.02em" }}>
                MEP Railway Simulator
              </h1>
              <span style={{ fontSize: 11, color: C.textDim }}>Maintenance Équipements — Dépôt / Station / Tunnel</span>
            </div>
          </div>
          <div style={{ flex: 1 }} />
          {/* Module selector */}
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {MEP_MODULES.map(m => (
              <button key={m.id}
                onClick={() => m.active && setActiveModule(m.id)}
                style={{
                  padding: "6px 12px", borderRadius: 4, border: `1px solid ${m.active ? (activeModule === m.id ? C.accent : C.border) : C.border + "40"}`,
                  background: activeModule === m.id ? C.accentGlow : "transparent",
                  color: m.active ? (activeModule === m.id ? C.accent : C.text) : C.textMuted,
                  fontSize: 11, fontWeight: 600, cursor: m.active ? "pointer" : "not-allowed",
                  opacity: m.active ? 1 : 0.4, fontFamily: "inherit",
                  transition: "all 0.15s",
                }}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CLIMATE SELECTOR BAR */}
      <div style={{
        padding: "10px 24px", background: C.bgCard, borderBottom: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
      }}>
        <span style={{ fontSize: 12, color: C.textDim, fontWeight: 600 }}>🌍 Zone climatique :</span>
        <select value={climate} onChange={e => setClimate(e.target.value)}
          style={{
            padding: "5px 10px", borderRadius: 4, border: `1px solid ${C.border}`,
            background: C.bgInput, color: C.text, fontSize: 12, fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {CLIMATE_ZONES.map(c => (
            <option key={c.id} value={c.id}>{c.label} (Hiver: {c.tExtHiver}°C / Été: {c.tExtEte}°C)</option>
          ))}
        </select>
        {climate !== "custom" && (() => {
          const cz = CLIMATE_ZONES.find(c => c.id === climate);
          return (
            <div style={{ display: "flex", gap: 12, fontSize: 11 }}>
              <Badge color={C.coolHigh}>T° ext. hiver: {cz.tExtHiver}°C</Badge>
              <Badge color={C.heatMed}>T° ext. été: {cz.tExtEte}°C</Badge>
              <Badge color={C.success}>HR: {cz.hr}%</Badge>
            </div>
          );
        })()}
      </div>

      {/* TABS */}
      <div style={{ padding: "0 24px", background: C.bgCard }}>
        <TabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      </div>

      {/* CONTENT */}
      <div style={{ padding: "20px 24px", maxWidth: 1400, margin: "0 auto" }}>
        {activeTab === "config_depot" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, color: C.white }}>🏭 Configuration Dépôt de Maintenance</h2>
              <Btn onClick={() => addBuilding(setDepotBuildings, "depot")}>+ Ajouter bâtiment</Btn>
            </div>
            {depotBuildings.map((b, i) => (
              <BuildingForm key={b.id} building={b} category="depot"
                onChange={nb => { const nbs = [...depotBuildings]; nbs[i] = nb; setDepotBuildings(nbs); }}
                onDelete={() => setDepotBuildings(depotBuildings.filter((_, j) => j !== i))} />
            ))}
            {depotBuildings.length === 0 && (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <p style={{ color: C.textDim }}>Aucun bâtiment de dépôt configuré.</p>
                <Btn onClick={() => addBuilding(setDepotBuildings, "depot")}>+ Ajouter un bâtiment</Btn>
              </Card>
            )}
          </div>
        )}

        {activeTab === "config_station" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, color: C.white }}>🚇 Configuration Stations</h2>
              <Btn onClick={() => addBuilding(setStationBuildings, "station")}>+ Ajouter station</Btn>
            </div>
            {stationBuildings.map((b, i) => (
              <BuildingForm key={b.id} building={b} category="station"
                onChange={nb => { const nbs = [...stationBuildings]; nbs[i] = nb; setStationBuildings(nbs); }}
                onDelete={() => setStationBuildings(stationBuildings.filter((_, j) => j !== i))} />
            ))}
            {stationBuildings.length === 0 && (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <p style={{ color: C.textDim }}>Aucune station configurée.</p>
                <Btn onClick={() => addBuilding(setStationBuildings, "station")}>+ Ajouter une station</Btn>
              </Card>
            )}
          </div>
        )}

        {activeTab === "matrix" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 16, color: C.white }}>📋 Matrice HVAC — Chauffage / Climatisation / Ventilation</h2>
            <Card subtitle="Détermination automatique des besoins HVAC par type de zone selon les pratiques industrielles ferroviaires.">
              <HVACMatrixView buildings={allBuildings} />
            </Card>
          </div>
        )}

        {activeTab === "dimensioning" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 16, color: C.white }}>📐 Dimensionnement des Charges Thermiques</h2>
            <DimensioningView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "equipment" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 16, color: C.white }}>⚙️ Recommandations Équipements HVAC</h2>
            <EquipmentView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "summary" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 16, color: C.white }}>📊 Récapitulatif Global</h2>
            <SummaryView buildings={allBuildings} climate={climate} />
          </div>
        )}
      </div>

      {/* FOOTER */}
      <div style={{
        padding: "12px 24px", borderTop: `1px solid ${C.border}`, background: C.bgCard,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        fontSize: 11, color: C.textMuted, marginTop: 40,
      }}>
        <span>MEP Railway Simulator v1.0 — Module HVAC</span>
        <span>Charges thermiques estimées par règles empiriques (W/m²) • ASHRAE / EN standards</span>
      </div>
    </div>
  );
}
