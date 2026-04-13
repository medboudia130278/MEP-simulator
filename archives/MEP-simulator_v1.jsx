import { useState } from "react";

/* ═══════════════════════════════════════════════════════════════════════════
   MEP RAILWAY SIMULATOR v1.5
   Original v1 organization + Kinetic Blueprint color system
   ═══════════════════════════════════════════════════════════════════════════ */

// ─── DESIGN TOKENS ───────────────────────────────────────────────────────────

const T = {
  void: "#0a0e17",
  surfDim: "#0f131c",
  surfLow: "#171b24",
  surfContainer: "#1c1f29",
  surfHigh: "#252930",
  surfHighest: "#2e323b",
  surfBright: "#353943",
  // Functional
  cyan: "#38bdf8",
  cyanDim: "#0c4a6e",
  cyanGlow: "rgba(56,189,248,0.10)",
  cyanText: "#8ed5ff",
  amber: "#ffb95f",
  amberDim: "#78350f",
  amberGlow: "rgba(255,185,95,0.10)",
  red: "#f87171",
  redGlow: "rgba(248,113,113,0.08)",
  green: "#4ade80",
  greenDim: "#064e3b",
  greenGlow: "rgba(74,222,128,0.10)",
  // Text
  text: "#dfe2ef",
  textDim: "#8b95a5",
  textMuted: "#525c6b",
  white: "#eef1f8",
  // Borders — ghost only
  ghost: "rgba(62,72,79,0.18)",
  ghostLight: "rgba(62,72,79,0.08)",
  // Gradients
  gradCyan: "linear-gradient(135deg, #38bdf8 0%, #00668a 100%)",
};

const uid = () => Math.random().toString(36).slice(2, 9);
const fmtKW = (w) => w === 0 ? "—" : w < 1000 ? `${Math.round(w)} W` : `${(w / 1000).toFixed(1)} kW`;
const fmtM3 = (v) => v === 0 ? "—" : `${Math.round(v).toLocaleString()} m³/h`;

// ─── DATA ────────────────────────────────────────────────────────────────────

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
  atelier:       { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Aérothermes / Radiants IR", coolingType: "—", ventType: "Extraction mécanique + air neuf" },
  bureau:        { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC / Chaudière + radiateurs", coolingType: "Splits / VRV-VRF", ventType: "VMC double flux" },
  pcc:           { heating: "oui", cooling: "précision", ventilation: "forcée", heatingType: "PAC réversible", coolingType: "Clim. précision (Uniflair)", ventType: "CTA avec filtration" },
  local_tech:    { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Splits / DX précision", ventType: "Ventilation forcée" },
  magasin:       { heating: "hors-gel", cooling: "non", ventilation: "naturelle", heatingType: "Convecteurs hors-gel", coolingType: "—", ventType: "Naturelle / grilles" },
  sanitaire:     { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Radiateurs sèche-serviettes", coolingType: "—", ventType: "VMC extraction" },
  salle_reunion: { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC / Radiateurs", coolingType: "Splits / Cassettes", ventType: "VMC double flux" },
  quai_sout:     { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS (désenfumage)" },
  quai_aerien:   { heating: "option", cooling: "non", ventilation: "naturelle", heatingType: "Radiants (option)", coolingType: "—", ventType: "Naturelle" },
  hall:          { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS" },
  local_tech_st: { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Chiller eau glacée / Splits", ventType: "Ventilation forcée 24/7" },
  pcl:           { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "PAC réversible", coolingType: "Clim. précision", ventType: "CTA avec filtration" },
  billetterie:   { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Splits réversibles", coolingType: "Splits", ventType: "VMC" },
  local_telecom: { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Convecteurs hors-gel", coolingType: "Splits DX", ventType: "Ventilation forcée" },
};

const LOAD_DATA = {
  atelier:       { coolWm2: 0, heatWm2: 40, airChanges: 10, tSummer: null, tWinter: 16 },
  bureau:        { coolWm2: 100, heatWm2: 70, airChanges: 5, tSummer: 24, tWinter: 20 },
  pcc:           { coolWm2: 250, heatWm2: 60, airChanges: 8, tSummer: 22, tWinter: 20 },
  local_tech:    { coolWm2: 350, heatWm2: 15, airChanges: 15, tSummer: 25, tWinter: 5 },
  magasin:       { coolWm2: 0, heatWm2: 15, airChanges: 1.5, tSummer: null, tWinter: 5 },
  sanitaire:     { coolWm2: 0, heatWm2: 80, airChanges: 10, tSummer: null, tWinter: 20 },
  salle_reunion: { coolWm2: 120, heatWm2: 70, airChanges: 6, tSummer: 24, tWinter: 20 },
  quai_sout:     { coolWm2: 0, heatWm2: 0, airChanges: 0, tSummer: null, tWinter: null },
  quai_aerien:   { coolWm2: 0, heatWm2: 20, airChanges: 0, tSummer: null, tWinter: 12 },
  hall:          { coolWm2: 0, heatWm2: 0, airChanges: 0, tSummer: null, tWinter: null },
  local_tech_st: { coolWm2: 300, heatWm2: 15, airChanges: 12, tSummer: 25, tWinter: 5 },
  pcl:           { coolWm2: 200, heatWm2: 60, airChanges: 8, tSummer: 22, tWinter: 20 },
  billetterie:   { coolWm2: 90, heatWm2: 70, airChanges: 5, tSummer: 24, tWinter: 20 },
  local_telecom: { coolWm2: 250, heatWm2: 15, airChanges: 10, tSummer: 25, tWinter: 5 },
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

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function Badge({ children, color = T.cyan, bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 9px", borderRadius: 3, fontSize: 10, fontWeight: 700,
      letterSpacing: "0.06em", textTransform: "uppercase",
      color, background: bg || `${color}15`,
      fontFamily: "'JetBrains Mono', monospace",
    }}>{children}</span>
  );
}

function StatusBadge({ value }) {
  const map = {
    oui:        { color: T.green, bg: T.greenGlow, label: "OUI" },
    non:        { color: T.textMuted, bg: T.surfHigh, label: "NON" },
    "hors-gel": { color: T.amber, bg: T.amberGlow, label: "HORS-GEL" },
    "précision":{ color: T.cyan, bg: T.cyanGlow, label: "PRÉCISION" },
    option:     { color: T.amber, bg: T.amberGlow, label: "OPTION" },
    "forcée":   { color: T.cyanText, bg: T.cyanGlow, label: "FORCÉE" },
    naturelle:  { color: T.textDim, bg: T.surfHigh, label: "NATURELLE" },
    "ECS/TVS":  { color: "#fb923c", bg: "rgba(251,146,60,0.10)", label: "ECS / TVS" },
  };
  const m = map[value] || { color: T.textDim, bg: T.surfHigh, label: value };
  return <Badge color={m.color} bg={m.bg}>{m.label}</Badge>;
}

function Input({ label, value, onChange, type = "number", unit, min, max, step, placeholder, style: sx }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: T.textDim, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.04em", ...sx }}>
      <span>{label}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <input type={type} value={value} onChange={e => onChange(type === "number" ? +e.target.value : e.target.value)}
          min={min} max={max} step={step || 1} placeholder={placeholder}
          style={{
            flex: 1, padding: "7px 10px", borderRadius: 4,
            background: T.void, color: T.text, fontSize: 13,
            fontFamily: "'JetBrains Mono', monospace",
            outline: "none", width: "100%", minWidth: 0,
            border: `1px solid ${T.ghost}`,
          }} />
        {unit && <span style={{ fontSize: 10, color: T.textMuted, whiteSpace: "nowrap", fontFamily: "'JetBrains Mono', monospace" }}>{unit}</span>}
      </div>
    </label>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, color: T.textDim, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.04em" }}>
      <span>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{
          padding: "7px 10px", borderRadius: 4, background: T.void, color: T.text, fontSize: 13,
          outline: "none", fontFamily: "'JetBrains Mono', monospace",
          border: `1px solid ${T.ghost}`,
        }}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Btn({ children, onClick, variant = "primary", disabled, small, style: sx }) {
  const styles = {
    primary: { background: T.gradCyan, color: "#00354a", border: "none", boxShadow: `0 0 16px ${T.cyanGlow}` },
    secondary: { background: "transparent", color: T.cyanText, border: `1px solid ${T.cyan}30` },
    danger: { background: T.redGlow, color: T.red, border: `1px solid ${T.red}20` },
    ghost: { background: "transparent", color: T.textDim, border: "none" },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: small ? "5px 12px" : "8px 18px", borderRadius: 4,
      fontSize: small ? 11 : 13, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer",
      display: "inline-flex", alignItems: "center", gap: 6, transition: "all 0.15s",
      opacity: disabled ? 0.4 : 1, fontFamily: "'Space Grotesk', sans-serif",
      letterSpacing: "0.04em", ...styles[variant], ...sx,
    }}>{children}</button>
  );
}

function Card({ children, title, subtitle, actions, accent, style: sx }) {
  return (
    <div style={{
      background: T.surfLow, borderRadius: 8, padding: 20,
      borderLeft: accent ? `3px solid ${accent}` : "none",
      ...sx,
    }}>
      {(title || actions) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: subtitle ? 4 : 16 }}>
          {title && <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: T.white, letterSpacing: "-0.01em" }}>{title}</h3>}
          {actions && <div style={{ display: "flex", gap: 6 }}>{actions}</div>}
        </div>
      )}
      {subtitle && <p style={{ margin: "0 0 16px", fontSize: 11, color: T.textDim }}>{subtitle}</p>}
      {children}
    </div>
  );
}

function TabBar({ tabs, active, onChange }) {
  return (
    <div style={{ display: "flex", gap: 2, borderBottom: `1px solid ${T.ghost}`, overflowX: "auto", paddingBottom: 0 }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          style={{
            padding: "10px 18px", border: "none",
            borderBottom: `2px solid ${active === t.id ? T.cyan : "transparent"}`,
            background: active === t.id ? T.cyanGlow : "transparent",
            color: active === t.id ? T.cyan : T.textDim,
            fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
            transition: "all 0.15s", marginBottom: -1,
            fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.03em",
          }}
        >{t.icon} {t.label}</button>
      ))}
    </div>
  );
}

// ─── ZONE & BUILDING FORMS (same structure as v1) ────────────────────────────

function ZoneForm({ zone, onChange, onDelete, zoneTypes }) {
  const zt = zoneTypes.find(z => z.id === zone.type) || zoneTypes[0];
  return (
    <div style={{ padding: 14, borderRadius: 6, background: T.surfHigh, marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: T.white }}>{zt.icon} {zone.name || zt.label}</span>
        <Btn variant="danger" small onClick={onDelete}>✕ Supprimer</Btn>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
        <Input label="Nom de la zone" type="text" value={zone.name} onChange={v => onChange({ ...zone, name: v })} placeholder={zt.label} />
        <Select label="Type" value={zone.type} onChange={v => onChange({ ...zone, type: v })}
          options={zoneTypes.map(z => ({ value: z.id, label: `${z.icon} ${z.label}` }))} />
        <Input label="Surface" value={zone.surface} onChange={v => onChange({ ...zone, surface: v })} unit="m²" min={1} />
        <Input label="Hauteur" value={zone.height} onChange={v => onChange({ ...zone, height: v })} unit="m" min={2} max={30} step={0.5} />
        <Input label="Étages" value={zone.floors} onChange={v => onChange({ ...zone, floors: v })} min={1} max={20} />
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Bureaux/étage" value={zone.officesPerFloor} onChange={v => onChange({ ...zone, officesPerFloor: v })} min={0} />
        )}
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Surf. bureau" value={zone.officeSurface} onChange={v => onChange({ ...zone, officeSurface: v })} unit="m²" min={5} />
        )}
        <Input label="Occupants" value={zone.occupants} onChange={v => onChange({ ...zone, occupants: v })} min={0} />
      </div>
    </div>
  );
}

function BuildingForm({ building, onChange, onDelete, category }) {
  const zoneTypes = ZONE_TYPES[category];
  const addZone = () => {
    const def = zoneTypes[0];
    onChange({ ...building, zones: [...building.zones, {
      id: uid(), type: def.id, name: "", surface: 100, height: category === "depot" ? 8 : 4,
      floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 5,
    }]});
  };
  const updateZone = (idx, z) => { const nz = [...building.zones]; nz[idx] = z; onChange({ ...building, zones: nz }); };
  const deleteZone = (idx) => onChange({ ...building, zones: building.zones.filter((_, i) => i !== idx) });

  return (
    <Card title={`🏗️ ${building.name || "Bâtiment sans nom"}`}
      accent={category === "depot" ? T.cyan : T.amber}
      actions={<Btn variant="danger" small onClick={onDelete}>Supprimer bâtiment</Btn>}
      style={{ marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <Input label="Nom du bâtiment" type="text" value={building.name} onChange={v => onChange({ ...building, name: v })} placeholder="Ex: Bâtiment A" />
        <Input label="Surface totale" value={building.totalSurface} onChange={v => onChange({ ...building, totalSurface: v })} unit="m²" min={0} />
      </div>
      <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: T.textDim, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.06em", textTransform: "uppercase" }}>Zones ({building.zones.length})</span>
        <Btn variant="secondary" small onClick={addZone}>+ Ajouter zone</Btn>
      </div>
      {building.zones.map((z, i) => (
        <ZoneForm key={z.id} zone={z} zoneTypes={zoneTypes}
          onChange={zn => updateZone(i, zn)} onDelete={() => deleteZone(i)} />
      ))}
    </Card>
  );
}

// ─── MATRIX VIEW ─────────────────────────────────────────────────────────────

function HVACMatrixView({ buildings }) {
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones pour voir la matrice HVAC.</p>;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
        <thead>
          <tr>
            {["Bâtiment", "Zone", "Type", "Surface", "Chauffage", "Climatisation", "Ventilation", "Équip. Chaud", "Équip. Froid", "Ventilation Type"].map(h => (
              <th key={h} style={{ textAlign: "left", padding: "10px 8px", color: T.textMuted, fontWeight: 600, whiteSpace: "nowrap", borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk', sans-serif", fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {allZones.map((z, i) => {
            const mx = HVAC_MATRIX[z.type] || {};
            return (
              <tr key={z.id + i} style={{ borderBottom: `1px solid ${T.ghostLight}` }}>
                <td style={{ padding: "8px", color: T.textDim }}>{z.building}</td>
                <td style={{ padding: "8px", color: T.white, fontWeight: 600 }}>{z.name || z.type}</td>
                <td style={{ padding: "8px" }}><Badge>{z.type}</Badge></td>
                <td style={{ padding: "8px", color: T.text, fontFamily: "'JetBrains Mono', monospace" }}>{z.surface * z.floors} m²</td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.heating} /></td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.cooling} /></td>
                <td style={{ padding: "8px" }}><StatusBadge value={mx.ventilation} /></td>
                <td style={{ padding: "8px", color: T.textDim, fontSize: 10 }}>{mx.heatingType}</td>
                <td style={{ padding: "8px", color: T.textDim, fontSize: 10 }}>{mx.coolingType}</td>
                <td style={{ padding: "8px", color: T.textDim, fontSize: 10 }}>{mx.ventType}</td>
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
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones pour le dimensionnement.</p>;

  const cz = CLIMATE_ZONES.find(c => c.id === climate) || CLIMATE_ZONES[0];
  const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
  const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;

  const results = allZones.map(z => {
    const ld = LOAD_DATA[z.type] || {};
    const totalSurface = z.surface * z.floors;
    const volume = totalSurface * z.height;
    const adjCoolW = ld.coolWm2 * totalSurface * coolFactor;
    const adjHeatW = ld.heatWm2 * totalSurface * heatFactor;
    const airFlow = volume * ld.airChanges;
    const tons = adjCoolW > 0 ? adjCoolW / 3517 : 0;
    return { ...z, totalSurface, volume, coolW: adjCoolW, heatW: adjHeatW, airFlow, tons, ld };
  });

  const totals = results.reduce((acc, r) => ({
    surface: acc.surface + r.totalSurface, coolW: acc.coolW + r.coolW, heatW: acc.heatW + r.heatW,
    airFlow: acc.airFlow + r.airFlow, tons: acc.tons + r.tons,
  }), { surface: 0, coolW: 0, heatW: 0, airFlow: 0, tons: 0 });

  return (
    <div>
      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10, marginBottom: 24 }}>
        {[
          { label: "Surface totale", value: `${totals.surface.toLocaleString()} m²`, color: T.cyan },
          { label: "Puiss. Froid", value: fmtKW(totals.coolW), color: T.cyanText },
          { label: "Puiss. Chaud", value: fmtKW(totals.heatW), color: T.amber },
          { label: "Tonnage Froid", value: `${totals.tons.toFixed(1)} TR`, color: T.cyan },
          { label: "Débit air total", value: fmtM3(totals.airFlow), color: T.green },
        ].map(k => (
          <div key={k.label} style={{
            padding: 16, borderRadius: 6, borderLeft: `3px solid ${k.color}`,
            background: T.surfLow, textAlign: "center",
          }}>
            <div style={{ fontSize: 10, color: T.textMuted, marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "'Space Grotesk', sans-serif" }}>{k.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: k.color, fontFamily: "'JetBrains Mono', monospace" }}>{k.value}</div>
          </div>
        ))}
      </div>
      {/* Table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
          <thead>
            <tr>
              {["Bâtiment", "Zone", "Surface", "Volume", "W/m² froid", "Puiss. Froid", "W/m² chaud", "Puiss. Chaud", "TR", "Débit air", "T° été", "T° hiver"].map(h => (
                <th key={h} style={{ textAlign: ["Bâtiment", "Zone"].includes(h) ? "left" : "right", padding: "10px 6px", color: T.textMuted, fontWeight: 600, whiteSpace: "nowrap", borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={r.id + i} style={{ borderBottom: `1px solid ${T.ghostLight}` }}>
                <td style={{ padding: "8px 6px", color: T.textDim }}>{r.building}</td>
                <td style={{ padding: "8px 6px", color: T.white, fontWeight: 600 }}>{r.name || r.type}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.text }}>{r.totalSurface}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.textDim }}>{Math.round(r.volume)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: r.ld.coolWm2 > 0 ? T.cyanText : T.textMuted }}>{r.ld.coolWm2 || "—"}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: r.coolW > 0 ? T.cyanText : T.textMuted, fontWeight: 700 }}>{fmtKW(r.coolW)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: r.ld.heatWm2 > 0 ? T.amber : T.textMuted }}>{r.ld.heatWm2 || "—"}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: r.heatW > 0 ? T.amber : T.textMuted, fontWeight: 700 }}>{fmtKW(r.heatW)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: r.tons > 0 ? T.cyan : T.textMuted }}>{r.tons > 0 ? r.tons.toFixed(1) : "—"}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: r.airFlow > 0 ? T.green : T.textMuted }}>{fmtM3(r.airFlow)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: T.textDim }}>{r.ld.tSummer ? `${r.ld.tSummer}°C` : "—"}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: T.textDim }}>{r.ld.tWinter !== null ? `${r.ld.tWinter}°C` : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: `2px solid ${T.cyan}30`, fontWeight: 800 }}>
              <td colSpan={2} style={{ padding: "10px 6px", color: T.cyan, fontFamily: "'Space Grotesk'", letterSpacing: "0.06em", textTransform: "uppercase", fontSize: 11 }}>TOTAL</td>
              <td style={{ padding: "8px 6px", textAlign: "right", color: T.cyan, fontFamily: "'JetBrains Mono'" }}>{totals.surface}</td>
              <td /><td />
              <td style={{ padding: "8px 6px", textAlign: "right", color: T.cyanText, fontFamily: "'JetBrains Mono'" }}>{fmtKW(totals.coolW)}</td>
              <td />
              <td style={{ padding: "8px 6px", textAlign: "right", color: T.amber, fontFamily: "'JetBrains Mono'" }}>{fmtKW(totals.heatW)}</td>
              <td style={{ padding: "8px 6px", textAlign: "right", color: T.cyan, fontFamily: "'JetBrains Mono'" }}>{totals.tons.toFixed(1)} TR</td>
              <td style={{ padding: "8px 6px", textAlign: "right", color: T.green, fontFamily: "'JetBrains Mono'" }}>{fmtM3(totals.airFlow)}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ─── EQUIPMENT VIEW ──────────────────────────────────────────────────────────

function EquipmentView({ buildings, climate }) {
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Ajoutez des bâtiments et zones.</p>;
  const cz = CLIMATE_ZONES.find(c => c.id === climate) || CLIMATE_ZONES[0];
  const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
  const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;

  const groups = {};
  allZones.forEach(z => {
    const ld = LOAD_DATA[z.type] || {};
    const ts = z.surface * z.floors;
    const k = z.type;
    if (!groups[k]) groups[k] = { type: k, mx: HVAC_MATRIX[z.type] || {}, zones: [], totalCool: 0, totalHeat: 0, totalSurface: 0 };
    groups[k].zones.push(z);
    groups[k].totalCool += ld.coolWm2 * ts * coolFactor;
    groups[k].totalHeat += ld.heatWm2 * ts * heatFactor;
    groups[k].totalSurface += ts;
  });

  const equipRecs = (type, totalCool, totalHeat, totalSurface) => {
    const recs = [];
    const mx = HVAC_MATRIX[type] || {};
    if (mx.heating === "oui" || mx.heating === "option") {
      if (type === "atelier") {
        const qty = Math.max(1, Math.ceil(totalHeat / 30000));
        recs.push({ cat: "Chauffage", equip: "Aérothermes gaz/élec.", puissance: `${(totalHeat / 1000).toFixed(0)} kW total`, qty: `${qty} unité(s) de ~${Math.ceil(totalHeat / qty / 1000)} kW`, prio: "Haute" });
        if (totalSurface > 500) recs.push({ cat: "Chauffage", equip: "Panneaux radiants IR (complément)", puissance: "Zones ponctuelles", qty: "Selon postes de travail", prio: "Moyenne" });
      } else {
        const hKW = totalHeat / 1000, cKW = totalCool / 1000;
        if (cKW > 0 && type !== "sanitaire") {
          recs.push({ cat: "Chauff./Clim.", equip: mx.coolingType || "PAC réversible", puissance: `Froid: ${cKW.toFixed(1)} kW / Chaud: ${hKW.toFixed(1)} kW`, qty: totalCool > 50000 ? "Système centralisé" : `${Math.max(1, Math.ceil(cKW / 14))} unité(s)`, prio: "Haute" });
        } else {
          recs.push({ cat: "Chauffage", equip: mx.heatingType, puissance: `${hKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 20))} radiateurs`, prio: "Haute" });
        }
      }
    }
    if (mx.heating === "hors-gel") recs.push({ cat: "Hors-gel", equip: "Convecteurs hors-gel", puissance: `${(totalHeat / 1000).toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 30))} convecteur(s)`, prio: "Basse" });
    if ((mx.cooling === "oui" || mx.cooling === "précision") && !(mx.heating === "oui" && type !== "atelier" && type !== "sanitaire")) {
      const cKW = totalCool / 1000, tons = totalCool / 3517;
      if (mx.cooling === "précision") recs.push({ cat: "Climatisation", equip: "Unité de précision (Uniflair / Schneider)", puissance: `${cKW.toFixed(1)} kW / ${tons.toFixed(1)} TR`, qty: `${Math.max(2, Math.ceil(cKW / 30))} unités (N+1)`, prio: "Critique" });
      else if (cKW > 100) recs.push({ cat: "Climatisation", equip: "Groupe eau glacée (chiller)", puissance: `${cKW.toFixed(1)} kW / ${tons.toFixed(1)} TR`, qty: "1 groupe + 1 secours", prio: "Haute" });
      else recs.push({ cat: "Climatisation", equip: mx.coolingType || "Splits DX", puissance: `${cKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(cKW / 7))} split(s)`, prio: "Haute" });
    }
    if (mx.ventilation === "forcée" || mx.ventilation === "ECS/TVS") {
      recs.push({ cat: "Ventilation", equip: mx.ventType, puissance: "Selon volume", qty: type === "atelier" ? "Extracteurs + CTA" : "CTA / VMC", prio: "Haute" });
    }
    return recs;
  };

  const prioColor = { Critique: T.red, Haute: T.amber, Moyenne: T.cyanText, Basse: T.textDim };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {Object.values(groups).map(g => {
        const recs = equipRecs(g.type, g.totalCool, g.totalHeat, g.totalSurface);
        const zt = [...ZONE_TYPES.depot, ...ZONE_TYPES.station].find(z => z.id === g.type);
        return (
          <Card key={g.type} title={`${zt?.icon || "📦"} ${zt?.label || g.type}`}
            accent={g.totalCool > 0 ? T.cyan : T.amber}
            subtitle={`${g.zones.length} zone(s) — ${g.totalSurface} m² total`}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
              <thead>
                <tr>
                  {["Catégorie", "Équipement", "Puissance / Capacité", "Quantité", "Priorité"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "8px 6px", color: T.textMuted, fontWeight: 600, borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk'", fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recs.map((r, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${T.ghostLight}` }}>
                    <td style={{ padding: "8px 6px" }}><Badge color={r.cat.includes("Clim") || r.cat.includes("Froid") ? T.cyanText : r.cat.includes("Vent") ? T.green : T.amber}>{r.cat}</Badge></td>
                    <td style={{ padding: "8px 6px", color: T.white, fontWeight: 600 }}>{r.equip}</td>
                    <td style={{ padding: "8px 6px", color: T.text, fontFamily: "'JetBrains Mono'", fontSize: 10 }}>{r.puissance}</td>
                    <td style={{ padding: "8px 6px", color: T.text }}>{r.qty}</td>
                    <td style={{ padding: "8px 6px" }}><Badge color={prioColor[r.prio]}>{r.prio}</Badge></td>
                  </tr>
                ))}
                {recs.length === 0 && <tr><td colSpan={5} style={{ padding: 16, textAlign: "center", color: T.textMuted }}>Aucun équipement HVAC requis.</td></tr>}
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
  const heatFactor = cz.tExtHiver < -15 ? 1.3 : cz.tExtHiver < -5 ? 1.1 : cz.tExtHiver < 5 ? 1.0 : 0.8;
  const coolFactor = cz.tExtEte > 45 ? 1.4 : cz.tExtEte > 38 ? 1.2 : cz.tExtEte > 33 ? 1.0 : 0.85;
  const allZones = buildings.flatMap(b => b.zones.map(z => ({ ...z, building: b.name })));
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Aucune donnée.</p>;

  const byBuilding = {};
  buildings.forEach(b => {
    let bCool = 0, bHeat = 0, bSurf = 0, bAir = 0;
    b.zones.forEach(z => {
      const ld = LOAD_DATA[z.type] || {};
      const ts = z.surface * z.floors;
      bCool += ld.coolWm2 * ts * coolFactor; bHeat += ld.heatWm2 * ts * heatFactor;
      bSurf += ts; bAir += ts * z.height * (ld.airChanges || 0);
    });
    byBuilding[b.name] = { cool: bCool, heat: bHeat, surface: bSurf, air: bAir, zones: b.zones.length };
  });
  const grand = Object.values(byBuilding).reduce((a, b) => ({ cool: a.cool + b.cool, heat: a.heat + b.heat, surface: a.surface + b.surface, air: a.air + b.air, zones: a.zones + b.zones }), { cool: 0, heat: 0, surface: 0, air: 0, zones: 0 });

  return (
    <div>
      <Card title="📊 Récapitulatif Global" accent={T.cyan}
        subtitle={`Zone climatique: ${cz.label} — T° hiver: ${cz.tExtHiver}°C / T° été: ${cz.tExtEte}°C`}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 24 }}>
          {[
            { l: "Bâtiments", v: buildings.length, c: T.cyan },
            { l: "Zones", v: grand.zones, c: T.cyan },
            { l: "Surface", v: grand.surface.toLocaleString(), u: "m²", c: T.text },
            { l: "Puiss. Froid", v: (grand.cool / 1000).toFixed(0), u: "kW", c: T.cyanText },
            { l: "Puiss. Chaud", v: (grand.heat / 1000).toFixed(0), u: "kW", c: T.amber },
            { l: "Tonnage", v: (grand.cool / 3517).toFixed(1), u: "TR", c: T.cyan },
            { l: "Débit air", v: Math.round(grand.air).toLocaleString(), u: "m³/h", c: T.green },
          ].map(k => (
            <div key={k.l} style={{ padding: 14, borderRadius: 6, background: T.surfHigh, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4, fontFamily: "'Space Grotesk'" }}>{k.l}</div>
              <span style={{ fontSize: 24, fontWeight: 800, color: k.c, fontFamily: "'JetBrains Mono'" }}>{k.v}</span>
              {k.u && <span style={{ fontSize: 11, color: T.textDim, marginLeft: 4 }}>{k.u}</span>}
            </div>
          ))}
        </div>

        <h4 style={{ color: T.white, fontSize: 13, margin: "20px 0 12px", fontFamily: "'Space Grotesk'", letterSpacing: "0.04em", textTransform: "uppercase" }}>Détail par bâtiment</h4>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
          <thead>
            <tr>
              {["Bâtiment", "Zones", "Surface (m²)", "Froid (kW)", "Chaud (kW)", "TR", "Débit air"].map(h => (
                <th key={h} style={{ textAlign: h === "Bâtiment" ? "left" : "right", padding: "8px 6px", color: T.textMuted, fontWeight: 600, borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk'", fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(byBuilding).map(([name, d]) => (
              <tr key={name} style={{ borderBottom: `1px solid ${T.ghostLight}` }}>
                <td style={{ padding: "8px 6px", color: T.white, fontWeight: 600 }}>{name}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", color: T.text }}>{d.zones}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.text }}>{d.surface}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.cyanText }}>{(d.cool / 1000).toFixed(1)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.amber }}>{(d.heat / 1000).toFixed(1)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.cyan }}>{(d.cool / 3517).toFixed(1)}</td>
                <td style={{ padding: "8px 6px", textAlign: "right", fontFamily: "'JetBrains Mono'", color: T.green }}>{Math.round(d.air).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="📐 Hypothèses de calcul" accent={T.amber} style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, color: T.textDim, lineHeight: 1.8 }}>
          <p style={{ margin: "0 0 8px" }}>Charges thermiques estimées par <strong style={{ color: T.text }}>règles empiriques (W/m²)</strong> conformes aux ordres de grandeur ASHRAE.</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
            <thead>
              <tr>
                {["Type", "Froid W/m²", "Chaud W/m²", "Vol/h", "T° été", "T° hiver"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "6px 6px", color: T.textMuted, fontSize: 9, borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk'", letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(LOAD_DATA).map(([k, v]) => {
                const zt = [...ZONE_TYPES.depot, ...ZONE_TYPES.station].find(z => z.id === k);
                return (
                  <tr key={k} style={{ borderBottom: `1px solid ${T.ghostLight}` }}>
                    <td style={{ padding: "5px 6px", color: T.text, fontSize: 11 }}>{zt?.icon} {zt?.label || k}</td>
                    <td style={{ padding: "5px 6px", color: v.coolWm2 ? T.cyanText : T.textMuted, fontFamily: "'JetBrains Mono'", fontSize: 11 }}>{v.coolWm2 || "—"}</td>
                    <td style={{ padding: "5px 6px", color: v.heatWm2 ? T.amber : T.textMuted, fontFamily: "'JetBrains Mono'", fontSize: 11 }}>{v.heatWm2 || "—"}</td>
                    <td style={{ padding: "5px 6px", color: T.text, fontFamily: "'JetBrains Mono'", fontSize: 11 }}>{v.airChanges || "—"}</td>
                    <td style={{ padding: "5px 6px", color: T.textDim, fontSize: 11 }}>{v.tSummer ? `${v.tSummer}°C` : "—"}</td>
                    <td style={{ padding: "5px 6px", color: T.textDim, fontSize: 11 }}>{v.tWinter !== null ? `${v.tWinter}°C` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p style={{ margin: "12px 0 0", fontStyle: "italic", fontSize: 11 }}>
            Facteurs climatiques — Hiver: ×{heatFactor.toFixed(2)} / Été: ×{coolFactor.toFixed(2)} pour {cz.label}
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

  const [depotBuildings, setDepotBuildings] = useState([
    { id: uid(), name: "Bâtiment A — Ateliers", totalSurface: 3000, zones: [
      { id: uid(), type: "atelier", name: "Atelier Principal", surface: 2000, height: 10, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 30 },
      { id: uid(), type: "magasin", name: "Magasin Pièces", surface: 500, height: 6, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 3 },
      { id: uid(), type: "local_tech", name: "Local TGBT", surface: 80, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
    ]},
    { id: uid(), name: "Bâtiment B — Administration", totalSurface: 1200, zones: [
      { id: uid(), type: "bureau", name: "Bureaux RDC", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
      { id: uid(), type: "bureau", name: "Bureaux R+1", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
      { id: uid(), type: "pcc", name: "PCC", surface: 200, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 12 },
      { id: uid(), type: "salle_reunion", name: "Salles de réunion", surface: 120, height: 3, floors: 1, officesPerFloor: 3, officeSurface: 40, occupants: 30 },
      { id: uid(), type: "sanitaire", name: "Sanitaires & Vestiaires", surface: 100, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
    ]},
  ]);

  const [stationBuildings, setStationBuildings] = useState([
    { id: uid(), name: "Station Type — Souterraine", totalSurface: 2500, zones: [
      { id: uid(), type: "quai_sout", name: "Quais", surface: 800, height: 5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 200 },
      { id: uid(), type: "hall", name: "Hall voyageurs", surface: 400, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 150 },
      { id: uid(), type: "local_tech_st", name: "Local technique signalisation", surface: 60, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      { id: uid(), type: "local_telecom", name: "Local télécom", surface: 30, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      { id: uid(), type: "pcl", name: "PCL Station", surface: 25, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
      { id: uid(), type: "billetterie", name: "Guichet", surface: 20, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
    ]},
  ]);

  const addBuilding = (setter, category) => {
    const defZone = ZONE_TYPES[category][0];
    setter(prev => [...prev, { id: uid(), name: `Nouveau bâtiment`, totalSurface: 500, zones: [{ id: uid(), type: defZone.id, name: "", surface: 200, height: category === "depot" ? 8 : 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 5 }] }]);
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
    <div style={{ minHeight: "100vh", background: T.void, color: T.text, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@400;700&family=Space+Grotesk:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${T.void}; }
        ::-webkit-scrollbar-thumb { background: ${T.surfBright}; border-radius: 10px; }
        select option { background: ${T.surfDim}; color: ${T.text}; }
      `}</style>

      {/* ═══ HEADER ═══ */}
      <div style={{
        background: `linear-gradient(135deg, ${T.surfDim} 0%, ${T.cyanDim}30 100%)`,
        borderBottom: `1px solid ${T.ghost}`,
        padding: "14px 24px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 26 }}>🚆</span>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: T.white, letterSpacing: "-0.02em" }}>
                MEP Railway Simulator
              </h1>
              <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.04em" }}>Maintenance Équipements — Dépôt / Station / Tunnel</span>
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {MEP_MODULES.map(m => (
              <button key={m.id} onClick={() => m.active && setActiveModule(m.id)}
                style={{
                  padding: "5px 12px", borderRadius: 4,
                  background: activeModule === m.id ? T.cyanGlow : "transparent",
                  color: m.active ? (activeModule === m.id ? T.cyan : T.text) : T.textMuted,
                  fontSize: 10, fontWeight: 600, cursor: m.active ? "pointer" : "not-allowed",
                  opacity: m.active ? 1 : 0.35, fontFamily: "'Space Grotesk'",
                  letterSpacing: "0.03em", border: `1px solid ${m.active ? (activeModule === m.id ? T.cyan + "30" : T.ghost) : "transparent"}`,
                  transition: "all 0.15s",
                }}>{m.icon} {m.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ CLIMATE BAR ═══ */}
      <div style={{
        padding: "8px 24px", background: T.surfDim,
        display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
        borderBottom: `1px solid ${T.ghostLight}`,
      }}>
        <span style={{ fontSize: 11, color: T.textDim, fontWeight: 600, fontFamily: "'Space Grotesk'", letterSpacing: "0.06em", textTransform: "uppercase" }}>🌍 Zone climatique</span>
        <select value={climate} onChange={e => setClimate(e.target.value)}
          style={{ padding: "5px 10px", borderRadius: 4, background: T.void, color: T.text, fontSize: 11, fontFamily: "'JetBrains Mono'", border: `1px solid ${T.ghost}`, outline: "none" }}>
          {CLIMATE_ZONES.map(c => <option key={c.id} value={c.id}>{c.label} (H:{c.tExtHiver}°C / É:{c.tExtEte}°C)</option>)}
        </select>
        {(() => {
          const cz = CLIMATE_ZONES.find(c => c.id === climate);
          return (
            <div style={{ display: "flex", gap: 10, fontSize: 10 }}>
              <Badge color={T.cyanText}>Hiver: {cz.tExtHiver}°C</Badge>
              <Badge color={T.amber}>Été: {cz.tExtEte}°C</Badge>
              <Badge color={T.green}>HR: {cz.hr}%</Badge>
            </div>
          );
        })()}
      </div>

      {/* ═══ TABS ═══ */}
      <div style={{ padding: "0 24px", background: T.surfDim }}>
        <TabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />
      </div>

      {/* ═══ CONTENT ═══ */}
      <div style={{ padding: "20px 24px", maxWidth: 1400, margin: "0 auto" }}>
        {activeTab === "config_depot" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 15, color: T.white, letterSpacing: "-0.01em" }}>🏭 Configuration Dépôt de Maintenance</h2>
              <Btn onClick={() => addBuilding(setDepotBuildings, "depot")}>+ Ajouter bâtiment</Btn>
            </div>
            {depotBuildings.map((b, i) => (
              <BuildingForm key={b.id} building={b} category="depot"
                onChange={nb => { const nbs = [...depotBuildings]; nbs[i] = nb; setDepotBuildings(nbs); }}
                onDelete={() => setDepotBuildings(depotBuildings.filter((_, j) => j !== i))} />
            ))}
            {depotBuildings.length === 0 && (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <p style={{ color: T.textDim }}>Aucun bâtiment de dépôt configuré.</p>
                <Btn onClick={() => addBuilding(setDepotBuildings, "depot")} style={{ marginTop: 12 }}>+ Ajouter un bâtiment</Btn>
              </Card>
            )}
          </div>
        )}

        {activeTab === "config_station" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 15, color: T.white, letterSpacing: "-0.01em" }}>🚇 Configuration Stations</h2>
              <Btn onClick={() => addBuilding(setStationBuildings, "station")}>+ Ajouter station</Btn>
            </div>
            {stationBuildings.map((b, i) => (
              <BuildingForm key={b.id} building={b} category="station"
                onChange={nb => { const nbs = [...stationBuildings]; nbs[i] = nb; setStationBuildings(nbs); }}
                onDelete={() => setStationBuildings(stationBuildings.filter((_, j) => j !== i))} />
            ))}
          </div>
        )}

        {activeTab === "matrix" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📋 Matrice HVAC — Chauffage / Climatisation / Ventilation</h2>
            <Card subtitle="Détermination automatique des besoins HVAC par type de zone." accent={T.cyan}>
              <HVACMatrixView buildings={allBuildings} />
            </Card>
          </div>
        )}

        {activeTab === "dimensioning" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📐 Dimensionnement des Charges Thermiques</h2>
            <DimensioningView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "equipment" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>⚙️ Recommandations Équipements HVAC</h2>
            <EquipmentView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "summary" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📊 Récapitulatif Global</h2>
            <SummaryView buildings={allBuildings} climate={climate} />
          </div>
        )}
      </div>

      {/* ═══ FOOTER ═══ */}
      <div style={{
        padding: "12px 24px", borderTop: `1px solid ${T.ghost}`, background: T.surfDim,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        fontSize: 10, color: T.textMuted, marginTop: 40,
        fontFamily: "'Space Grotesk'", letterSpacing: "0.04em",
      }}>
        <span>MEP Railway Simulator v1.5 — Module HVAC</span>
        <span>Charges thermiques W/m² • ASHRAE / EN standards</span>
      </div>
    </div>
  );
}
