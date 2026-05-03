import { useState } from "react";

/* ═══════════════════════════════════════════════════════════════════════════
   MEP RAILWAY SIMULATOR v1.5
   Original v1 organization + Kinetic Blueprint color system
   ═══════════════════════════════════════════════════════════════════════════ */

// ─── DESIGN TOKENS ───────────────────────────────────────────────────────────

const T = {
  void: "#f8fafc",
  surfDim: "#f1f5f9",
  surfLow: "#ffffff",
  surfContainer: "#f8fafc",
  surfHigh: "#f1f5f9",
  surfHighest: "#e2e8f0",
  surfBright: "#cbd5e1",
  // Functional
  cyan: "#4f46e5",
  cyanDim: "#e0e7ff",
  cyanGlow: "rgba(79,70,229,0.08)",
  cyanText: "#4338ca",
  amber: "#d97706",
  amberDim: "#fef3c7",
  amberGlow: "rgba(217,119,6,0.10)",
  red: "#dc2626",
  redGlow: "rgba(220,38,38,0.08)",
  green: "#16a34a",
  greenDim: "#dcfce7",
  greenGlow: "rgba(22,163,74,0.10)",
  // Text
  text: "#334155",
  textDim: "#64748b",
  textMuted: "#94a3b8",
  white: "#0f172a",
  // Borders
  ghost: "rgba(100,116,139,0.18)",
  ghostLight: "rgba(100,116,139,0.08)",
  // Gradients
  gradCyan: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
};

const uid = () => Math.random().toString(36).slice(2, 9);
const fmtKW = (w) => w === 0 ? "—" : w < 1000 ? `${Math.round(w)} W` : `${(w / 1000).toFixed(1)} kW`;
const fmtM3 = (v) => v === 0 ? "—" : `${Math.round(v).toLocaleString()} m³/h`;

// ─── DATA ────────────────────────────────────────────────────────────────────

const MEP_MODULES = [
  { id: "hvac", label: "HVAC", icon: "❄️", active: true },
  { id: "fire", label: "Fire Detection", icon: "🔥", active: true },
  { id: "tvs", label: "Tunnel Ventilation", icon: "🌀", active: true },
  { id: "tunnel_light", label: "Tunnel Lighting", icon: "💡", active: true },
  { id: "depot_light", label: "Depot Lighting", icon: "🏭", active: true },
  { id: "pumps", label: "Sump Pumps", icon: "💧", active: true },
  { id: "escalator", label: "Escalators", icon: "🪜", active: true },
];

const ZONE_TYPES = {
  depot: [
    { id: "atelier", label: "Workshop", icon: "🔧" },
    { id: "bureau", label: "Offices", icon: "🏢" },
    { id: "pcc", label: "OCC (Operations Control)", icon: "🖥️" },
    { id: "local_tech", label: "Technical Room", icon: "⚡" },
    { id: "magasin", label: "Storage / Warehouse", icon: "📦" },
    { id: "sanitaire", label: "Restrooms / Locker Rooms", icon: "🚿" },
    { id: "salle_reunion", label: "Meeting Room", icon: "👥" },
  ],
  station: [
    { id: "quai_sout", label: "Platforms (Underground)", icon: "🚇" },
    { id: "quai_aerien", label: "Platforms (Elevated)", icon: "🚉" },
    { id: "hall", label: "Passenger Concourse", icon: "🏛️" },
    { id: "local_tech_st", label: "Station Technical Room", icon: "⚡" },
    { id: "pcl", label: "SCC / Station Control", icon: "🖥️" },
    { id: "billetterie", label: "Ticketing / Counter", icon: "🎫" },
    { id: "local_telecom", label: "Telecom Room", icon: "📡" },
  ],
};

const HVAC_MATRIX = {
  atelier:       { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Unit heaters / IR radiant panels", coolingType: "—", ventType: "Mechanical exhaust + fresh air supply" },
  bureau:        { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Heat pump / Boiler + radiators", coolingType: "Splits / VRV-VRF", ventType: "Dual-flow HRV unit" },
  pcc:           { heating: "oui", cooling: "précision", ventilation: "forcée", heatingType: "Reversible heat pump", coolingType: "Precision cooling (Uniflair)", ventType: "AHU with filtration" },
  local_tech:    { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Frost-protection convectors", coolingType: "Splits / Precision DX", ventType: "Forced ventilation" },
  magasin:       { heating: "hors-gel", cooling: "non", ventilation: "naturelle", heatingType: "Frost-protection convectors", coolingType: "—", ventType: "Natural / louvers" },
  sanitaire:     { heating: "oui", cooling: "non", ventilation: "forcée", heatingType: "Towel rail radiators", coolingType: "—", ventType: "Exhaust fan (MEV)" },
  salle_reunion: { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Heat pump / Radiators", coolingType: "Splits / Cassettes", ventType: "Dual-flow HRV unit" },
  quai_sout:     { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS (smoke extraction)" },
  quai_aerien:   { heating: "option", cooling: "non", ventilation: "naturelle", heatingType: "Radiant panels (option)", coolingType: "—", ventType: "Natural" },
  hall:          { heating: "non", cooling: "non", ventilation: "ECS/TVS", heatingType: "—", coolingType: "—", ventType: "ECS + TVS" },
  local_tech_st: { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Frost-protection convectors", coolingType: "Chilled water chiller / Splits", ventType: "Forced ventilation 24/7" },
  pcl:           { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Reversible heat pump", coolingType: "Precision cooling", ventType: "AHU with filtration" },
  billetterie:   { heating: "oui", cooling: "oui", ventilation: "forcée", heatingType: "Reversible splits", coolingType: "Splits", ventType: "MEV" },
  local_telecom: { heating: "hors-gel", cooling: "oui", ventilation: "forcée", heatingType: "Frost-protection convectors", coolingType: "DX splits", ventType: "Forced ventilation" },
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

// Maps each zone type to the EQUIPMENT_TREE assemblies it requires.
// method "perM2"   → qty = max(1, ceil(totalSurface * rate))
// method "perZone" → qty = rate  (fixed count regardless of size)
const HVAC_SIZING_MAP = {
  atelier:       [{ assembly: "ahu",       method: "perM2",   rate: 1/500  }],
  bureau:        [{ assembly: "split",     method: "perM2",   rate: 1/40   }],
  pcc:           [{ assembly: "precision", method: "perZone", rate: 2      }], // N+1
  local_tech:    [{ assembly: "split",     method: "perZone", rate: 1      }],
  magasin:       [],
  sanitaire:     [],
  salle_reunion: [{ assembly: "split",     method: "perM2",   rate: 1/60   }],
  quai_sout:     [],
  quai_aerien:   [],
  hall:          [{ assembly: "ahu",       method: "perM2",   rate: 1/600  }],
  local_tech_st: [{ assembly: "precision", method: "perZone", rate: 2      }], // N+1
  pcl:           [{ assembly: "precision", method: "perZone", rate: 1      }],
  billetterie:   [{ assembly: "split",     method: "perZone", rate: 1      }],
  local_telecom: [{ assembly: "precision", method: "perZone", rate: 1      }],
};

const CLIMATE_ZONES = [
  { id: "paris", label: "Paris / Île-de-France", tExtHiver: -7, tExtEte: 35, hr: 50 },
  { id: "lyon", label: "Lyon / Rhône-Alpes", tExtHiver: -10, tExtEte: 36, hr: 50 },
  { id: "marseille", label: "Marseille / PACA", tExtHiver: -2, tExtEte: 37, hr: 55 },
  { id: "lille", label: "Lille / North", tExtHiver: -9, tExtEte: 32, hr: 55 },
  { id: "dubai", label: "Dubai / Gulf", tExtHiver: 10, tExtEte: 48, hr: 70 },
  { id: "riyadh", label: "Riyadh / Arabia", tExtHiver: 5, tExtEte: 50, hr: 20 },
  { id: "singapore", label: "Singapore / Tropical", tExtHiver: 23, tExtEte: 35, hr: 80 },
  { id: "montreal", label: "Montreal / Canada", tExtHiver: -25, tExtEte: 33, hr: 55 },
  { id: "custom", label: "Custom...", tExtHiver: 0, tExtEte: 35, hr: 50 },
];

// ─── MODULE TABS ─────────────────────────────────────────────────────────────

const _BASE = [
  { id: "config_depot",   label: "Depot",   icon: "🏭" },
  { id: "config_station", label: "Station", icon: "🚇" },
];
const _HVAC_EXTRA = [
  { id: "matrix",       label: "HVAC Matrix", icon: "📋" },
  { id: "dimensioning", label: "Sizing",       icon: "📐" },
  { id: "equipment",    label: "Equipment",    icon: "⚙️" },
  { id: "summary",      label: "Summary",      icon: "📊" },
];
const _ANALYSIS = [
  { id: "maintenance", label: "Preventive Maintenance", icon: "🔧" },
  { id: "lru",         label: "Equipment Tree",         icon: "🗂" },
];
const _SPARE = [{ id: "spareparts", label: "Spare Parts", icon: "📦" }];
const MODULE_TABS = {
  hvac:         [..._BASE, ..._HVAC_EXTRA, ..._SPARE, ..._ANALYSIS],
  fire:         [..._BASE, ..._ANALYSIS],
  tvs:          [..._BASE, ..._ANALYSIS],
  tunnel_light: [..._BASE, ..._ANALYSIS],
  depot_light:  [..._BASE, ..._ANALYSIS],
  pumps:        [..._BASE, ..._ANALYSIS],
  escalator:    [..._BASE, ..._ANALYSIS],
};

// ─── MAINTENANCE PLAN ────────────────────────────────────────────────────────

const FREQ_LABEL = { 1:"Weekly", 4:"Monthly", 13:"Quarterly", 26:"Semi-annual", 52:"Annual", 104:"Biennial", 260:"5 Years" };
const FREQ_COLOR = { 1:"#7c3aed", 4:"#2563eb", 13:"#0891b2", 26:"#16a34a", 52:"#d97706", 104:"#dc2626", 260:"#6b7280" };

const MAINTENANCE_PLAN = [
  // ═══ HVAC — SPLITS / VRV-VRF ═══
  { sys:"hvac", equip:"Wall split / Cassette unit", cat:"HVAC", icon:"❄️",
    tache:"Cleaning and disinfection of air filters", freq:4, duree:0.5, tech:1, pieces:[] },
  { sys:"hvac", equip:"Wall split / Cassette unit", cat:"HVAC", icon:"❄️",
    tache:"Condensate pan cleaning + anti-legionella treatment", freq:13, duree:0.5, tech:1, pieces:["Anti-legionella tablets"] },
  { sys:"hvac", equip:"Wall split / Cassette unit", cat:"HVAC", icon:"❄️",
    tache:"Refrigerant pressure check (R410A/R32) + leak detection", freq:26, duree:1, tech:1, pieces:["Manifold gauge set + electronic leak detector"] },
  { sys:"hvac", equip:"Wall split / Cassette unit", cat:"HVAC", icon:"❄️",
    tache:"Outdoor unit cleaning (coil, grille, fins)", freq:26, duree:1, tech:1, pieces:[] },
  { sys:"hvac", equip:"Wall split / Cassette unit", cat:"HVAC", icon:"❄️",
    tache:"Full overhaul: electrical check, terminal tightening, performance test", freq:52, duree:3, tech:2, pieces:["Filter drier", "Schrader valve core", "Wiring if required"] },

  // ═══ HVAC — VRV/VRF CENTRALIZED SYSTEM ═══
  { sys:"hvac", equip:"VRV/VRF system (central outdoor unit)", cat:"HVAC", icon:"❄️",
    tache:"Compressor oil check and refrigerant charge level verification", freq:13, duree:2, tech:1, pieces:["POE oil", "R410A refrigerant"] },
  { sys:"hvac", equip:"VRV/VRF system (central outdoor unit)", cat:"HVAC", icon:"❄️",
    tache:"Air-cooled condenser coil cleaning + condenser fan check", freq:26, duree:2, tech:2, pieces:[] },
  { sys:"hvac", equip:"VRV/VRF system (central outdoor unit)", cat:"HVAC", icon:"❄️",
    tache:"General overhaul: solenoid valve, EEV expansion valve, controls check", freq:52, duree:6, tech:2, pieces:["EEV replacement if worn", "O-rings", "Filter driers"] },

  // ═══ HVAC — AHU (Air Handling Unit) ═══
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Visual check: general condition, water levels, leaks", freq:4, duree:0.5, tech:1, pieces:[] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"G4 pre-filter replacement", freq:13, duree:1, tech:1, pieces:["G4 filters (EU4)"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"F7 fine filter replacement + condensate pan cleaning", freq:13, duree:1.5, tech:1, pieces:["F7 filters (ePM1 55%)", "Anti-legionella tablets"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Supply/exhaust fan belt check and tensioning", freq:13, duree:1, tech:1, pieces:["V-belt set"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Cooling/heating coil cleaning + 3-way valve check", freq:26, duree:3, tech:2, pieces:["Coil cleaning agent"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Airflow measurement (supply / return / exhaust) and balancing", freq:26, duree:2, tech:2, pieces:["Anemometer / Balometer"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Fan motor overhaul: bearing lubrication, current draw check", freq:52, duree:4, tech:2, pieces:["Bearings 6205/6206", "High-temp polyurea grease", "Belts"] },
  { sys:"hvac", equip:"AHU (Air Handling Unit)", cat:"HVAC", icon:"🌀",
    tache:"Full supply duct disinfection (biocide treatment)", freq:104, duree:8, tech:3, pieces:["Biocide agent", "PPE (P3 masks, coveralls)"] },

  // ═══ HVAC — DUAL-FLOW HRV UNIT ═══
  { sys:"hvac", equip:"Dual-flow HRV unit", cat:"HVAC", icon:"🌀",
    tache:"G4 filter replacement — fresh air and return air sides", freq:26, duree:1, tech:1, pieces:["G4 filters (x2 per unit)"] },
  { sys:"hvac", equip:"Dual-flow HRV unit", cat:"HVAC", icon:"🌀",
    tache:"Enthalpy / thermal heat exchanger cleaning + efficiency measurement", freq:52, duree:2, tech:1, pieces:["Replacement exchanger if fouled"] },
  { sys:"hvac", equip:"Dual-flow HRV unit", cat:"HVAC", icon:"🌀",
    tache:"Airflow verification and network balancing", freq:52, duree:2, tech:1, pieces:[] },

  // ═══ HVAC — CHILLED WATER CHILLER ═══
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Visual check of glycol water level + hydraulic circuit leaks", freq:4, duree:0.5, tech:1, pieces:[] },
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Glycol water analysis (pH, glycol content, corrosion inhibitors)", freq:26, duree:1, tech:1, pieces:["Glycol water analysis kit", "Ethylene glycol if deficit"] },
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Condenser cleaning (tube bundle or plate heat exchanger)", freq:26, duree:4, tech:2, pieces:["Descaling agent", "Plate heat exchanger gaskets"] },
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Refrigerant charge verification (R134a/R1234ze) + regulatory leak detection", freq:26, duree:2, tech:1, pieces:["R134a / R1234ze refrigerant"] },
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Compressor general overhaul: oil analysis, vibration check, current draw", freq:52, duree:8, tech:3, pieces:["Compressor oil", "Filter drier", "Lip seals", "HP/LP pressure switch"] },
  { sys:"hvac", equip:"Chilled water chiller (central cooling plant)", cat:"HVAC", icon:"🧊",
    tache:"Circulation pump and expansion vessel test and inspection", freq:52, duree:3, tech:2, pieces:["Mechanical seals", "Expansion vessel membrane"] },

  // ═══ HVAC — PRECISION COOLING UNIT (OCC / Telecom room) ═══
  { sys:"hvac", equip:"Precision cooling unit (Uniflair / Schneider)", cat:"HVAC", icon:"🖥️",
    tache:"Filter cleaning + T°, RH, CO2 sensor check", freq:4, duree:0.5, tech:1, pieces:["Precision G4 filters"] },
  { sys:"hvac", equip:"Precision cooling unit (Uniflair / Schneider)", cat:"HVAC", icon:"🖥️",
    tache:"Temperature and humidity sensor calibration", freq:13, duree:2, tech:1, pieces:["Calibrated reference probe"] },
  { sys:"hvac", equip:"Precision cooling unit (Uniflair / Schneider)", cat:"HVAC", icon:"🖥️",
    tache:"Refrigerant charge check + alarm test and N+1 switchover test", freq:26, duree:2, tech:2, pieces:["R407C / R410A refrigerant"] },
  { sys:"hvac", equip:"Precision cooling unit (Uniflair / Schneider)", cat:"HVAC", icon:"🖥️",
    tache:"Full overhaul: solenoid valve, pressure switch, compressor, heat exchanger", freq:52, duree:6, tech:2, pieces:["Filter drier", "Gaskets", "Fuses", "Contactors"] },

  // ═══ HVAC — UNIT HEATERS / IR RADIANT PANELS ═══
  { sys:"hvac", equip:"Unit heaters (gas / electric)", cat:"HVAC", icon:"🔥",
    tache:"Visual check of heating body + fins + protective grille", freq:13, duree:1, tech:1, pieces:[] },
  { sys:"hvac", equip:"Unit heaters (gas / electric)", cat:"HVAC", icon:"🔥",
    tache:"Burner cleaning, ignition electrode check, gas safety test", freq:52, duree:2, tech:1, pieces:["Ignition electrode", "Burner gasket"] },
  { sys:"hvac", equip:"Unit heaters (gas / electric)", cat:"HVAC", icon:"🔥",
    tache:"Gas piping check (tightness + upstream/downstream pressure)", freq:52, duree:1, tech:1, pieces:["Gas leak detection spray"] },

  // ═══ FIRE DETECTION ═══
  { sys:"fire", equip:"Automatic detectors (smoke / heat)", cat:"Fire", icon:"🔥",
    tache:"Zone-by-zone functional test (signal transmission to fire panel)", freq:4, duree:2, tech:1, pieces:[] },
  { sys:"fire", equip:"Automatic detectors (smoke / heat)", cat:"Fire", icon:"🔥",
    tache:"Optical detector chamber cleaning (compressed air / vacuum)", freq:26, duree:4, tech:2, pieces:[] },
  { sys:"fire", equip:"Automatic detectors (smoke / heat)", cat:"Fire", icon:"🔥",
    tache:"Replacement of faulty or end-of-life detectors (>10 years)", freq:520, duree:8, tech:2, pieces:["Optical smoke detectors (certified)", "Rate-of-rise heat detectors"] },
  { sys:"fire", equip:"Fire Safety Control Panel (FSCP)", cat:"Fire", icon:"🔥",
    tache:"General alarm simulation + transfer to security control room test", freq:4, duree:1, tech:1, pieces:[] },
  { sys:"fire", equip:"Fire Safety Control Panel (FSCP)", cat:"Fire", icon:"🔥",
    tache:"Standby battery check (voltage, 12h regulatory autonomy)", freq:13, duree:1, tech:1, pieces:["Lead-acid batteries 12V 7Ah (per panel)"] },
  { sys:"fire", equip:"Fire Safety Control Panel (FSCP)", cat:"Fire", icon:"🔥",
    tache:"Full maintenance per EN 54 / NF S 61-970: all functions tested, report updated", freq:52, duree:8, tech:2, pieces:["12V batteries", "Fuses", "Connection cable if faulty"] },
  { sys:"fire", equip:"Manual call points / Sounders / Flashers", cat:"Fire", icon:"🔥",
    tache:"Manual call point test + sounder check (sound level ≥ 75 dB)", freq:26, duree:2, tech:1, pieces:[] },
  { sys:"fire", equip:"Sprinklers / Hose reels (FHC)", cat:"Fire", icon:"🔥",
    tache:"Network pressure check + shut-off valve test + low-point drain", freq:13, duree:2, tech:1, pieces:["Control pressure gauge"] },
  { sys:"fire", equip:"Sprinklers / Hose reels (FHC)", cat:"Fire", icon:"🔥",
    tache:"Flow and pressure test at most unfavorable hydrant", freq:52, duree:4, tech:2, pieces:["Pitot tube gauge", "Flexible hose"] },

  // ═══ TUNNEL VENTILATION SYSTEM (TVS) ═══
  { sys:"tvs", equip:"Jet fans (tunnel thrust fans)", cat:"TVS", icon:"🌀",
    tache:"Visual inspection: blade condition, support structure, protective covers", freq:4, duree:1, tech:1, pieces:[] },
  { sys:"tvs", equip:"Jet fans (tunnel thrust fans)", cat:"TVS", icon:"🌀",
    tache:"Bearing lubrication (high-temperature grease 120°C+)", freq:13, duree:2, tech:2, pieces:["Klüber Isoflex Topas NB 52 grease", "Rags / PPE"] },
  { sys:"tvs", equip:"Jet fans (tunnel thrust fans)", cat:"TVS", icon:"🌀",
    tache:"Vibration measurement + motor torque check + electrical insulation test", freq:26, duree:3, tech:2, pieces:["Vibration meter", "Insulation tester (Megger)"] },
  { sys:"tvs", equip:"Jet fans (tunnel thrust fans)", cat:"TVS", icon:"🌀",
    tache:"Rotation reversal test (smoke extraction mode)", freq:26, duree:2, tech:2, pieces:[] },
  { sys:"tvs", equip:"Jet fans (tunnel thrust fans)", cat:"TVS", icon:"🌀",
    tache:"Full overhaul: bearing replacement, blade inspection, 1h continuous run test", freq:52, duree:8, tech:3, pieces:["Bearings SKF 6312-2RS", "Shaft seal", "Heat-resistant paint"] },
  { sys:"tvs", equip:"Extraction / Smoke exhaust fans (tunnel)", cat:"TVS", icon:"🌀",
    tache:"Blade and volute cleaning (soot / oil deposits)", freq:26, duree:4, tech:2, pieces:["Industrial degreaser"] },
  { sys:"tvs", equip:"Extraction / Smoke exhaust fans (tunnel)", cat:"TVS", icon:"🌀",
    tache:"Dynamic wheel balancing + noise measurement (< 85 dB at workstation)", freq:104, duree:8, tech:3, pieces:["Balancing weights"] },
  { sys:"tvs", equip:"Fire dampers / Motorized control dampers", cat:"TVS", icon:"🌀",
    tache:"Open/close actuator test + limit switch verification", freq:13, duree:2, tech:1, pieces:["72°C thermal fuse if replacement needed"] },
  { sys:"tvs", equip:"Fire dampers / Motorized control dampers", cat:"TVS", icon:"🌀",
    tache:"Thermal fuse replacement and pivot shaft lubrication", freq:52, duree:3, tech:2, pieces:["Thermal fuses 72°C / 93°C", "High-temp grease"] },

  // ═══ TUNNEL LIGHTING ═══
  { sys:"tunnel_light", equip:"Tunnel LED luminaires (threshold / interior zone)", cat:"Lighting", icon:"💡",
    tache:"Optics and lens cleaning (soot deposits, insects)", freq:26, duree:4, tech:2, pieces:["Non-abrasive wipes", "PPE"] },
  { sys:"tunnel_light", equip:"Tunnel LED luminaires (threshold / interior zone)", cat:"Lighting", icon:"💡",
    tache:"Photometric check (floor-level lux meter) and EN 13201 compliance verification", freq:52, duree:8, tech:2, pieces:["Calibrated lux meter"] },
  { sys:"tunnel_light", equip:"Tunnel LED luminaires (threshold / interior zone)", cat:"Lighting", icon:"💡",
    tache:"Faulty LED driver replacement + colour rendering index (Ra) check", freq:52, duree:4, tech:2, pieces:["Replacement LED drivers", "Connection cable"] },
  { sys:"tunnel_light", equip:"Lighting control panels", cat:"Lighting", icon:"💡",
    tache:"Circuit breaker, contactor, relay check + BMS remote control test", freq:13, duree:1, tech:1, pieces:[] },
  { sys:"tunnel_light", equip:"Lighting control panels", cat:"Lighting", icon:"💡",
    tache:"Infrared thermography of connections (hot spots)", freq:52, duree:2, tech:1, pieces:["Thermal camera"] },

  // ═══ DEPOT LIGHTING ═══
  { sys:"depot_light", equip:"LED lighting — workshop / depot", cat:"Lighting", icon:"🏭",
    tache:"Luminaire cleaning + fixture and accessibility check", freq:26, duree:3, tech:2, pieces:[] },
  { sys:"depot_light", equip:"LED lighting — workshop / depot", cat:"Lighting", icon:"🏭",
    tache:"Illuminance measurement (lux meter) at workstations, CIBSE / EN 12464 compliance", freq:52, duree:4, tech:1, pieces:["Calibrated lux meter"] },
  { sys:"depot_light", equip:"Emergency lighting units (BAES / self-contained)", cat:"Lighting", icon:"🏭",
    tache:"Automatic monthly 1-hour autonomy test + green indicator light check", freq:4, duree:1, tech:1, pieces:[] },
  { sys:"depot_light", equip:"Emergency lighting units (BAES / self-contained)", cat:"Lighting", icon:"🏭",
    tache:"Full 1-hour autonomy test + residual luminous flux measurement (≥ 1 lux)", freq:52, duree:4, tech:2, pieces:[] },
  { sys:"depot_light", equip:"Emergency lighting units (BAES / self-contained)", cat:"Lighting", icon:"🏭",
    tache:"NiCd battery and lamp source replacement (service life 4 years)", freq:208, duree:6, tech:2, pieces:["NiCd batteries 3.6V", "Replacement fluorescent/LED sources"] },

  // ═══ SUMP PUMPS ═══
  { sys:"pumps", equip:"Sump pumps — wastewater / drainage", cat:"Pumps", icon:"💧",
    tache:"Functional inspection: automatic start, high/low level cut-off", freq:4, duree:1, tech:1, pieces:[] },
  { sys:"pumps", equip:"Sump pumps — wastewater / drainage", cat:"Pumps", icon:"💧",
    tache:"Mechanical seal leak check + current draw measurement", freq:13, duree:1, tech:1, pieces:["Mechanical seal set"] },
  { sys:"pumps", equip:"Sump pumps — wastewater / drainage", cat:"Pumps", icon:"💧",
    tache:"Sump pit cleaning + screen bar + float switches", freq:26, duree:3, tech:2, pieces:["PPE (waterproof suit, mask)"] },
  { sys:"pumps", equip:"Sump pumps — wastewater / drainage", cat:"Pumps", icon:"💧",
    tache:"Non-return valve and isolation valve test and inspection", freq:26, duree:1, tech:1, pieces:["EPDM gaskets if required"] },
  { sys:"pumps", equip:"Sump pumps — wastewater / drainage", cat:"Pumps", icon:"💧",
    tache:"Full overhaul: seal and bearing replacement, performance test", freq:104, duree:8, tech:2, pieces:["SiC/SiC mechanical seals", "Bearings", "Non-return valves"] },
  { sys:"pumps", equip:"Pump control panel (PCP)", cat:"Pumps", icon:"💧",
    tache:"Pump alternation test, thermal relay and circuit breaker check", freq:13, duree:1, tech:1, pieces:[] },
  { sys:"pumps", equip:"Pump control panel (PCP)", cat:"Pumps", icon:"💧",
    tache:"Infrared thermography of panel + wiring and terminal check", freq:52, duree:2, tech:1, pieces:["Thermal camera"] },

  // ═══ ESCALATORS (EN 115 / EN 13015) ═══
  { sys:"escalator", equip:"Escalator (general)", cat:"Escalator", icon:"🪜",
    tache:"Daily visual inspection: step condition, balustrades, entry comb, step-edge lighting", freq:1, duree:0.5, tech:1, pieces:[] },
  { sys:"escalator", equip:"Escalator (general)", cat:"Escalator", icon:"🪜",
    tache:"Functional test of emergency stops (top and bottom safety buttons)", freq:1, duree:0.5, tech:1, pieces:[] },
  { sys:"escalator", equip:"Step chain / Step rollers", cat:"Escalator", icon:"🪜",
    tache:"Step chain tension check + lateral clearance and guide verification", freq:4, duree:2, tech:2, pieces:[] },
  { sys:"escalator", equip:"Step chain / Step rollers", cat:"Escalator", icon:"🪜",
    tache:"Step chain lubrication (escalator-specific lubricant)", freq:4, duree:1, tech:1, pieces:["Klüber Summit REL 46 chain lubricant or equiv."] },
  { sys:"escalator", equip:"Step chain / Step rollers", cat:"Escalator", icon:"🪜",
    tache:"Step roller inspection (wear, cracks, flat spots)", freq:13, duree:2, tech:2, pieces:["Replacement step rollers (set of 4)"] },
  { sys:"escalator", equip:"Step chain / Step rollers", cat:"Escalator", icon:"🪜",
    tache:"End-of-life step chain replacement (>80,000 h or elongation >2%)", freq:260, duree:16, tech:3, pieces:["Complete step chain", "Connecting links"] },
  { sys:"escalator", equip:"Handrail (balustrade)", cat:"Escalator", icon:"🪜",
    tache:"Handrail cleaning + speed synchronization check (±2% vs. steps)", freq:4, duree:1, tech:1, pieces:["Handrail cleaning product"] },
  { sys:"escalator", equip:"Handrail (balustrade)", cat:"Escalator", icon:"🪜",
    tache:"Handrail tension check + guide and drive roller inspection", freq:13, duree:2, tech:2, pieces:["Guide rollers if worn"] },
  { sys:"escalator", equip:"Handrail (balustrade)", cat:"Escalator", icon:"🪜",
    tache:"Handrail joint inspection (no cuts, bead not peeling)", freq:26, duree:1, tech:1, pieces:["Handrail splice kit if required"] },
  { sys:"escalator", equip:"Handrail (balustrade)", cat:"Escalator", icon:"🪜",
    tache:"Full handrail replacement (service life ~10 years or cracking)", freq:520, duree:8, tech:2, pieces:["New handrail (m/l as per length)"] },
  { sys:"escalator", equip:"Drive unit / Gearbox", cat:"Escalator", icon:"🪜",
    tache:"Gearbox oil level check + shaft seal leak inspection", freq:13, duree:1, tech:1, pieces:["Synthetic gearbox oil ISO VG 220"] },
  { sys:"escalator", equip:"Drive unit / Gearbox", cat:"Escalator", icon:"🪜",
    tache:"Motor temperature, current draw and vibration measurement (FFT analysis)", freq:13, duree:2, tech:1, pieces:["Vibration meter / Clamp ammeter"] },
  { sys:"escalator", equip:"Drive unit / Gearbox", cat:"Escalator", icon:"🪜",
    tache:"Full gearbox oil drain and replacement", freq:104, duree:3, tech:2, pieces:["Synthetic gearbox oil (5–10 L per unit)", "Drain plug gaskets"] },
  { sys:"escalator", equip:"Drive unit / Gearbox", cat:"Escalator", icon:"🪜",
    tache:"Electric motor overhaul: bearings, winding insulation (>1 MΩ), keyway clearance", freq:104, duree:8, tech:2, pieces:["Bearings 6210 / 6308", "Polymer grease", "Replacement key"] },
  { sys:"escalator", equip:"Electromagnetic brake", cat:"Escalator", icon:"🪜",
    tache:"Brake air gap check + holding torque measurement (no-load descent test)", freq:13, duree:1.5, tech:2, pieces:[] },
  { sys:"escalator", equip:"Electromagnetic brake", cat:"Escalator", icon:"🪜",
    tache:"Brake air gap adjustment + brake pad wear check (threshold ≤ 1 mm residual)", freq:26, duree:2, tech:2, pieces:["Replacement brake pads"] },
  { sys:"escalator", equip:"Electromagnetic brake", cat:"Escalator", icon:"🪜",
    tache:"Brake pad replacement + load braking test per EN 115-1 §5.4", freq:52, duree:4, tech:2, pieces:["Brake pads", "Brake return springs"] },
  { sys:"escalator", equip:"Entry comb / Comb plate", cat:"Escalator", icon:"🪜",
    tache:"Comb teeth inspection (no broken teeth, correct engagement in step grooves)", freq:4, duree:0.5, tech:1, pieces:[] },
  { sys:"escalator", equip:"Entry comb / Comb plate", cat:"Escalator", icon:"🪜",
    tache:"Broken comb tooth replacement or full comb plate replacement if warped", freq:13, duree:1, tech:1, pieces:["Replacement comb teeth (set of 10)", "Top/bottom comb plate if required"] },
  { sys:"escalator", equip:"Safety devices (EN 115)", cat:"Escalator", icon:"🪜",
    tache:"Full regulatory safety test: anti-reversal, overspeed, step-level, broken step stop", freq:13, duree:3, tech:2, pieces:[] },
  { sys:"escalator", equip:"Safety devices (EN 115)", cat:"Escalator", icon:"🪜",
    tache:"Handrail anti-slip device test + entry safety contacts (edge contactors) test", freq:26, duree:2, tech:2, pieces:[] },
  { sys:"escalator", equip:"Safety devices (EN 115)", cat:"Escalator", icon:"🪜",
    tache:"Full regulatory inspection per EN 115-1 (third-party accredited body)", freq:52, duree:8, tech:2, pieces:["Periodic inspection report (third-party)"] },
  { sys:"escalator", equip:"Control panel / VFD drive", cat:"Escalator", icon:"🪜",
    tache:"Panel inspection: circuit breakers, contactors, safety relays, connections", freq:13, duree:1, tech:1, pieces:[] },
  { sys:"escalator", equip:"Control panel / VFD drive", cat:"Escalator", icon:"🪜",
    tache:"Panel cleaning + VFD cooling fan check", freq:26, duree:1, tech:1, pieces:["Panel ventilation filter"] },
  { sys:"escalator", equip:"Control panel / VFD drive", cat:"Escalator", icon:"🪜",
    tache:"Infrared thermography of panel + VFD parameter update if drift detected", freq:52, duree:2, tech:1, pieces:["Thermal camera"] },
  { sys:"escalator", equip:"Pit and machine room", cat:"Escalator", icon:"🪜",
    tache:"Lower pit cleaning (debris, foreign objects, standing water)", freq:4, duree:1, tech:1, pieces:[] },
  { sys:"escalator", equip:"Pit and machine room", cat:"Escalator", icon:"🪜",
    tache:"Machine room lighting, service outlet and ventilation check", freq:13, duree:0.5, tech:1, pieces:[] },
  { sys:"escalator", equip:"Step-edge lighting / Integrated lighting", cat:"Escalator", icon:"🪜",
    tache:"Step nose LED lighting check (compliance ≥ 50 lux at step edge)", freq:13, duree:1, tech:1, pieces:["Step nose LED module replacement"] },
];

// ─── EQUIPMENT TREE (LRU BREAKDOWN) ─────────────────────────────────────────

const EQUIPMENT_TREE = [
  // ═══════════════════════════════════ HVAC ════════════════════════════════════
  { sys:"hvac", label:"HVAC", icon:"❄️", assemblies:[
    { id:"split", label:"Wall Split / Cassette Unit", description:"Direct-expansion split system for office, meeting room and technical room cooling/heating", lrus:[
      { label:"Air filter (G4 class)", description:"Washable polyester pre-filter for indoor unit", qtyEq:2, qtySys:"2 per indoor unit", mtbf:null, life:"Replace every 3 months", repTime:0.25, tech:1, supplier:"OEM – Daikin / Mitsubishi / LG", ref:"Model-specific" },
      { label:"Condensate pan + drain pipe", description:"SS or polystyrene condensate tray with PVC drain", qtyEq:1, qtySys:"1 per indoor unit", mtbf:null, life:"10–15 years", repTime:1, tech:1, supplier:"OEM", ref:"Model-specific" },
      { label:"Indoor fan motor (DC brushless)", description:"Cross-flow fan motor, 30–100 W, inverter driven", qtyEq:1, qtySys:"1 per indoor unit", mtbf:40000, life:"10–15 years", repTime:2, tech:1, supplier:"Panasonic / Nidec / OEM", ref:"Varies by model" },
      { label:"Electronic expansion valve (EEV)", description:"Stepper motor EEV for refrigerant flow control", qtyEq:1, qtySys:"1 per circuit", mtbf:60000, life:"15 years", repTime:3, tech:1, supplier:"Sanhua / Danfoss / OEM", ref:"SEI3-06 / AKVE-10" },
      { label:"PCB control board (indoor unit)", description:"Main control + inverter PCB and communication module", qtyEq:1, qtySys:"1 per indoor unit", mtbf:80000, life:"15 years", repTime:1, tech:1, supplier:"OEM – Daikin / Mitsubishi", ref:"Model-specific" },
      { label:"Scroll compressor (outdoor unit)", description:"Inverter scroll compressor, R410A/R32, 1.5–10 kW", qtyEq:1, qtySys:"1 per outdoor unit", mtbf:50000, life:"15–20 years", repTime:4, tech:2, supplier:"Copeland (Emerson) / Daikin", ref:"ZP*KCE / SH* series" },
      { label:"Outdoor fan motor + propeller", description:"Axial fan motor 100–600 W, PSC or DC type", qtyEq:1, qtySys:"1–2 per outdoor unit", mtbf:40000, life:"15 years", repTime:1.5, tech:1, supplier:"Ebm-papst / Ziehl-Abegg", ref:"Model-specific" },
      { label:"Filter drier (liquid line)", description:"Bi-flow filter drier, 1/4–3/8\" ODF", qtyEq:1, qtySys:"1 per circuit", mtbf:null, life:"Replace at each refrigerant service", repTime:1, tech:1, supplier:"Danfoss / Sporlan / Castel", ref:"DCL / SGF series" },
      { label:"Run capacitor (fan / compressor)", description:"Film capacitor 5–45 µF, 450 V AC", qtyEq:2, qtySys:"2 per outdoor unit", mtbf:30000, life:"10 years", repTime:0.5, tech:1, supplier:"Ducati / Vishay", ref:"CBB60 / CBB65" },
      { label:"Refrigerant charge (R410A / R32)", description:"Factory charge – top-up only by F-Gas certified technician", qtyEq:1, qtySys:"1–3 kg per unit", mtbf:null, life:"Lifetime if no leak", repTime:1, tech:1, supplier:"Mexichem / Honeywell / Arkema", ref:"R410A / R32" },
    ]},
    { id:"vrv", label:"VRV / VRF Central System", description:"Multi-split variable refrigerant volume system with centralized outdoor unit", lrus:[
      { label:"Inverter scroll compressor", description:"Twin-rotary or scroll inverter compressor, R410A", qtyEq:2, qtySys:"2–4 per outdoor unit", mtbf:50000, life:"20 years", repTime:8, tech:3, supplier:"Daikin / Mitsubishi / Samsung", ref:"VRV-IV / CITY MULTI / DVM S" },
      { label:"4-way reversing valve", description:"Refrigerant flow reversing solenoid valve", qtyEq:1, qtySys:"1 per compressor", mtbf:70000, life:"15 years", repTime:4, tech:2, supplier:"Saginomiya / Parker", ref:"SHF series" },
      { label:"EEV – branch box", description:"Individual EEV per indoor unit inside branch box", qtyEq:1, qtySys:"1 per indoor circuit", mtbf:60000, life:"15 years", repTime:2, tech:1, supplier:"Sanhua / Emerson", ref:"SEI3 / AKVE series" },
      { label:"Oil separator", description:"Refrigerant-oil separation device protecting compressor", qtyEq:1, qtySys:"1 per system", mtbf:null, life:"20 years", repTime:4, tech:2, supplier:"Temprite / OEM", ref:"Model-specific" },
      { label:"Outdoor unit PCB (inverter board)", description:"Main control and inverter PCB for outdoor unit", qtyEq:1, qtySys:"1–2 per outdoor unit", mtbf:80000, life:"15 years", repTime:2, tech:1, supplier:"OEM – Daikin / Mitsubishi", ref:"Model-specific" },
      { label:"HP / LP pressure switches", description:"High-pressure and low-pressure safety cutout switches", qtyEq:2, qtySys:"2 per system", mtbf:60000, life:"10 years", repTime:1, tech:1, supplier:"Ranco / Johnson Controls / Alco", ref:"017-527066 / P78 series" },
      { label:"POE compressor oil", description:"Polyolester lubricant ISO VG 46/68 – 3–8 L per system", qtyEq:1, qtySys:"3–8 L per system", mtbf:null, life:"Replace at compressor overhaul", repTime:1, tech:1, supplier:"Emkarate / Fuchs / Suniso", ref:"RL32CF / Reniso Triton SE 55" },
    ]},
    { id:"ahu", label:"AHU – Air Handling Unit", description:"Central air handling unit for large spaces – supply, return and air treatment", lrus:[
      { label:"Pre-filter G4 (EU4)", description:"Coarse dust panel filter, synthetic progressive media", qtyEq:4, qtySys:"4–8 per AHU", mtbf:null, life:"Replace every 3 months", repTime:0.5, tech:1, supplier:"Camfil / Freudenberg / AAF", ref:"Farr 30/30 / Viledon P15" },
      { label:"Fine filter F7 (ePM1 55%)", description:"Bag or rigid filter for fine particulate removal (PM1)", qtyEq:4, qtySys:"4–12 per AHU", mtbf:null, life:"Replace every 6 months", repTime:1, tech:1, supplier:"Camfil / Mann+Hummel", ref:"Camfil 7/7 / Viledon F7" },
      { label:"Supply fan motor (EC / IE3)", description:"Direct-drive or belt-drive centrifugal fan motor, IE3 / EC class", qtyEq:1, qtySys:"1 per AHU", mtbf:40000, life:"20 years", repTime:4, tech:2, supplier:"Ebm-papst / Ziehl-Abegg / ABB", ref:"K3G / RH series" },
      { label:"Return fan motor (EC / IE3)", description:"Return/exhaust fan motor, same spec as supply fan", qtyEq:1, qtySys:"1 per AHU (dual fan)", mtbf:40000, life:"20 years", repTime:4, tech:2, supplier:"Ebm-papst / ABB", ref:"K3G / RH series" },
      { label:"V-belt drive set", description:"Trapezoidal V-belts SPA / SPB for fan drives", qtyEq:2, qtySys:"2–4 per AHU", mtbf:null, life:"1–2 years", repTime:1, tech:1, supplier:"Gates / Optibelt / Continental", ref:"SPA 1250 / SPB series" },
      { label:"Cooling coil (chilled water)", description:"Copper tube / aluminum fin chilled water coil", qtyEq:1, qtySys:"1 per AHU", mtbf:null, life:"25 years", repTime:8, tech:3, supplier:"Airedale / Lennox / Custom", ref:"Project-specific" },
      { label:"Heating coil (LPHW)", description:"Low-pressure hot water heating coil", qtyEq:1, qtySys:"1 per AHU", mtbf:null, life:"25 years", repTime:8, tech:3, supplier:"Airedale / Lennox", ref:"Project-specific" },
      { label:"Motorized 3-way valve + actuator", description:"Modulating 3-way valve DN25–DN80 with spring-return actuator", qtyEq:2, qtySys:"2 per AHU (cooling + heating)", mtbf:60000, life:"15 years", repTime:2, tech:1, supplier:"Belimo / Siemens / Honeywell", ref:"LMB24-3 / VXP series" },
      { label:"Variable frequency drive (VFD)", description:"Fan speed control inverter, 1.5–30 kW, with bypass", qtyEq:1, qtySys:"1–2 per AHU", mtbf:70000, life:"15 years", repTime:2, tech:1, supplier:"ABB / Schneider / Danfoss", ref:"ACS550 / Altivar / VLT HVAC" },
      { label:"AHU control panel + T°/RH/DP sensors", description:"DDC controller with temperature, humidity, CO2, diff-pressure sensors", qtyEq:1, qtySys:"1 per AHU", mtbf:80000, life:"15 years", repTime:3, tech:1, supplier:"Siemens / Schneider / Trend", ref:"Desigo / EcoStruxure" },
    ]},
    { id:"chiller", label:"Chilled Water Chiller", description:"Air or water-cooled centralized chilling plant for HVAC water loop", lrus:[
      { label:"Scroll / screw compressor", description:"Hermetic scroll or open-drive screw compressor, 50–1,000 kW", qtyEq:2, qtySys:"2–4 per chiller (N+1)", mtbf:50000, life:"20 years", repTime:16, tech:3, supplier:"Copeland / Bitzer / Daikin McQuay", ref:"ZPD / CSW series" },
      { label:"Plate heat exchanger (evaporator)", description:"Brazed plate or shell-and-tube evaporator", qtyEq:1, qtySys:"1 per chiller", mtbf:null, life:"25 years", repTime:16, tech:3, supplier:"Alfa Laval / Swep / Tranter", ref:"AXP / GX series" },
      { label:"Air-cooled condenser coil + fans", description:"Finned tube condenser with EC axial fans", qtyEq:1, qtySys:"1 per chiller", mtbf:null, life:"25 years", repTime:12, tech:3, supplier:"Güntner / Lennox / OEM", ref:"GARC / ICOOL series" },
      { label:"Primary circulation pump", description:"In-line centrifugal pump 2–50 m³/h, duty + standby pair", qtyEq:2, qtySys:"2 per loop (duty + standby)", mtbf:40000, life:"20 years", repTime:4, tech:2, supplier:"Grundfos / Armstrong / Xylem", ref:"NB / DB / Design Envelope" },
      { label:"Expansion vessel + safety valve", description:"Closed pressurization vessel with PR safety valve", qtyEq:1, qtySys:"1 per loop", mtbf:null, life:"10 years", repTime:2, tech:1, supplier:"Reflex / Flamco / Zilmet", ref:"N series / Zil-pro" },
      { label:"Filter drier (refrigerant circuit)", description:"Solid core or replaceable core filter drier", qtyEq:1, qtySys:"1 per refrigerant circuit", mtbf:null, life:"Replace at major service", repTime:2, tech:1, supplier:"Danfoss / Sporlan / Castel", ref:"DML / DAS / SGF series" },
      { label:"Chiller microprocessor controller", description:"Controller with BACnet/Modbus, trend logging, BMS interface", qtyEq:1, qtySys:"1 per chiller", mtbf:80000, life:"15 years", repTime:4, tech:1, supplier:"Carrier / Trane / Daikin Applied", ref:"CCN / Tracer SC+ / iTouch" },
    ]},
    { id:"precision", label:"Precision Cooling Unit (OCC / Telecom Room)", description:"Close-control precision air conditioning unit for electronics environments (Uniflair / Schneider)", lrus:[
      { label:"Precision scroll compressor", description:"Hermetic scroll compressor, 5–30 kW, low noise", qtyEq:1, qtySys:"1 per unit (N+1 configuration)", mtbf:50000, life:"15 years", repTime:6, tech:2, supplier:"Copeland / Daikin / Uniflair OEM", ref:"ZH / ZF series" },
      { label:"T°/RH precision sensor (calibrated)", description:"High-accuracy temperature + humidity sensor, ±0.2°C / ±2% RH", qtyEq:2, qtySys:"2 per unit (supply + return)", mtbf:null, life:"Calibrate every year / replace every 5 yr", repTime:0.5, tech:1, supplier:"Vaisala / Rotronic / Honeywell", ref:"HMT120 / HC2-S / HIH-5030" },
      { label:"Electronic expansion valve (EEV)", description:"Precise refrigerant metering valve for stable ΔT", qtyEq:1, qtySys:"1 per circuit", mtbf:60000, life:"15 years", repTime:2, tech:1, supplier:"Alco / Danfoss / Sporlan", ref:"EX4 / ETS / SEI series" },
      { label:"Precision filter G4 (EC fan unit)", description:"Replaceable filter on air intake, fire-rated G4 class", qtyEq:2, qtySys:"2 per unit", mtbf:null, life:"Replace every 3 months", repTime:0.25, tech:1, supplier:"Camfil / Trox / OEM", ref:"Model-specific" },
      { label:"Control PCB + display", description:"Microprocessor controller with touchscreen, alarm relay and BACnet card", qtyEq:1, qtySys:"1 per unit", mtbf:80000, life:"15 years", repTime:2, tech:1, supplier:"Uniflair (Schneider) / Stulz / Airedale", ref:"Model-specific" },
    ]},
  ]},

  // ═══════════════════════════════════ FIRE ════════════════════════════════════
  { sys:"fire", label:"Fire Detection", icon:"🔥", assemblies:[
    { id:"smoke_det", label:"Optical Smoke Detector", description:"Addressable photoelectric smoke detector per EN 54-7", lrus:[
      { label:"Detector head (optical chamber)", description:"Photoelectric sensing chamber, addressable protocol (Apollo / Hochiki)", qtyEq:1, qtySys:"1 per 60–80 m² (EN 54 spacing)", mtbf:70000, life:"10 years (regulatory replacement)", repTime:0.25, tech:1, supplier:"Hochiki / Apollo / System Sensor", ref:"ESP-120CP / 55000-201" },
      { label:"Detector base (twist-lock socket)", description:"Standard 2-wire base with terminal block, compatible with head series", qtyEq:1, qtySys:"1 per detector", mtbf:null, life:"20 years", repTime:0.2, tech:1, supplier:"Hochiki / Apollo", ref:"YBN-R/3 / BASE-ABS" },
    ]},
    { id:"heat_det", label:"Rate-of-Rise Heat Detector", description:"Fixed temperature (58°C) + rate-of-rise detector per EN 54-5, for harsh environments", lrus:[
      { label:"Heat detector head (thermistor)", description:"Addressable combination detector, Cat A1R, 30 m² spacing", qtyEq:1, qtySys:"1 per 30 m²", mtbf:80000, life:"10 years", repTime:0.25, tech:1, supplier:"Hochiki / Apollo / Siemens", ref:"DFJ-ABS / 58000-200APO" },
      { label:"Detector base", description:"Same EN 54 base as smoke detector — interchangeable", qtyEq:1, qtySys:"1 per detector", mtbf:null, life:"20 years", repTime:0.2, tech:1, supplier:"Hochiki / Apollo", ref:"YBN-R/3" },
    ]},
    { id:"mcp", label:"Manual Call Point (MCP)", description:"Break-glass or push-button manual alarm initiation device per EN 54-11", lrus:[
      { label:"MCP housing + actuation element", description:"Resettable MCP, addressable, red RAL 3024, test key included", qtyEq:1, qtySys:"1 per fire exit / stairwell landing", mtbf:null, life:"15 years", repTime:0.5, tech:1, supplier:"Hochiki / Apollo / Bosch", ref:"YBO-R/3F / MCP740CP" },
      { label:"Break-glass element (consumable)", description:"Replacement glass for MCP after activation", qtyEq:1, qtySys:"Stock: 10% spare of installed quantity", mtbf:null, life:"Single use", repTime:0.1, tech:1, supplier:"Hochiki / Apollo", ref:"Model-specific" },
    ]},
    { id:"fscp", label:"Fire Safety Control Panel (FSCP)", description:"Addressable fire alarm control panel per EN 54-2 / EN 54-4 — system brain and reporting hub", lrus:[
      { label:"Standby battery (sealed lead-acid)", description:"12V 7Ah sealed lead-acid, 24h standby + 30 min alarm per EN 54-4", qtyEq:2, qtySys:"2 per panel (series 24V)", mtbf:null, life:"4 years", repTime:0.5, tech:1, supplier:"Yuasa / Vision / Fiamm", ref:"NP7-12 / FM1270" },
      { label:"Power supply unit (PSU 24V DC)", description:"Regulated 24V DC PSU module, redundant 230V AC input", qtyEq:1, qtySys:"1 per panel", mtbf:80000, life:"15 years", repTime:1, tech:1, supplier:"Elmdene / OEM", ref:"EN3-3B / Model-specific" },
      { label:"Signaling line circuit card (SLC loop card)", description:"Addressable loop card, up to 250 devices/loop, isolator on card", qtyEq:2, qtySys:"2–8 per panel (system size)", mtbf:100000, life:"15 years", repTime:1, tech:1, supplier:"Hochiki / Honeywell / Siemens", ref:"FN2001-A1 / FC420" },
      { label:"CPU / Display module", description:"Processor + LCD/LED display + keypad — main operator interface", qtyEq:1, qtySys:"1 per panel", mtbf:100000, life:"15 years", repTime:2, tech:1, supplier:"Hochiki / Notifier / Siemens", ref:"HCP-1008E / NFW2-100" },
      { label:"Output relay module", description:"Multi-relay output board for HVAC shutdown, door hold, elevator recall", qtyEq:1, qtySys:"1–4 per panel", mtbf:80000, life:"15 years", repTime:1, tech:1, supplier:"OEM / Hochiki", ref:"Model-specific" },
    ]},
    { id:"sounder", label:"Sounder + Visual Alarm Device (VAD)", description:"Combined audible (≥97 dB) and visible (Xenon strobe) alarm device per EN 54-3 / EN 54-23", lrus:[
      { label:"Sounder/strobe combined unit", description:"24V DC, red housing, max 97 dB at 1 m, max 30 m spacing", qtyEq:1, qtySys:"1 per zone area", mtbf:80000, life:"15 years", repTime:0.5, tech:1, supplier:"Cooper Wheelock / Hochiki / Apollo", ref:"E70 / CHS series" },
    ]},
    { id:"sprinkler", label:"Wet Pipe Sprinkler System / Hose Reel (FHC)", description:"Automatic fire suppression system and manual hose reel per NFPA 13 / EN 12845", lrus:[
      { label:"Sprinkler head (glass bulb, 68°C)", description:"Pendant or upright glass-bulb sprinkler, K80, 68°C activation", qtyEq:1, qtySys:"1 per 12 m² (coverage area)", mtbf:null, life:"20 years (or after activation)", repTime:0.5, tech:1, supplier:"Viking / Tyco (Johnson Controls) / Victaulic", ref:"VK102 / TY315 series" },
      { label:"Alarm valve + pressure switch", description:"Wet alarm valve with water motor gong and pressure switch", qtyEq:1, qtySys:"1 per zone (max 1000 heads)", mtbf:null, life:"25 years", repTime:4, tech:2, supplier:"Viking / Tyco / Victaulic", ref:"Model-specific" },
      { label:"Sprinkler zone control valve (OS&Y)", description:"Outside screw & yoke gate valve for isolation of sprinkler zone", qtyEq:1, qtySys:"1 per zone", mtbf:null, life:"25 years", repTime:2, tech:1, supplier:"Crane / Nibco / Victaulic", ref:"OS&Y series" },
    ]},
  ]},

  // ═══════════════════════════════════ TVS ═════════════════════════════════════
  { sys:"tvs", label:"Tunnel Ventilation System (TVS)", icon:"🌀", assemblies:[
    { id:"jet_fan", label:"Reversible Jet Fan", description:"Axial jet fan for longitudinal ventilation and smoke control per EN 12101-3", lrus:[
      { label:"3-phase induction motor (IE3, IP55, F class)", description:"TEFC motor 11–55 kW, Class F insulation, designed for 400°C/2h (fire mode)", qtyEq:1, qtySys:"1 per jet fan", mtbf:50000, life:"25 years", repTime:8, tech:3, supplier:"ABB / WEG / Siemens", ref:"M2BAX / W22 / 1LE series" },
      { label:"Fan rotor (impeller + hub)", description:"Aluminum alloy aerofoil-section rotor, dynamically balanced to G2.5", qtyEq:1, qtySys:"1 per jet fan", mtbf:null, life:"25 years (inspect every 5 yr)", repTime:8, tech:3, supplier:"Zitron / Systemair / Flakt", ref:"JAT / TJF series" },
      { label:"Motor bearings (DE + NDE)", description:"Deep groove ball bearings, high-temp grease, C3 clearance", qtyEq:2, qtySys:"2 per motor", mtbf:25000, life:"5–7 years", repTime:4, tech:2, supplier:"SKF / FAG / NSK", ref:"6312-2RS1/C3 / 6312-2ZR" },
      { label:"Shaft seal (V-ring / labyrinth)", description:"Rotating seal preventing bearing contamination", qtyEq:1, qtySys:"1 per motor shaft", mtbf:null, life:"5 years", repTime:2, tech:2, supplier:"SKF / Trelleborg", ref:"V-Ring / HSS series" },
      { label:"VFD — variable frequency drive", description:"Soft-start and speed control inverter with reversal contactor, 15–55 kW", qtyEq:1, qtySys:"1 per fan or group", mtbf:70000, life:"15 years", repTime:2, tech:1, supplier:"ABB / Schneider / Danfoss", ref:"ACS880 / Altivar 630 / VLT" },
      { label:"Anti-vibration suspension mounts", description:"Spring or rubber mounts for tunnel ceiling suspension — 4 per fan", qtyEq:4, qtySys:"4 per jet fan", mtbf:null, life:"10 years", repTime:4, tech:2, supplier:"Trelleborg / Mason Industries", ref:"SLR / VS series" },
    ]},
    { id:"damper", label:"Motorized Fire / Control Damper", description:"Multi-leaf motorized damper for tunnel smoke and air flow management", lrus:[
      { label:"Damper blade assembly", description:"Galvanized steel multi-leaf, spring-return, rated 600°C / 1h", qtyEq:1, qtySys:"1 per duct penetration", mtbf:null, life:"25 years", repTime:4, tech:2, supplier:"Halton / Trox / Actionair", ref:"FSD / FDMC series" },
      { label:"Spring-return actuator (fail-safe)", description:"230V AC actuator, 10–40 Nm, fail-safe closed, 15s travel time", qtyEq:1, qtySys:"1 per damper", mtbf:60000, life:"15 years", repTime:1, tech:1, supplier:"Belimo / Siemens / Honeywell", ref:"BF24-T / GCA / ML6420" },
      { label:"Thermal fuse (72°C / 93°C)", description:"Bi-fusible element releasing damper blade on heat activation", qtyEq:1, qtySys:"1 per damper — stock 10%", mtbf:null, life:"Single use", repTime:0.5, tech:1, supplier:"Isorast / OEM", ref:"72°C / 93°C rated" },
      { label:"Position feedback switches (open/closed)", description:"Micro-switches for BMS position monitoring, IP54", qtyEq:2, qtySys:"2 per actuator", mtbf:80000, life:"15 years", repTime:0.5, tech:1, supplier:"Belimo / Siemens", ref:"Model-specific" },
    ]},
    { id:"extraction_fan", label:"Smoke Extraction / Exhaust Fan", description:"Large axial or centrifugal fan for smoke extraction at 400°C/2h (EN 12101-3)", lrus:[
      { label:"High-temperature motor (F/H class, IP55)", description:"TEFC motor rated for 400°C/2h smoke extraction service", qtyEq:1, qtySys:"1 per extraction fan", mtbf:50000, life:"25 years", repTime:12, tech:3, supplier:"ABB / Leroy-Somer / Brook Crompton", ref:"HV / LS series" },
      { label:"Fan impeller (centrifugal / axial)", description:"Steel impeller, heat-resistant coating, balanced G2.5", qtyEq:1, qtySys:"1 per fan", mtbf:null, life:"20 years", repTime:12, tech:3, supplier:"Zitron / Flakt / Nuaire", ref:"Project-specific" },
      { label:"Shaft bearings (high-temperature)", description:"Angular contact or spherical roller bearings, high-temp grease (120°C+)", qtyEq:2, qtySys:"2 per fan", mtbf:20000, life:"3–5 years", repTime:6, tech:3, supplier:"SKF / FAG", ref:"NU220 / 6320-C3 series" },
      { label:"VFD drive", description:"15–200 kW VFD for speed control and soft start", qtyEq:1, qtySys:"1 per fan", mtbf:70000, life:"15 years", repTime:2, tech:1, supplier:"ABB / Danfoss", ref:"ACS880 / VLT series" },
    ]},
  ]},

  // ═══════════════════════════════ TUNNEL LIGHTING ═════════════════════════════
  { sys:"tunnel_light", label:"Tunnel Lighting", icon:"💡", assemblies:[
    { id:"tunnel_luminaire", label:"Tunnel LED Luminaire", description:"IP66 / IK10 LED luminaire for threshold and interior zones per EN 13201", lrus:[
      { label:"LED module / COB assembly", description:"High-efficacy LED module >140 lm/W, 4000K, CRI>80", qtyEq:1, qtySys:"1 per luminaire", mtbf:60000, life:"L80B10 >50,000h", repTime:0.5, tech:1, supplier:"Philips Lumileds / Cree / Osram", ref:"Fortimo / XHP series" },
      { label:"LED driver (constant current, DALI)", description:"CC LED driver, DALI/0-10V dimmable, PF>0.95, IP66", qtyEq:1, qtySys:"1 per luminaire", mtbf:50000, life:"10 years", repTime:0.5, tech:1, supplier:"Inventronics / Eldoled / Meanwell", ref:"EUM-075S / LPC-60" },
      { label:"Optical lens / anti-glare glass", description:"PC or tempered glass with tunnel-specific beam distribution", qtyEq:1, qtySys:"1 per luminaire", mtbf:null, life:"20 years (UV-stable)", repTime:0.5, tech:1, supplier:"LEDiL / Fraen / OEM", ref:"FR-LISA / project-specific" },
      { label:"Luminaire housing (die-cast Al, IP66)", description:"IP66 / IK10 powder-coated aluminum housing with stainless fixings", qtyEq:1, qtySys:"1 per luminaire", mtbf:null, life:"25 years", repTime:1, tech:2, supplier:"Schréder / Philips / Thorn", ref:"Altis / Tunnel LED series" },
    ]},
    { id:"light_panel", label:"Lighting Control Panel", description:"LV switchboard for tunnel lighting distribution, switching and DALI remote control", lrus:[
      { label:"Main MCCB (3P, 63–250A)", description:"Moulded case CB for panel main protection, 10 kA breaking capacity", qtyEq:1, qtySys:"1 per panel", mtbf:null, life:"25 years", repTime:1, tech:1, supplier:"Schneider / ABB / Siemens", ref:"NSX / Tmax / 3VA series" },
      { label:"Lighting contactor (4P, 40–100A)", description:"4-pole AC contactor for lighting group switching, 230V coil", qtyEq:6, qtySys:"4–16 per panel", mtbf:80000, life:"15 years / 1M ops", repTime:0.5, tech:1, supplier:"Schneider / ABB / Siemens", ref:"LC1D / AF / 3RT series" },
      { label:"DALI / astronomic lighting controller", description:"Programmable controller for adaptive threshold/interior zone management", qtyEq:1, qtySys:"1 per panel", mtbf:100000, life:"15 years", repTime:1, tech:1, supplier:"Schneider / Helvar / Tridonic", ref:"Multi 9 / 910 DALI / basicDIM" },
      { label:"Luminance photocell sensor", description:"Outdoor luminance sensor for adaptive tunnel entrance lighting control", qtyEq:2, qtySys:"1–2 per tunnel portal", mtbf:50000, life:"10 years", repTime:0.5, tech:1, supplier:"Schréder / Sick / OEM", ref:"LUXOMAT / Model-specific" },
    ]},
  ]},

  // ══════════════════════════════════ DEPOT LIGHTING ════════════════════════════
  { sys:"depot_light", label:"Depot Lighting", icon:"🏭", assemblies:[
    { id:"hb_led", label:"LED High-Bay / Linear Fixture", description:"Industrial LED luminaire for workshop, warehouse and office areas per EN 12464-1", lrus:[
      { label:"LED module (high-bay, >120 lm/W)", description:"High-power LED module 4000K, CRI>80, IP65", qtyEq:1, qtySys:"1 per luminaire", mtbf:70000, life:"L80B10 >70,000h", repTime:0.5, tech:1, supplier:"Philips / Osram / Ledvance", ref:"BY471P / Ecostyle series" },
      { label:"LED constant current driver", description:"DALI / 0-10V dimmable driver, PF>0.95, auto-dim on presence sensor", qtyEq:1, qtySys:"1 per luminaire", mtbf:50000, life:"10 years", repTime:0.5, tech:1, supplier:"Meanwell / Inventronics / Tridonic", ref:"HLG / EUM / LCAI series" },
      { label:"PC diffuser / lens cover (IP65)", description:"Polycarbonate sealed diffuser with anti-glare optic", qtyEq:1, qtySys:"1 per luminaire", mtbf:null, life:"15 years", repTime:0.25, tech:1, supplier:"OEM", ref:"Model-specific" },
    ]},
    { id:"emergency_light", label:"Self-Contained Emergency Lighting Unit (BAES)", description:"Maintained or non-maintained emergency luminaire with integral battery per IEC 60598-2-22", lrus:[
      { label:"NiCd / NiMH battery pack", description:"Rechargeable pack 3.6–9.6V, 1.6–3.5Ah, 3h rated autonomy", qtyEq:1, qtySys:"1 per emergency unit", mtbf:null, life:"4 years", repTime:0.25, tech:1, supplier:"SAFT / Yuasa / GP Batteries", ref:"VNT CS / NKK series" },
      { label:"LED light source module (1–5W)", description:"LED PCB assembly, 6500K or 4000K, min 1 lux at floor level", qtyEq:1, qtySys:"1 per unit", mtbf:50000, life:"Replace with battery cycle", repTime:0.25, tech:1, supplier:"OEM / Legrand / Schneider", ref:"Model-specific" },
      { label:"Electronic charge/test control board", description:"PCB for charge monitoring, self-test logic and DALI communication", qtyEq:1, qtySys:"1 per unit", mtbf:80000, life:"15 years", repTime:0.5, tech:1, supplier:"OEM / Legrand / Knightsbridge", ref:"Model-specific" },
      { label:"Auto-test / DALI monitoring module", description:"Automatic 1h test module with pass/fail LED and central report capability", qtyEq:1, qtySys:"1 per monitored unit", mtbf:100000, life:"15 years", repTime:0.5, tech:1, supplier:"Thorn / Zumtobel / Cooper", ref:"WG / Vigilante / Onlite" },
    ]},
  ]},

  // ════════════════════════════════════ PUMPS ═══════════════════════════════════
  { sys:"pumps", label:"Sump Pumps", icon:"💧", assemblies:[
    { id:"submersible", label:"Submersible Sump Pump", description:"Submersible sewage or drainage pump for tunnel and depot sump pits", lrus:[
      { label:"Submersible motor (IE2/IE3, IP68)", description:"Hermetically sealed squirrel cage motor, 0.5–15 kW, continuous duty", qtyEq:1, qtySys:"1 per pump unit", mtbf:40000, life:"15–20 years", repTime:4, tech:2, supplier:"Grundfos / Flygt (Xylem) / KSB", ref:"AP / N-pump / SEWATEC series" },
      { label:"Vortex impeller (CI / SS)", description:"Cast iron or SS vortex impeller for solids-handling", qtyEq:1, qtySys:"1 per pump", mtbf:null, life:"5–10 years", repTime:3, tech:2, supplier:"Grundfos / Flygt / KSB", ref:"OEM model-specific" },
      { label:"Mechanical seal (SiC/SiC double seal)", description:"Double mechanical seal with water-oil interface, SiC faces", qtyEq:1, qtySys:"1 per pump", mtbf:20000, life:"3–5 years", repTime:2, tech:2, supplier:"John Crane / Burgmann / AES", ref:"Type 1 / M7N series" },
      { label:"Float level switch (start + high alarm)", description:"Mechanical float or radar level switch for auto start/stop", qtyEq:2, qtySys:"2 per sump", mtbf:30000, life:"5–7 years", repTime:0.5, tech:1, supplier:"Flygt / WIKA / OEM", ref:"ENM-10 / LLS series" },
      { label:"Non-return check valve (DN40–DN100)", description:"Swing or dual-disc NRV on pump discharge", qtyEq:1, qtySys:"1 per pump", mtbf:null, life:"10 years", repTime:1, tech:1, supplier:"Crane / Valpes / Gestra", ref:"WCB / F16 series" },
      { label:"IP68 cable entry gland", description:"Stainless steel gland for submersible motor cable sealing", qtyEq:1, qtySys:"1 per pump", mtbf:null, life:"15 years", repTime:1, tech:1, supplier:"Roxtec / Hawke", ref:"RM / EX-e series" },
    ]},
    { id:"pump_panel", label:"Pump Control Panel (PCP)", description:"Pump starter and protection panel with auto-alternation, alarms and BMS outputs", lrus:[
      { label:"Motor contactor (DOL starter, 9–95A)", description:"3P contactor with aux contacts for pump start/stop", qtyEq:2, qtySys:"2 per panel (1 per pump)", mtbf:80000, life:"15 years / 1M ops", repTime:0.5, tech:1, supplier:"Schneider / ABB / Siemens", ref:"LC1D / AF / 3RT series" },
      { label:"Thermal overload relay (adjustable)", description:"Bi-metallic or electronic motor protection relay", qtyEq:2, qtySys:"2 per panel", mtbf:100000, life:"15 years", repTime:0.5, tech:1, supplier:"Schneider / ABB / Siemens", ref:"LRD / TA / 3RU series" },
      { label:"PLC / dedicated pump controller", description:"Micro-PLC with pump alternation, alarm relay and SCADA interface", qtyEq:1, qtySys:"1 per panel", mtbf:100000, life:"15 years", repTime:2, tech:1, supplier:"Schneider / Siemens / Allen-Bradley", ref:"Zelio / LOGO! / Micro820" },
      { label:"24V DC DIN-rail PSU", description:"Regulated DIN-rail power supply for relay coils and PLC", qtyEq:1, qtySys:"1 per panel", mtbf:80000, life:"10 years", repTime:0.5, tech:1, supplier:"Phoenix Contact / Murr / Wago", ref:"QUINT / 85.250.060 / 787 series" },
    ]},
  ]},

  // ══════════════════════════════════ ESCALATORS ════════════════════════════════
  { sys:"escalator", label:"Escalators", icon:"🪜", assemblies:[
    { id:"drive_unit", label:"Drive Unit (Motor + Gearbox)", description:"Main drive assembly providing tractive effort to step chain via reduction gearbox and drive shaft", lrus:[
      { label:"AC induction motor (IE3, 7.5–22 kW)", description:"3-phase TEFC motor, Class F, IMB3 or B35 mounting", qtyEq:1, qtySys:"1 per escalator", mtbf:50000, life:"25 years", repTime:8, tech:3, supplier:"ABB / Siemens / WEG", ref:"M2BAX 132 / 1LE / W22" },
      { label:"Helical / worm gearbox", description:"Single or double reduction gearbox, oil-lubricated, output to drive sprocket", qtyEq:1, qtySys:"1 per escalator", mtbf:60000, life:"25 years", repTime:12, tech:3, supplier:"Bonfiglioli / Nord / SEW-Eurodrive", ref:"W / SK / R series" },
      { label:"Gearbox oil (ISO VG 220 synthetic)", description:"Synthetic gear oil – 5–10 L, drained and refilled every 2 years", qtyEq:1, qtySys:"5–10 L per escalator", mtbf:null, life:"2 years or 20,000h", repTime:1, tech:1, supplier:"Shell / Mobil / Klüber", ref:"Omala S4 WE / SHC 630" },
      { label:"Motor bearings (DE + NDE)", description:"Cylindrical roller or deep groove ball bearings, motor end shields", qtyEq:2, qtySys:"2 per motor", mtbf:30000, life:"5–8 years", repTime:4, tech:2, supplier:"SKF / FAG / NSK", ref:"6310-2RS1 / 6312-C3" },
      { label:"Drive shaft + flexible coupling", description:"Solid steel shaft coupling gearbox output to main drive sprocket", qtyEq:1, qtySys:"1 per escalator", mtbf:null, life:"25 years", repTime:8, tech:3, supplier:"OEM – KONE / Schindler / Otis", ref:"OEM model-specific" },
    ]},
    { id:"brake", label:"Electromagnetic Brake", description:"Spring-applied, electrically-released brake per EN 115-1 §5.4 stopping requirements", lrus:[
      { label:"Brake friction pad / lining", description:"Sintered or organic friction lining, 8–12 mm nominal thickness", qtyEq:2, qtySys:"2 pads per brake (1 set)", mtbf:null, life:"3–5 years (load dependent)", repTime:2, tech:2, supplier:"KONE / Knorr-Bremse / OEM", ref:"OEM / friction grade 110" },
      { label:"Electromagnet coil (24V or 48V DC)", description:"DC coil for brake release, Class H encapsulation", qtyEq:1, qtySys:"1 per brake", mtbf:70000, life:"15 years", repTime:2, tech:2, supplier:"Mayr / Kendrion / OEM", ref:"ROBA-stop / CNE series" },
      { label:"Return compression spring set", description:"Springs ensuring fail-safe spring-applied braking force", qtyEq:4, qtySys:"4 per brake", mtbf:null, life:"10 years or at overhaul", repTime:1, tech:2, supplier:"OEM", ref:"OEM model-specific" },
    ]},
    { id:"step_chain", label:"Step Chain Assembly", description:"Roller chain linking all steps — transmits tractive force from drive sprocket to return sprocket", lrus:[
      { label:"Step chain (parallel pair)", description:"Precision bush roller chain, pitch 133.33 mm, high-carbon steel, heat-treated", qtyEq:2, qtySys:"2 chains per escalator", mtbf:null, life:">80,000h or >2% elongation", repTime:16, tech:3, supplier:"KONE / Schindler parts / Escalator Supply", ref:"OEM model-specific" },
      { label:"Step roller (polyurethane tread)", description:"PU-tread steel-core step roller, 80–100 mm diameter", qtyEq:4, qtySys:"4 per step × number of steps", mtbf:null, life:"5–10 years", repTime:0.5, tech:1, supplier:"OEM / Hollister Whitney", ref:"Model-specific" },
      { label:"Drive sprocket (main)", description:"Hardened steel drive sprocket, factory-matched to chain pitch", qtyEq:1, qtySys:"1 per escalator (bottom)", mtbf:null, life:"15–20 years", repTime:8, tech:3, supplier:"OEM – KONE / Schindler", ref:"OEM model-specific" },
      { label:"Return / tension sprocket (adjustable)", description:"Sprocket with tensioning mechanism for chain elongation compensation", qtyEq:1, qtySys:"1 per escalator (top)", mtbf:null, life:"15–20 years", repTime:6, tech:2, supplier:"OEM", ref:"OEM model-specific" },
    ]},
    { id:"handrail_sys", label:"Handrail System", description:"Continuous rubber/polyurethane handrail with synchronized drive ensuring ±2% speed match to steps", lrus:[
      { label:"Handrail (rubber / polyurethane)", description:"Continuous rubber handrail, UV-resistant, antistatic, customer profile", qtyEq:2, qtySys:"2 per escalator (one each side)", mtbf:null, life:"10–15 years", repTime:8, tech:2, supplier:"Semperit / Sievert Larsen", ref:"F65-C-OEM / Model-specific" },
      { label:"Handrail drive roller set", description:"Friction drive rollers pressing against inner handrail surface", qtyEq:6, qtySys:"6 per handrail drive assembly", mtbf:null, life:"5–7 years", repTime:2, tech:1, supplier:"OEM", ref:"OEM model-specific" },
      { label:"Inner guide rail (C-profile steel)", description:"Internal guide rail keeping handrail on track below balustrade", qtyEq:2, qtySys:"Full length × 2 sides", mtbf:null, life:"25 years", repTime:8, tech:2, supplier:"OEM", ref:"OEM model-specific" },
    ]},
    { id:"comb", label:"Entry Comb / Comb Plate", description:"Stationary comb meshing with step grooves at landings to prevent entrapment per EN 115-1 §5.5", lrus:[
      { label:"Comb plate segment (landing)", description:"Highlighted comb plate, aluminum or reinforced nylon teeth", qtyEq:1, qtySys:"2 per escalator (top + bottom)", mtbf:null, life:"5–10 years", repTime:1, tech:1, supplier:"OEM – KONE / Schindler / Otis", ref:"OEM model-specific" },
      { label:"Replacement comb teeth (set of 10)", description:"Snap-in replacement teeth for individual broken tooth repair", qtyEq:20, qtySys:"Stock: 1 set per escalator", mtbf:null, life:"3–5 years per tooth", repTime:0.5, tech:1, supplier:"OEM / Escalator Supply Ltd", ref:"OEM color-coded" },
      { label:"Comb plate LED strip lighting", description:"Integrated LED for safety highlighting of comb plate edge", qtyEq:1, qtySys:"2 per escalator (top + bottom)", mtbf:40000, life:"5 years", repTime:0.5, tech:1, supplier:"OEM / LED strip supplier", ref:"Model-specific" },
    ]},
    { id:"safety_dev", label:"Safety Devices (EN 115-1)", description:"Mandatory safety systems ensuring passenger protection per EN 115-1 — regulatory compliance required", lrus:[
      { label:"Overspeed governor (centrifugal)", description:"Mechanical centrifugal governor triggering emergency stop at >20% overspeed", qtyEq:1, qtySys:"1 per escalator", mtbf:100000, life:"25 years", repTime:4, tech:2, supplier:"OEM – KONE / Schindler", ref:"OEM model-specific" },
      { label:"Anti-reversal pawl + ratchet", description:"Mechanical anti-reversal device on main drive shaft", qtyEq:1, qtySys:"1 per escalator", mtbf:100000, life:"25 years", repTime:4, tech:2, supplier:"OEM", ref:"OEM model-specific" },
      { label:"Step level safety switch (proximity)", description:"Proximity sensor detecting step vertical displacement (broken step)", qtyEq:2, qtySys:"2 per escalator (top + bottom)", mtbf:60000, life:"10 years", repTime:1, tech:1, supplier:"Sick / Omron / OEM", ref:"IM12 / E2E series" },
      { label:"Emergency stop push-button (E-stop)", description:"Red mushroom-head, self-latching, at each landing — IP54", qtyEq:2, qtySys:"2 per escalator", mtbf:null, life:"15 years", repTime:0.5, tech:1, supplier:"Schmersal / Eaton / Schneider", ref:"ZB5AS844 / M22 series" },
      { label:"Skirt deflector safety switch", description:"Micro-switch for passenger entrapment detection at step/skirt gap", qtyEq:4, qtySys:"4 per escalator (2 each side)", mtbf:60000, life:"10 years", repTime:0.5, tech:1, supplier:"OEM / Honeywell", ref:"V7 / Model-specific" },
    ]},
    { id:"esc_panel", label:"Control Panel + VFD Drive", description:"Main electrical panel: PLC, VFD, safety relays, remote monitoring and BMS interface", lrus:[
      { label:"Variable frequency drive (VFD), 7.5–22 kW", description:"Vector control VFD for smooth start/stop and energy saving", qtyEq:1, qtySys:"1 per escalator", mtbf:70000, life:"15 years", repTime:2, tech:1, supplier:"ABB / Danfoss / Schneider", ref:"ACS880 / VLT / Altivar 630" },
      { label:"Safety relay (SIL2 / Cat.3, EN ISO 13849)", description:"Dual-channel safety relay for E-stop loop monitoring", qtyEq:2, qtySys:"2 per panel", mtbf:100000, life:"15 years", repTime:0.5, tech:1, supplier:"Pilz / Schmersal / Banner", ref:"PNOZ X / SRB / SR103 series" },
      { label:"Escalator PLC controller", description:"Dedicated or general-purpose PLC with all safety and operation I/O", qtyEq:1, qtySys:"1 per escalator", mtbf:100000, life:"15 years", repTime:2, tech:1, supplier:"Siemens / Mitsubishi / OEM", ref:"S7-1200 / FX5U / OEM" },
      { label:"Main circuit breaker (MCB 3P, 32–80A)", description:"3P MCB for escalator panel isolation, 10 kA", qtyEq:1, qtySys:"1 per panel", mtbf:null, life:"25 years", repTime:0.5, tech:1, supplier:"Schneider / ABB / Siemens", ref:"iC60 / S200 / 5SY series" },
      { label:"VFD cooling fan filter (replaceable)", description:"Dust filter for VFD cabinet forced ventilation — clean every 3 months", qtyEq:1, qtySys:"1 per VFD enclosure", mtbf:null, life:"Replace every 6 months", repTime:0.25, tech:1, supplier:"Rittal / Eldon / OEM", ref:"SK 3240 / Model-specific" },
    ]},
  ]},
];

// ─── LRU INDICATIVE PRICE DATABASE (€ excl. VAT, European B2B market 2024-2025)
// Sources: asb-drives.eu (ABB VFDs), topfiltre.com/europeventilation.com (filters),
//          homeguide.com/hvac.com (PCB), Belimo/Zoro ($→€ @0.92), sectoral knowledge.
// All prices are indicative — adjust to your actual contracted prices.
const LRU_PRICES = {
  // ── SPLIT ──
  "Air filter (G4 class)":                      15,
  "Condensate pan + drain pipe":                 55,
  "Indoor fan motor (DC brushless)":            145,
  "Electronic expansion valve (EEV)":           220,
  "PCB control board (indoor unit)":            280,
  "Scroll compressor (outdoor unit)":           980,
  "Outdoor fan motor + propeller":              175,
  "Filter drier (liquid line)":                  30,
  "Run capacitor (fan / compressor)":            18,
  "Refrigerant charge (R410A / R32)":            22,   // €/kg
  // ── VRV/VRF ──
  "Inverter scroll compressor":                2800,
  "4-way reversing valve":                      320,
  "EEV – branch box":                           250,
  "Oil separator":                              450,
  "Outdoor unit PCB (inverter board)":          580,
  "HP / LP pressure switches":                   85,
  "POE compressor oil":                          45,
  // ── AHU ──
  "Pre-filter G4 (EU4)":                         22,
  "Fine filter F7 (ePM1 55%)":                   90,
  "Supply fan motor (EC / IE3)":               1200,
  "Return fan motor (EC / IE3)":               1200,
  "V-belt drive set":                            45,
  "Cooling coil (chilled water)":              3500,
  "Heating coil (LPHW)":                       2800,
  "Motorized 3-way valve + actuator":           420,   // Belimo LMB24 ~€200 actuator + valve
  "Variable frequency drive (VFD)":            1950,   // ACH580 15 kW = €1707, avg ~€1950
  "AHU control panel + T°/RH/DP sensors":      4800,
  // ── CHILLER ──
  "Scroll / screw compressor":                 6500,
  "Plate heat exchanger (evaporator)":         3200,
  "Air-cooled condenser coil + fans":          4500,
  "Primary circulation pump":                  1100,
  "Expansion vessel + safety valve":            280,
  "Filter drier (refrigerant circuit)":          95,
  "Chiller microprocessor controller":         3800,
  // ── PRECISION COOLING ──
  "Precision scroll compressor":               3200,
  "T°/RH precision sensor (calibrated)":        480,
  "Electronic expansion valve (EEV)":           280,   // duplicate label handled by assembly context
  "Precision filter G4 (EC fan unit)":           28,
  "Control PCB + display":                      950,
};

// ─── SPARE PARTS UTILITIES ───────────────────────────────────────────────────

function parseLifeToYears(life) {
  if (!life) return null;
  const s = life.toLowerCase();
  if (s.includes("single use")) return null;
  if (s.includes("3 month")) return 0.25;
  if (s.includes("6 month")) return 0.5;
  const rangeMatch = s.match(/(\d+)[–\-](\d+)\s*year/);
  if (rangeMatch) return (parseInt(rangeMatch[1]) + parseInt(rangeMatch[2])) / 2;
  const yearMatch = s.match(/[>≥]?\s*(\d+)\s*[,\s]?\d*\s*year/);
  if (yearMatch) return parseInt(yearMatch[1]);
  return null;
}

function computeInstalledQty(buildings) {
  const qty = {};
  buildings.forEach(b => {
    b.zones.forEach(z => {
      const totalSurface = z.surface * z.floors;
      (HVAC_SIZING_MAP[z.type] || []).forEach(m => {
        const count = m.method === "perM2"
          ? Math.max(1, Math.ceil(totalSurface * m.rate))
          : Math.ceil(m.rate);
        qty[m.assembly] = (qty[m.assembly] || 0) + count;
      });
    });
  });
  return qty;
}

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
    oui:        { color: T.green, bg: T.greenGlow, label: "YES" },
    non:        { color: T.textMuted, bg: T.surfHigh, label: "NO" },
    "hors-gel": { color: T.amber, bg: T.amberGlow, label: "FROST" },
    "précision":{ color: T.cyan, bg: T.cyanGlow, label: "PRECISION" },
    option:     { color: T.amber, bg: T.amberGlow, label: "OPTION" },
    "forcée":   { color: T.cyanText, bg: T.cyanGlow, label: "FORCED" },
    naturelle:  { color: T.textDim, bg: T.surfHigh, label: "NATURAL" },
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
    primary: { background: T.gradCyan, color: "#ffffff", border: "none", boxShadow: `0 4px 12px ${T.cyanGlow}` },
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
      background: T.surfLow, borderRadius: 10, padding: 20,
      borderLeft: accent ? `4px solid ${accent}` : "none",
      boxShadow: "0 1px 4px rgba(15,23,42,0.06), 0 4px 16px rgba(15,23,42,0.04)",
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
    <div style={{ padding: 14, borderRadius: 8, background: T.surfHigh, marginBottom: 8, border: `1px solid ${T.ghost}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: T.white }}>{zt.icon} {zone.name || zt.label}</span>
        <Btn variant="danger" small onClick={onDelete}>✕ Delete</Btn>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
        <Input label="Zone name" type="text" value={zone.name} onChange={v => onChange({ ...zone, name: v })} placeholder={zt.label} />
        <Select label="Type" value={zone.type} onChange={v => onChange({ ...zone, type: v })}
          options={zoneTypes.map(z => ({ value: z.id, label: `${z.icon} ${z.label}` }))} />
        <Input label="Area" value={zone.surface} onChange={v => onChange({ ...zone, surface: v })} unit="m²" min={1} />
        <Input label="Height" value={zone.height} onChange={v => onChange({ ...zone, height: v })} unit="m" min={2} max={30} step={0.5} />
        <Input label="Floors" value={zone.floors} onChange={v => onChange({ ...zone, floors: v })} min={1} max={20} />
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Offices/floor" value={zone.officesPerFloor} onChange={v => onChange({ ...zone, officesPerFloor: v })} min={0} />
        )}
        {(zone.type === "bureau" || zone.type === "salle_reunion") && (
          <Input label="Office area" value={zone.officeSurface} onChange={v => onChange({ ...zone, officeSurface: v })} unit="m²" min={5} />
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
    <Card title={`🏗️ ${building.name || "Unnamed building"}`}
      accent={category === "depot" ? T.cyan : T.amber}
      actions={<Btn variant="danger" small onClick={onDelete}>Delete building</Btn>}
      style={{ marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <Input label="Building name" type="text" value={building.name} onChange={v => onChange({ ...building, name: v })} placeholder="e.g. Building A" />
        <Input label="Total area" value={building.totalSurface} onChange={v => onChange({ ...building, totalSurface: v })} unit="m²" min={0} />
      </div>
      <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: T.textDim, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "0.06em", textTransform: "uppercase" }}>Zones ({building.zones.length})</span>
        <Btn variant="secondary" small onClick={addZone}>+ Add zone</Btn>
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
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Add buildings and zones to view the HVAC matrix.</p>;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
        <thead>
          <tr>
            {["Building", "Zone", "Type", "Area", "Heating", "Cooling", "Ventilation", "Heating Equip.", "Cooling Equip.", "Ventilation Type"].map(h => (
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
                <td style={{ padding: "8px" }}><Badge>{[...ZONE_TYPES.depot, ...ZONE_TYPES.station].find(t => t.id === z.type)?.label || z.type}</Badge></td>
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
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Add buildings and zones to perform sizing calculations.</p>;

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
          { label: "Total Area", value: `${totals.surface.toLocaleString()} m²`, color: T.cyan },
          { label: "Cooling Load", value: fmtKW(totals.coolW), color: T.cyanText },
          { label: "Heating Load", value: fmtKW(totals.heatW), color: T.amber },
          { label: "Cooling Tonnage", value: `${totals.tons.toFixed(1)} TR`, color: T.cyan },
          { label: "Total Air Flow", value: fmtM3(totals.airFlow), color: T.green },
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
              {["Building", "Zone", "Area", "Volume", "W/m² cool", "Cooling Load", "W/m² heat", "Heating Load", "TR", "Air Flow", "T° Summer", "T° Winter"].map(h => (
                <th key={h} style={{ textAlign: ["Building", "Zone"].includes(h) ? "left" : "right", padding: "10px 6px", color: T.textMuted, fontWeight: 600, whiteSpace: "nowrap", borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk', sans-serif", fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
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
  if (allZones.length === 0) return <p style={{ color: T.textDim, textAlign: "center", padding: 40 }}>Add buildings and zones.</p>;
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
        recs.push({ cat: "Heating", equip: "Gas/elec. unit heaters", puissance: `${(totalHeat / 1000).toFixed(0)} kW total`, qty: `${qty} unit(s) of ~${Math.ceil(totalHeat / qty / 1000)} kW`, prio: "High" });
        if (totalSurface > 500) recs.push({ cat: "Heating", equip: "IR radiant panels (supplement)", puissance: "Spot zones", qty: "As per workstations", prio: "Medium" });
      } else {
        const hKW = totalHeat / 1000, cKW = totalCool / 1000;
        if (cKW > 0 && type !== "sanitaire") {
          recs.push({ cat: "Heat./Cool.", equip: mx.coolingType || "Reversible heat pump", puissance: `Cool: ${cKW.toFixed(1)} kW / Heat: ${hKW.toFixed(1)} kW`, qty: totalCool > 50000 ? "Centralized system" : `${Math.max(1, Math.ceil(cKW / 14))} unit(s)`, prio: "High" });
        } else {
          recs.push({ cat: "Heating", equip: mx.heatingType, puissance: `${hKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 20))} radiators`, prio: "High" });
        }
      }
    }
    if (mx.heating === "hors-gel") recs.push({ cat: "Frost Prot.", equip: "Frost-protection convectors", puissance: `${(totalHeat / 1000).toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(totalSurface / 30))} convector(s)`, prio: "Low" });
    if ((mx.cooling === "oui" || mx.cooling === "précision") && !(mx.heating === "oui" && type !== "atelier" && type !== "sanitaire")) {
      const cKW = totalCool / 1000, tons = totalCool / 3517;
      if (mx.cooling === "précision") recs.push({ cat: "Cooling", equip: "Precision unit (Uniflair / Schneider)", puissance: `${cKW.toFixed(1)} kW / ${tons.toFixed(1)} TR`, qty: `${Math.max(2, Math.ceil(cKW / 30))} units (N+1)`, prio: "Critical" });
      else if (cKW > 100) recs.push({ cat: "Cooling", equip: "Chilled water chiller", puissance: `${cKW.toFixed(1)} kW / ${tons.toFixed(1)} TR`, qty: "1 unit + 1 standby", prio: "High" });
      else recs.push({ cat: "Cooling", equip: mx.coolingType || "DX splits", puissance: `${cKW.toFixed(1)} kW`, qty: `${Math.max(1, Math.ceil(cKW / 7))} split(s)`, prio: "High" });
    }
    if (mx.ventilation === "forcée" || mx.ventilation === "ECS/TVS") {
      recs.push({ cat: "Ventilation", equip: mx.ventType, puissance: "As per volume", qty: type === "atelier" ? "Exhaust fans + AHU" : "AHU / HRV", prio: "High" });
    }
    return recs;
  };

  const prioColor = { Critical: T.red, High: T.amber, Medium: T.cyanText, Low: T.textDim };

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
                  {["Category", "Equipment", "Power / Capacity", "Quantity", "Priority"].map(h => (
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
                {recs.length === 0 && <tr><td colSpan={5} style={{ padding: 16, textAlign: "center", color: T.textMuted }}>No HVAC equipment required.</td></tr>}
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
      <Card title="📊 Global Summary" accent={T.cyan}
        subtitle={`Climate zone: ${cz.label} — Winter: ${cz.tExtHiver}°C / Summer: ${cz.tExtEte}°C`}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 24 }}>
          {[
            { l: "Buildings", v: buildings.length, c: T.cyan },
            { l: "Zones", v: grand.zones, c: T.cyan },
            { l: "Area", v: grand.surface.toLocaleString(), u: "m²", c: T.text },
            { l: "Cooling Load", v: (grand.cool / 1000).toFixed(0), u: "kW", c: T.cyanText },
            { l: "Heating Load", v: (grand.heat / 1000).toFixed(0), u: "kW", c: T.amber },
            { l: "Tonnage", v: (grand.cool / 3517).toFixed(1), u: "TR", c: T.cyan },
            { l: "Air Flow", v: Math.round(grand.air).toLocaleString(), u: "m³/h", c: T.green },
          ].map(k => (
            <div key={k.l} style={{ padding: 14, borderRadius: 6, background: T.surfHigh, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4, fontFamily: "'Space Grotesk'" }}>{k.l}</div>
              <span style={{ fontSize: 24, fontWeight: 800, color: k.c, fontFamily: "'JetBrains Mono'" }}>{k.v}</span>
              {k.u && <span style={{ fontSize: 11, color: T.textDim, marginLeft: 4 }}>{k.u}</span>}
            </div>
          ))}
        </div>

        <h4 style={{ color: T.white, fontSize: 13, margin: "20px 0 12px", fontFamily: "'Space Grotesk'", letterSpacing: "0.04em", textTransform: "uppercase" }}>Detail by building</h4>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
          <thead>
            <tr>
              {["Building", "Zones", "Area (m²)", "Cooling (kW)", "Heating (kW)", "TR", "Air Flow"].map(h => (
                <th key={h} style={{ textAlign: h === "Building" ? "left" : "right", padding: "8px 6px", color: T.textMuted, fontWeight: 600, borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk'", fontSize: 9, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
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

      <Card title="📐 Calculation Assumptions" accent={T.amber} style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, color: T.textDim, lineHeight: 1.8 }}>
          <p style={{ margin: "0 0 8px" }}>Thermal loads estimated using <strong style={{ color: T.text }}>empirical rules (W/m²)</strong> in line with ASHRAE guidelines.</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 10 }}>
            <thead>
              <tr>
                {["Type", "Cool W/m²", "Heat W/m²", "ACH", "T° Summer", "T° Winter"].map(h => (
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
            Climate factors — Winter: ×{heatFactor.toFixed(2)} / Summer: ×{coolFactor.toFixed(2)} for {cz.label}
          </p>
        </div>
      </Card>
    </div>
  );
}

// ─── MAINTENANCE VIEW ────────────────────────────────────────────────────────

function MaintenanceView({ module }) {
  const [filterFreq, setFilterFreq] = useState("all");
  const [search, setSearch] = useState("");

  const FREQ_OPTIONS = [
    { value:"all", label:"All frequencies" },
    { value:"4", label:"Monthly (4 wks)" },
    { value:"13", label:"Quarterly (13 wks)" },
    { value:"26", label:"Semi-annual (26 wks)" },
    { value:"52", label:"Annual (52 wks)" },
    { value:"104", label:"Biennial (104 wks)" },
    { value:"520", label:"Long-term (>2 years)" },
  ];

  const planTasks = MAINTENANCE_PLAN.filter(t => t.sys === module);

  const filtered = planTasks.filter(t => {
    if (filterFreq !== "all") {
      if (filterFreq === "520") { if (t.freq < 104) return false; }
      else { if (String(t.freq) !== filterFreq) return false; }
    }
    if (search && !t.tache.toLowerCase().includes(search.toLowerCase()) && !t.equip.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // KPIs scoped to this module
  const annualTasks = planTasks.reduce((acc, t) => acc + 52 / t.freq, 0);
  const annualHours = planTasks.reduce((acc, t) => acc + (52 / t.freq) * t.duree * t.tech, 0);
  const byEquip = Object.values(planTasks.reduce((acc, t) => {
    if (!acc[t.equip]) acc[t.equip] = { equip: t.equip, icon: t.icon, hours: 0, count: 0 };
    acc[t.equip].hours += (52 / t.freq) * t.duree * t.tech;
    acc[t.equip].count++;
    return acc;
  }, {}));

  const freqColor = (f) => FREQ_COLOR[f] || "#6b7280";
  const freqLabel = (f) => FREQ_LABEL[f] || `${f} sem.`;

  return (
    <div>
      {/* ── KPI GLOBAUX ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px,1fr))", gap:10, marginBottom:24 }}>
        {[
          { label:"Total tasks", value: planTasks.length, unit:"", color: T.cyan },
          { label:"Interventions / year", value: Math.round(annualTasks), unit:"", color: T.cyanText },
          { label:"Technician-hours / year", value: Math.round(annualHours), unit:"h", color: T.amber },
          { label:"FTE required", value: Math.ceil(annualHours / 48 / 46), unit:"FTE", color: T.green },
        ].map(k => (
          <div key={k.label} style={{ padding:16, borderRadius:8, background:T.surfLow, textAlign:"center", boxShadow:"0 1px 4px rgba(15,23,42,0.06)", borderLeft:`4px solid ${k.color}` }}>
            <div style={{ fontSize:10, color:T.textMuted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6, fontFamily:"'Space Grotesk'" }}>{k.label}</div>
            <div style={{ fontSize:22, fontWeight:800, color:k.color, fontFamily:"'JetBrains Mono'" }}>{k.value}<span style={{ fontSize:13, marginLeft:4, color:T.textDim }}>{k.unit}</span></div>
          </div>
        ))}
      </div>

      {/* ── CHARGES PAR ÉQUIPEMENT ── */}
      <Card title="⏱ Annual maintenance workload by equipment" accent={T.cyan} style={{ marginBottom:20 }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(220px,1fr))", gap:10 }}>
          {byEquip.map(s => {
            const pct = annualHours > 0 ? Math.round(s.hours / annualHours * 100) : 0;
            return (
              <div key={s.equip} style={{ padding:"12px 14px", borderRadius:8, background:T.surfHigh, border:`1px solid ${T.ghost}` }}>
                <div style={{ fontSize:12, fontWeight:700, color:T.white, marginBottom:8 }}>{s.icon} {s.equip}</div>
                <div style={{ fontSize:11, color:T.textDim, marginBottom:6 }}>{s.count} tasks · <strong style={{ color:T.amber }}>{Math.round(s.hours)} tech-h/year</strong></div>
                <div style={{ height:6, borderRadius:3, background:T.surfBright, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${pct}%`, borderRadius:3, background:T.gradCyan }} />
                </div>
                <div style={{ fontSize:10, color:T.textMuted, marginTop:4, textAlign:"right" }}>{pct}%</div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ── FILTRES ── */}
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:16, alignItems:"flex-end" }}>
        <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
          <span style={{ fontSize:10, color:T.textDim, fontFamily:"'Space Grotesk'", letterSpacing:"0.05em", textTransform:"uppercase" }}>Frequency</span>
          <select value={filterFreq} onChange={e => setFilterFreq(e.target.value)}
            style={{ padding:"7px 10px", borderRadius:6, background:T.surfLow, color:T.text, fontSize:12, border:`1px solid ${T.ghost}`, outline:"none", fontFamily:"'Space Grotesk'" }}>
            {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:4, flex:1, minWidth:200 }}>
          <span style={{ fontSize:10, color:T.textDim, fontFamily:"'Space Grotesk'", letterSpacing:"0.05em", textTransform:"uppercase" }}>Search</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Equipment or task…"
            style={{ padding:"7px 10px", borderRadius:6, background:T.surfLow, color:T.text, fontSize:12, border:`1px solid ${T.ghost}`, outline:"none", fontFamily:"'Space Grotesk'" }} />
        </div>
        <div style={{ fontSize:11, color:T.textDim, alignSelf:"flex-end", paddingBottom:8 }}>{filtered.length} task(s) displayed</div>
      </div>

      {/* ── TABLE ── */}
      <div style={{ background:T.surfLow, borderRadius:10, boxShadow:"0 1px 4px rgba(15,23,42,0.06)", overflow:"hidden" }}>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
            <thead>
              <tr style={{ background:T.surfHigh }}>
                {["System", "Equipment", "Task description", "Frequency", "Duration (h)", "Technicians", "Parts / Consumables"].map(h => (
                  <th key={h} style={{ textAlign:"left", padding:"11px 10px", color:T.textMuted, fontWeight:700, whiteSpace:"nowrap",
                    borderBottom:`1px solid ${T.ghost}`, fontFamily:"'Space Grotesk'", fontSize:10, letterSpacing:"0.06em", textTransform:"uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, i) => (
                <tr key={i} style={{ borderBottom:`1px solid ${T.ghostLight}`, background: i % 2 === 1 ? T.surfHigh + "60" : "transparent" }}
                  onMouseEnter={e => e.currentTarget.style.background = T.cyanGlow}
                  onMouseLeave={e => e.currentTarget.style.background = i % 2 === 1 ? T.surfHigh + "60" : "transparent"}>
                  <td style={{ padding:"10px 10px", whiteSpace:"nowrap" }}>
                    <Badge color={T.cyan} bg={T.cyanGlow}>{t.icon} {t.cat}</Badge>
                  </td>
                  <td style={{ padding:"10px 10px", color:T.white, fontWeight:600, fontSize:11, minWidth:180 }}>{t.equip}</td>
                  <td style={{ padding:"10px 10px", color:T.text, lineHeight:1.5, minWidth:280 }}>{t.tache}</td>
                  <td style={{ padding:"10px 10px", whiteSpace:"nowrap" }}>
                    <span style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 8px", borderRadius:4,
                      fontSize:10, fontWeight:700, letterSpacing:"0.05em", textTransform:"uppercase",
                      color:"#fff", background:freqColor(t.freq) }}>
                      {freqLabel(t.freq)}
                    </span>
                    <div style={{ fontSize:9, color:T.textMuted, marginTop:3, fontFamily:"'JetBrains Mono'" }}>every {t.freq} wks.</div>
                  </td>
                  <td style={{ padding:"10px 10px", textAlign:"center", fontFamily:"'JetBrains Mono'", fontSize:13, fontWeight:700, color:T.amber }}>{t.duree}h</td>
                  <td style={{ padding:"10px 10px", textAlign:"center" }}>
                    <span style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", width:28, height:28, borderRadius:"50%",
                      background:T.cyanDim, color:T.cyan, fontWeight:800, fontSize:13, fontFamily:"'JetBrains Mono'" }}>{t.tech}</span>
                  </td>
                  <td style={{ padding:"10px 10px", color:T.textDim, fontSize:11, lineHeight:1.6 }}>
                    {t.pieces.length === 0
                      ? <span style={{ color:T.textMuted, fontSize:10 }}>— (no parts required)</span>
                      : t.pieces.map((p, j) => (
                          <div key={j} style={{ display:"flex", alignItems:"flex-start", gap:5 }}>
                            <span style={{ color:T.green, fontWeight:700, flexShrink:0 }}>·</span>
                            <span>{p}</span>
                          </div>
                        ))
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div style={{ padding:40, textAlign:"center", color:T.textDim }}>No tasks match the selected filters.</div>
        )}

        {/* ── PIED DE TABLE : totaux filtrés ── */}
        {filtered.length > 0 && (
          <div style={{ padding:"10px 14px", background:T.surfHigh, borderTop:`1px solid ${T.ghost}`, display:"flex", gap:24, flexWrap:"wrap", fontSize:11, color:T.textDim }}>
            <span>Selection: <strong style={{ color:T.white }}>{filtered.length}</strong> tasks</span>
            <span>Interventions/year: <strong style={{ color:T.cyan }}>{Math.round(filtered.reduce((a,t) => a + 52/t.freq, 0))}</strong></span>
            <span>Technician-hours/year: <strong style={{ color:T.amber }}>{Math.round(filtered.reduce((a,t) => a + (52/t.freq)*t.duree*t.tech, 0))} h</strong></span>
          </div>
        )}
      </div>

      {/* ── NOTE RÉGLEMENTAIRE ── */}
      <div style={{ marginTop:16, padding:"12px 16px", borderRadius:8, background:T.amberGlow, border:`1px solid ${T.amber}30`, fontSize:11, color:T.textDim, lineHeight:1.7 }}>
        <strong style={{ color:T.amber }}>📋 Normative references:</strong> EN 13306 (maintenance terminology), EN 15232 (building energy performance), EN 54 / NF S 61-970 (fire detection systems), ASHRAE 180 (HVAC maintenance), EN 12101 (smoke control), BS EN 50172 (emergency lighting). Frequencies shown are recommended minima — adjust based on operating conditions, duty hours and environment (underground tunnel, industrial area, etc.).
      </div>
    </div>
  );
}

// ─── EQUIPMENT TREE VIEW ─────────────────────────────────────────────────────

function EquipmentTreeView({ module, installedQty = {} }) {
  const [expandedAssemblies, setExpandedAssemblies] = useState({});

  const filtered = EQUIPMENT_TREE.filter(s => s.sys === module);

  const toggleAssembly = (key) => setExpandedAssemblies(prev => ({ ...prev, [key]: !prev[key] }));

  const isExpanded = (key) => expandedAssemblies[key] !== false;

  const colW = {
    label:   "18%",
    desc:    "20%",
    qtyEq:   "5%",
    qtySys:  "9%",
    mtbf:    "8%",
    life:    "11%",
    repTime: "6%",
    tech:    "5%",
    supplier:"10%",
    ref:     "8%",
  };

  const thStyle = {
    padding: "8px 10px",
    fontSize: 10,
    fontWeight: 700,
    color: T.textDim,
    fontFamily: "'Space Grotesk'",
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    borderBottom: `2px solid ${T.ghost}`,
    background: T.surfHigh,
    whiteSpace: "nowrap",
  };

  const tdStyle = (alt) => ({
    padding: "7px 10px",
    fontSize: 11,
    color: T.text,
    borderBottom: `1px solid ${T.ghostLight}`,
    background: alt ? T.surfHigh : T.surfLow,
    verticalAlign: "top",
    lineHeight: 1.5,
  });

  const totalAssemblies = filtered.reduce((a, s) => a + s.assemblies.length, 0);
  const totalLRUs = filtered.reduce((a, s) => a + s.assemblies.reduce((b, asm) => b + asm.lrus.length, 0), 0);
  const withMtbf = filtered.reduce((a, s) => a + s.assemblies.reduce((b, asm) => b + asm.lrus.filter(l => l.mtbf).length, 0), 0);

  return (
    <div>
      {/* KPI Bar */}
      <div style={{ display:"flex", gap:12, marginBottom:16, flexWrap:"wrap" }}>
        {[
          { label:"Equipment Assemblies", value: totalAssemblies, color: T.cyan },
          { label:"Total LRUs", value: totalLRUs, color: T.green },
          { label:"LRUs with MTBF", value: withMtbf, color: T.textDim },
        ].map(kpi => (
          <div key={kpi.label} style={{
            flex:"1 1 140px", padding:"12px 16px", borderRadius:8,
            background: T.surfLow, border:`1px solid ${T.ghost}`,
            boxShadow:"0 1px 4px rgba(0,0,0,0.05)",
          }}>
            <div style={{ fontSize:22, fontWeight:800, color:kpi.color, fontFamily:"'Space Grotesk'" }}>{kpi.value}</div>
            <div style={{ fontSize:10, color:T.textDim, marginTop:2, fontFamily:"'Space Grotesk'", letterSpacing:"0.04em" }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Tree */}
      {filtered.map(sys => (
        <div key={sys.sys} style={{ marginBottom:24 }}>
          {/* System header */}
          <div style={{
            display:"flex", alignItems:"center", gap:10, padding:"10px 16px",
            background: T.gradCyan, borderRadius:8, marginBottom:12,
            boxShadow:"0 2px 8px rgba(79,70,229,0.15)",
          }}>
            <span style={{ fontSize:20 }}>{sys.icon}</span>
            <span style={{ color:"#fff", fontWeight:800, fontSize:14, fontFamily:"'Space Grotesk'" }}>{sys.label}</span>
            <span style={{ marginLeft:"auto", color:"rgba(255,255,255,0.7)", fontSize:11 }}>
              {sys.assemblies.length} assemblies · {sys.assemblies.reduce((a,asm) => a + asm.lrus.length, 0)} LRUs
            </span>
          </div>

          {/* Assemblies */}
          {sys.assemblies.map(asm => {
            const key = `${sys.sys}-${asm.id}`;
            const open = isExpanded(key);
            return (
              <div key={asm.id} style={{ marginBottom:10 }}>
                {/* Assembly row */}
                <button onClick={() => toggleAssembly(key)} style={{
                  width:"100%", display:"flex", alignItems:"center", gap:10,
                  padding:"9px 14px", borderRadius:6, cursor:"pointer",
                  background: T.surfHigh, border:`1px solid ${T.ghost}`,
                  textAlign:"left", transition:"background 0.15s",
                }}>
                  <span style={{ fontSize:14, color: T.cyan, fontWeight:700 }}>{open ? "▾" : "▸"}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12, fontWeight:700, color:T.white, fontFamily:"'Space Grotesk'" }}>{asm.label}</div>
                    <div style={{ fontSize:11, color:T.textDim, marginTop:1 }}>{asm.description}</div>
                  </div>
                  {installedQty[asm.id] > 0 && (
                    <span style={{ padding:"2px 10px", borderRadius:20, fontSize:10, fontWeight:700, background: T.cyanGlow, color: T.cyan, marginRight:6 }}>
                      {installedQty[asm.id]} installed
                    </span>
                  )}
                  <span style={{
                    padding:"2px 10px", borderRadius:20, fontSize:10, fontWeight:700,
                    background: T.cyanDim, color: T.cyanText,
                  }}>{asm.lrus.length} LRUs</span>
                </button>

                {/* LRU table */}
                {open && (
                  <div style={{ overflowX:"auto", marginTop:2, borderRadius:"0 0 6px 6px", border:`1px solid ${T.ghost}`, borderTop:"none" }}>
                    <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                      <thead>
                        <tr>
                          <th style={{ ...thStyle, width:colW.label }}>LRU / Component</th>
                          <th style={{ ...thStyle, width:colW.desc }}>Description</th>
                          <th style={{ ...thStyle, width:colW.qtyEq, textAlign:"center" }}>Qty/Eq</th>
                          <th style={{ ...thStyle, width:colW.qtySys }}>Qty/System</th>
                          <th style={{ ...thStyle, width:colW.mtbf, textAlign:"center" }}>MTBF (h)</th>
                          <th style={{ ...thStyle, width:colW.life }}>Service Life</th>
                          <th style={{ ...thStyle, width:colW.repTime, textAlign:"center" }}>Rep. Time (h)</th>
                          <th style={{ ...thStyle, width:colW.tech, textAlign:"center" }}>Tech.</th>
                          <th style={{ ...thStyle, width:colW.supplier }}>Supplier</th>
                          <th style={{ ...thStyle, width:colW.ref }}>Reference</th>
                        </tr>
                      </thead>
                      <tbody>
                        {asm.lrus.map((lru, idx) => (
                          <tr key={idx}>
                            <td style={{ ...tdStyle(idx % 2 === 1), fontWeight:600, color:T.white }}>
                              {lru.label}
                            </td>
                            <td style={tdStyle(idx % 2 === 1)}>{lru.description}</td>
                            <td style={{ ...tdStyle(idx % 2 === 1), textAlign:"center" }}>
                              <span style={{ fontFamily:"'JetBrains Mono'", fontWeight:700 }}>{lru.qtyEq}</span>
                            </td>
                            <td style={tdStyle(idx % 2 === 1)}>{lru.qtySys}</td>
                            <td style={{ ...tdStyle(idx % 2 === 1), textAlign:"center" }}>
                              {lru.mtbf
                                ? <span style={{ fontFamily:"'JetBrains Mono'", color:T.green, fontWeight:700 }}>{lru.mtbf.toLocaleString()}</span>
                                : <span style={{ color:T.textMuted, fontStyle:"italic" }}>—</span>}
                            </td>
                            <td style={tdStyle(idx % 2 === 1)}>{lru.life}</td>
                            <td style={{ ...tdStyle(idx % 2 === 1), textAlign:"center" }}>
                              <span style={{ fontFamily:"'JetBrains Mono'", fontWeight:700, color: lru.repTime >= 8 ? T.amber : T.text }}>
                                {lru.repTime}
                              </span>
                            </td>
                            <td style={{ ...tdStyle(idx % 2 === 1), textAlign:"center" }}>
                              <span style={{
                                display:"inline-block", width:22, height:22, lineHeight:"22px",
                                borderRadius:"50%", textAlign:"center",
                                background: lru.tech > 1 ? T.amberDim : T.cyanDim,
                                color: lru.tech > 1 ? T.amber : T.cyanText,
                                fontWeight:700, fontSize:11, fontFamily:"'JetBrains Mono'",
                              }}>{lru.tech}</span>
                            </td>
                            <td style={{ ...tdStyle(idx % 2 === 1), fontSize:10, color:T.textDim }}>{lru.supplier}</td>
                            <td style={{ ...tdStyle(idx % 2 === 1), fontSize:10, fontFamily:"'JetBrains Mono'", color:T.textDim }}>{lru.ref}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {/* Legend */}
      <div style={{ marginTop:16, padding:"12px 16px", borderRadius:8, background:T.cyanGlow, border:`1px solid ${T.cyan}30`, fontSize:11, color:T.textDim, lineHeight:1.7 }}>
        <strong style={{ color:T.cyan }}>📖 Legend:</strong> <strong>MTBF</strong> = Mean Time Between Failures (operating hours) — null indicates consumable/scheduled replacement item.&nbsp;
        <strong>Rep. Time</strong> = field replacement duration in hours.&nbsp;
        <strong>Tech.</strong> = number of technicians required for replacement.&nbsp;
        Supplier and reference data are indicative — verify with current project bill of materials and site-specific conditions.
      </div>
    </div>
  );
}

// ─── SPARE PARTS FORECAST VIEW ───────────────────────────────────────────────

function SparePartsView({ installedQty }) {
  const [opHours, setOpHours] = useState(7000);
  const [horizon, setHorizon] = useState(5);
  const [sortBy, setSortBy] = useState("demand");
  const [filterType, setFilterType] = useState("all");
  const [prices, setPrices] = useState(() => {
    const init = {};
    EQUIPMENT_TREE.find(s => s.sys === "hvac")?.assemblies.forEach(asm =>
      asm.lrus.forEach(lru => { init[`${asm.id}::${lru.label}`] = LRU_PRICES[lru.label] ?? null; })
    );
    return init;
  });
  const setPrice = (key, val) => setPrices(p => ({ ...p, [key]: val === "" ? null : +val }));

  const hvacTree = EQUIPMENT_TREE.find(s => s.sys === "hvac");
  const totalInstalled = Object.values(installedQty).reduce((a, b) => a + b, 0);

  if (!hvacTree || totalInstalled === 0) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: T.textDim }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>📦</div>
        <p>Configure depot and station zones first — the sizing will automatically populate installed equipment quantities.</p>
      </div>
    );
  }

  const rows = [];
  hvacTree.assemblies.forEach(asm => {
    const qty = installedQty[asm.id] || 0;
    if (qty === 0) return;
    asm.lrus.forEach(lru => {
      const totalUnits = qty * lru.qtyEq;
      let annualDemand = 0;
      let type = "conditional";
      if (lru.mtbf) {
        annualDemand = totalUnits * opHours / lru.mtbf;
        type = "corrective";
      } else {
        const lifeYrs = parseLifeToYears(lru.life);
        if (lifeYrs) { annualDemand = totalUnits / lifeYrs; type = "scheduled"; }
      }
      const priceKey = `${asm.id}::${lru.label}`;
      const unitPrice = prices[priceKey] ?? null;
      const horizonDemand = annualDemand * horizon;
      const totalCost = unitPrice !== null && horizonDemand > 0 ? Math.ceil(horizonDemand) * unitPrice : null;
      rows.push({
        assembly: asm.label, assemblyId: asm.id,
        label: lru.label, description: lru.description,
        qtyPerUnit: lru.qtyEq, qtySysLabel: lru.qtySys,
        installedUnits: qty, totalUnits, type,
        annualDemand, horizonDemand,
        priceKey, unitPrice, totalCost,
        mtbf: lru.mtbf, life: lru.life,
        repTime: lru.repTime, tech: lru.tech,
        supplier: lru.supplier, ref: lru.ref,
        isCritical: lru.repTime >= 4 || (lru.mtbf && lru.mtbf < 30000),
      });
    });
  });

  const typeColor  = { corrective: T.amber,   scheduled: T.cyan,    conditional: T.textMuted };
  const typeBg     = { corrective: T.amberGlow, scheduled: T.cyanGlow, conditional: T.ghostLight };
  const typeLabel  = { corrective: "MTBF",    scheduled: "Scheduled", conditional: "Conditional" };

  const filtered = filterType === "all" ? rows : rows.filter(r => r.type === filterType);
  const sorted = [...filtered].sort((a, b) =>
    sortBy === "demand"   ? b.annualDemand - a.annualDemand :
    sortBy === "assembly" ? a.assembly.localeCompare(b.assembly) :
    a.type.localeCompare(b.type)
  );

  const corrective   = rows.filter(r => r.type === "corrective");
  const scheduled    = rows.filter(r => r.type === "scheduled");
  const criticalRows = rows.filter(r => r.isCritical && r.annualDemand > 0);

  return (
    <div>
      {/* ── Installed equipment summary ── */}
      <Card title="📊 Installed Equipment — Sized from Current Configuration" accent={T.cyan} style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {hvacTree.assemblies.map(asm => {
            const qty = installedQty[asm.id] || 0;
            return (
              <div key={asm.id} style={{
                padding: "10px 18px", borderRadius: 8, textAlign: "center", minWidth: 130,
                background: qty > 0 ? T.cyanGlow : T.surfHigh,
                border: `1px solid ${qty > 0 ? T.cyan + "40" : T.ghost}`,
              }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: qty > 0 ? T.cyan : T.textMuted, fontFamily: "'JetBrains Mono'" }}>{qty}</div>
                <div style={{ fontSize: 10, color: qty > 0 ? T.cyanText : T.textMuted, marginTop: 3, fontFamily: "'Space Grotesk'", lineHeight: 1.3 }}>{asm.label}</div>
              </div>
            );
          })}
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 11, color: T.textDim }}>
          Quantities computed automatically from zone types and surface areas. Adjust zones in Depot / Station tabs to update.
        </p>
      </Card>

      {/* ── Parameters ── */}
      <div style={{ display: "flex", gap: 20, marginBottom: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.05em", textTransform: "uppercase" }}>Operating hours / year</span>
          <div style={{ display: "flex", gap: 6 }}>
            {[{ h: 5000, label: "5 000h" }, { h: 6000, label: "6 000h" }, { h: 7000, label: "7 000h" }, { h: 8760, label: "8 760h (24/7)" }].map(o => (
              <button key={o.h} onClick={() => setOpHours(o.h)} style={{
                padding: "5px 12px", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer",
                background: opHours === o.h ? T.cyanGlow : "transparent",
                color: opHours === o.h ? T.cyan : T.textDim,
                border: `1px solid ${opHours === o.h ? T.cyan + "50" : T.ghost}`,
                fontFamily: "'JetBrains Mono'",
              }}>{o.label}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.05em", textTransform: "uppercase" }}>Forecast horizon</span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {[1, 3, 5, 10].map(h => (
              <button key={h} onClick={() => setHorizon(h)} style={{
                padding: "5px 14px", borderRadius: 4, fontSize: 11, fontWeight: 700, cursor: "pointer",
                background: horizon === h ? T.amberGlow : "transparent",
                color: horizon === h ? T.amber : T.textDim,
                border: `1px solid ${horizon === h ? T.amber + "50" : T.ghost}`,
                fontFamily: "'JetBrains Mono'",
              }}>{h} yr</button>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 4 }}>
              <input
                type="number" min={1} max={50} value={horizon}
                onChange={e => { const v = Math.max(1, Math.min(50, +e.target.value || 1)); setHorizon(v); }}
                style={{
                  width: 52, padding: "4px 8px", borderRadius: 4, textAlign: "center",
                  background: T.void, color: T.amber, fontSize: 13, fontWeight: 700,
                  fontFamily: "'JetBrains Mono'", border: `1px solid ${T.amber}50`, outline: "none",
                }}
              />
              <span style={{ fontSize: 11, color: T.textDim, fontFamily: "'JetBrains Mono'" }}>yr</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginLeft: "auto", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.05em", textTransform: "uppercase" }}>Type</span>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: "5px 10px", borderRadius: 4, background: T.surfLow, color: T.text, fontSize: 11, border: `1px solid ${T.ghost}`, outline: "none", fontFamily: "'Space Grotesk'" }}>
              <option value="all">All types</option>
              <option value="corrective">MTBF-based</option>
              <option value="scheduled">Scheduled</option>
              <option value="conditional">Conditional</option>
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.05em", textTransform: "uppercase" }}>Sort by</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: "5px 10px", borderRadius: 4, background: T.surfLow, color: T.text, fontSize: 11, border: `1px solid ${T.ghost}`, outline: "none", fontFamily: "'Space Grotesk'" }}>
              <option value="demand">Annual demand ↓</option>
              <option value="assembly">Equipment assembly</option>
              <option value="type">Replacement type</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px,1fr))", gap: 10, marginBottom: 20 }}>
        {[
          { label: "Total LRU types", value: rows.length, color: T.cyan },
          { label: "MTBF-based (corrective)", value: corrective.length, color: T.amber },
          { label: "Scheduled (preventive)", value: scheduled.length, color: T.green },
          { label: "Critical items", value: criticalRows.length, color: T.red },
          { label: `Total cost / ${horizon} yr`, value: (() => { const t = rows.reduce((a,r) => r.totalCost ? a + r.totalCost : a, 0); return t > 0 ? `${t.toLocaleString('en-US')} €` : "—"; })(), color: T.green },
          { label: "Avg. annual cost", value: (() => { const t = rows.reduce((a,r) => r.totalCost ? a + r.totalCost : a, 0); return t > 0 ? `${Math.round(t / horizon).toLocaleString('en-US')} €/yr` : "—"; })(), color: T.amber },
        ].map(k => (
          <div key={k.label} style={{ padding: "14px 16px", borderRadius: 8, background: T.surfLow, textAlign: "center", borderLeft: `4px solid ${k.color}`, boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: k.color, fontFamily: "'JetBrains Mono'" }}>{k.value}</div>
            <div style={{ fontSize: 9, color: T.textMuted, marginTop: 4, fontFamily: "'Space Grotesk'", letterSpacing: "0.04em", textTransform: "uppercase", lineHeight: 1.3 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* ── Table ── */}
      <div style={{ background: T.surfLow, borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
            <thead>
              <tr style={{ background: T.surfHigh }}>
                {["Assembly", "LRU / Component", "Replacement type", "Qty/unit", "Installed units", "Total LRUs", "Annual demand", `${horizon}-yr demand`, "Unit price (€)", `Cost / ${horizon} yr`, "Rep. time", "Supplier / Ref."].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "10px 10px", color: T.textMuted, fontWeight: 700, whiteSpace: "nowrap", borderBottom: `1px solid ${T.ghost}`, fontFamily: "'Space Grotesk'", fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={i} style={{
                  borderBottom: `1px solid ${T.ghostLight}`,
                  background: r.isCritical && r.annualDemand > 0 ? `${T.amber}0a` : i % 2 === 1 ? T.surfHigh + "60" : "transparent",
                }}>
                  <td style={{ padding: "8px 10px" }}>
                    <Badge color={T.cyan} bg={T.cyanGlow}>{r.assembly.split(" ")[0]}</Badge>
                  </td>
                  <td style={{ padding: "8px 10px", minWidth: 200 }}>
                    <div style={{ fontWeight: 600, color: T.white }}>{r.label}</div>
                    <div style={{ fontSize: 10, color: T.textMuted, marginTop: 2 }}>{r.qtySysLabel}</div>
                  </td>
                  <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, fontSize: 9, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: typeColor[r.type], background: typeBg[r.type] }}>
                      {typeLabel[r.type]}
                    </span>
                    <div style={{ fontSize: 9, color: T.textMuted, marginTop: 3, fontFamily: "'JetBrains Mono'" }}>
                      {r.mtbf ? `${r.mtbf.toLocaleString()} h MTBF` : r.life}
                    </div>
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "'JetBrains Mono'", fontWeight: 700 }}>{r.qtyPerUnit}</td>
                  <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "'JetBrains Mono'", fontWeight: 800, color: T.cyan, fontSize: 14 }}>{r.installedUnits}</td>
                  <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "'JetBrains Mono'" }}>{r.totalUnits}</td>
                  <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "'JetBrains Mono'", fontWeight: 700, color: r.annualDemand > 0 ? T.amber : T.textMuted }}>
                    {r.annualDemand > 0 ? r.annualDemand.toFixed(1) : "—"}
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "center" }}>
                    <span style={{ fontFamily: "'JetBrains Mono'", fontWeight: 800, fontSize: 15, color: r.horizonDemand > 0 ? T.green : T.textMuted }}>
                      {r.horizonDemand > 0 ? Math.ceil(r.horizonDemand) : "—"}
                    </span>
                  </td>
                  <td style={{ padding: "6px 8px", textAlign: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 3, justifyContent: "center" }}>
                      <input
                        type="number" min={0} value={r.unitPrice ?? ""}
                        onChange={e => setPrice(r.priceKey, e.target.value)}
                        placeholder="—"
                        style={{
                          width: 72, padding: "3px 6px", borderRadius: 4, textAlign: "right",
                          background: r.unitPrice !== null ? T.cyanGlow : T.surfHigh,
                          color: r.unitPrice !== null ? T.cyan : T.textMuted,
                          fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono'",
                          border: `1px solid ${r.unitPrice !== null ? T.cyan + "40" : T.ghost}`,
                          outline: "none",
                        }}
                      />
                      <span style={{ fontSize: 10, color: T.textMuted }}>€</span>
                    </div>
                    {r.unitPrice === null && <div style={{ fontSize: 9, color: T.textMuted, marginTop: 2 }}>indicative</div>}
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "right" }}>
                    {r.totalCost !== null
                      ? <span style={{ fontFamily: "'JetBrains Mono'", fontWeight: 800, color: T.amber, fontSize: 13 }}>{r.totalCost.toLocaleString('en-US')} €</span>
                      : <span style={{ color: T.textMuted, fontSize: 11 }}>—</span>}
                  </td>
                  <td style={{ padding: "8px 10px", textAlign: "center", fontFamily: "'JetBrains Mono'", color: r.repTime >= 8 ? T.amber : T.text }}>
                    {r.repTime}h {r.isCritical && r.annualDemand > 0 && <span title="Critical — prioritize stock">⚠️</span>}
                  </td>
                  <td style={{ padding: "8px 10px", fontSize: 10, color: T.textDim }}>
                    <div>{r.supplier?.split(" / ").slice(0, 2).join(" / ")}</div>
                    <div style={{ fontFamily: "'JetBrains Mono'", color: T.textMuted, fontSize: 9 }}>{r.ref?.slice(0, 25)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {sorted.length === 0 && (
          <div style={{ padding: 40, textAlign: "center", color: T.textDim }}>No items match the current filter.</div>
        )}
        {/* Footer totals */}
        {sorted.length > 0 && (
          <div style={{ padding: "10px 14px", background: T.surfHigh, borderTop: `1px solid ${T.ghost}`, display: "flex", gap: 24, flexWrap: "wrap", fontSize: 11, color: T.textDim }}>
            <span>Showing <strong style={{ color: T.white }}>{sorted.length}</strong> LRU types</span>
            <span>Annual demand: <strong style={{ color: T.amber }}>{sorted.reduce((a, r) => a + r.annualDemand, 0).toFixed(1)} units/yr</strong></span>
            <span>{horizon}-yr units: <strong style={{ color: T.green }}>{Math.ceil(sorted.reduce((a, r) => a + r.horizonDemand, 0))}</strong></span>
            <span>{horizon}-yr cost: <strong style={{ color: T.amber }}>
              {(() => { const t = sorted.reduce((a,r) => r.totalCost ? a + r.totalCost : a, 0); return t > 0 ? `${t.toLocaleString('en-US')} €` : "prices not set"; })()}
            </strong></span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={{ marginTop: 14, padding: "12px 16px", borderRadius: 8, background: T.cyanGlow, border: `1px solid ${T.cyan}30`, fontSize: 11, color: T.textDim, lineHeight: 1.7 }}>
        <strong style={{ color: T.cyan }}>📖 Formulas —</strong>
        {" "}<strong>MTBF-based:</strong> demand = total_LRUs × {opHours.toLocaleString()} h/yr ÷ MTBF &nbsp;|&nbsp;
        <strong>Scheduled:</strong> demand = total_LRUs ÷ service_life (years) &nbsp;|&nbsp;
        <span style={{ color: T.amber }}>⚠️ Critical</span> = rep. time ≥ 4h or MTBF &lt; 30 000h — ensure minimum stock level.
      </div>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────

export default function MEPSimulator() {
  const [activeModule, setActiveModule] = useState("hvac");
  const [activeTab, setActiveTab] = useState("config_depot");
  const [climate, setClimate] = useState("paris");

  const [depotBuildings, setDepotBuildings] = useState([
    { id: uid(), name: "Building A — Workshops", totalSurface: 3000, zones: [
      { id: uid(), type: "atelier", name: "Main Workshop", surface: 2000, height: 10, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 30 },
      { id: uid(), type: "magasin", name: "Parts Storage", surface: 500, height: 6, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 3 },
      { id: uid(), type: "local_tech", name: "MV/LV Switchroom", surface: 80, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
    ]},
    { id: uid(), name: "Building B — Administration", totalSurface: 1200, zones: [
      { id: uid(), type: "bureau", name: "Ground Floor Offices", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
      { id: uid(), type: "bureau", name: "1st Floor Offices", surface: 300, height: 3, floors: 1, officesPerFloor: 10, officeSurface: 15, occupants: 20 },
      { id: uid(), type: "pcc", name: "OCC", surface: 200, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 12 },
      { id: uid(), type: "salle_reunion", name: "Meeting Rooms", surface: 120, height: 3, floors: 1, officesPerFloor: 3, officeSurface: 40, occupants: 30 },
      { id: uid(), type: "sanitaire", name: "Restrooms & Locker Rooms", surface: 100, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
    ]},
  ]);

  const [stationBuildings, setStationBuildings] = useState([
    { id: uid(), name: "Underground Station — Type", totalSurface: 2500, zones: [
      { id: uid(), type: "quai_sout", name: "Platforms", surface: 800, height: 5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 200 },
      { id: uid(), type: "hall", name: "Passenger Concourse", surface: 400, height: 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 150 },
      { id: uid(), type: "local_tech_st", name: "Signalling Technical Room", surface: 60, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      { id: uid(), type: "local_telecom", name: "Telecom Room", surface: 30, height: 3.5, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 0 },
      { id: uid(), type: "pcl", name: "Station Control Room (SCC)", surface: 25, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
      { id: uid(), type: "billetterie", name: "Ticket Counter", surface: 20, height: 3, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 2 },
    ]},
  ]);

  const addBuilding = (setter, category) => {
    const defZone = ZONE_TYPES[category][0];
    setter(prev => [...prev, { id: uid(), name: `New building`, totalSurface: 500, zones: [{ id: uid(), type: defZone.id, name: "", surface: 200, height: category === "depot" ? 8 : 4, floors: 1, officesPerFloor: 0, officeSurface: 15, occupants: 5 }] }]);
  };

  const allBuildings = [...depotBuildings, ...stationBuildings];
  const installedQty = computeInstalledQty(allBuildings);

  const TABS = MODULE_TABS[activeModule];

  return (
    <div style={{ minHeight: "100vh", background: T.void, color: T.text, fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@400;700&family=Space+Grotesk:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.4; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: ${T.surfDim}; }
        ::-webkit-scrollbar-thumb { background: ${T.surfBright}; border-radius: 10px; }
        select option { background: #ffffff; color: ${T.text}; }
        input, select { transition: border-color 0.15s, box-shadow 0.15s; }
        input:focus, select:focus { border-color: ${T.cyan} !important; box-shadow: 0 0 0 3px ${T.cyanGlow}; }
      `}</style>

      {/* ═══ HEADER ═══ */}
      <div style={{
        background: `linear-gradient(135deg, #ffffff 0%, #ede9fe 100%)`,
        borderBottom: `1px solid ${T.ghost}`,
        padding: "14px 24px",
        boxShadow: "0 1px 8px rgba(79,70,229,0.08)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 26 }}>🚆</span>
            <div>
              <h1 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: T.white, letterSpacing: "-0.02em" }}>
                MEP Railway Simulator
              </h1>
              <span style={{ fontSize: 10, color: T.textDim, fontFamily: "'Space Grotesk'", letterSpacing: "0.04em" }}>Building Services Engineering — Depot / Station / Tunnel</span>
            </div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {MEP_MODULES.map(m => (
              <button key={m.id} onClick={() => { setActiveModule(m.id); setActiveTab(MODULE_TABS[m.id][0].id); }}
                style={{
                  padding: "5px 12px", borderRadius: 4,
                  background: activeModule === m.id ? T.cyanGlow : "transparent",
                  color: activeModule === m.id ? T.cyan : T.text,
                  fontSize: 10, fontWeight: 600, cursor: "pointer",
                  fontFamily: "'Space Grotesk'",
                  letterSpacing: "0.03em", border: `1px solid ${activeModule === m.id ? T.cyan + "30" : T.ghost}`,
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
        <span style={{ fontSize: 11, color: T.textDim, fontWeight: 600, fontFamily: "'Space Grotesk'", letterSpacing: "0.06em", textTransform: "uppercase" }}>🌍 Climate Zone</span>
        <select value={climate} onChange={e => setClimate(e.target.value)}
          style={{ padding: "5px 10px", borderRadius: 4, background: T.void, color: T.text, fontSize: 11, fontFamily: "'JetBrains Mono'", border: `1px solid ${T.ghost}`, outline: "none" }}>
          {CLIMATE_ZONES.map(c => <option key={c.id} value={c.id}>{c.label} (W:{c.tExtHiver}°C / S:{c.tExtEte}°C)</option>)}
        </select>
        {(() => {
          const cz = CLIMATE_ZONES.find(c => c.id === climate);
          return (
            <div style={{ display: "flex", gap: 10, fontSize: 10 }}>
              <Badge color={T.cyanText}>Winter: {cz.tExtHiver}°C</Badge>
              <Badge color={T.amber}>Summer: {cz.tExtEte}°C</Badge>
              <Badge color={T.green}>RH: {cz.hr}%</Badge>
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
              <h2 style={{ margin: 0, fontSize: 15, color: T.white, letterSpacing: "-0.01em" }}>🏭 Maintenance Depot Configuration</h2>
              <Btn onClick={() => addBuilding(setDepotBuildings, "depot")}>+ Add building</Btn>
            </div>
            {depotBuildings.map((b, i) => (
              <BuildingForm key={b.id} building={b} category="depot"
                onChange={nb => { const nbs = [...depotBuildings]; nbs[i] = nb; setDepotBuildings(nbs); }}
                onDelete={() => setDepotBuildings(depotBuildings.filter((_, j) => j !== i))} />
            ))}
            {depotBuildings.length === 0 && (
              <Card style={{ textAlign: "center", padding: 40 }}>
                <p style={{ color: T.textDim }}>No depot building configured.</p>
                <Btn onClick={() => addBuilding(setDepotBuildings, "depot")} style={{ marginTop: 12 }}>+ Add a building</Btn>
              </Card>
            )}
          </div>
        )}

        {activeTab === "config_station" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 15, color: T.white, letterSpacing: "-0.01em" }}>🚇 Station Configuration</h2>
              <Btn onClick={() => addBuilding(setStationBuildings, "station")}>+ Add station</Btn>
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
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📋 HVAC Matrix — Heating / Cooling / Ventilation</h2>
            <Card subtitle="Automatic HVAC requirement determination by zone type." accent={T.cyan}>
              <HVACMatrixView buildings={allBuildings} />
            </Card>
          </div>
        )}

        {activeTab === "dimensioning" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📐 Thermal Load Sizing</h2>
            <DimensioningView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "equipment" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>⚙️ HVAC Equipment Recommendations</h2>
            <EquipmentView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "summary" && (
          <div>
            <h2 style={{ margin: "0 0 16px", fontSize: 15, color: T.white }}>📊 Global Summary</h2>
            <SummaryView buildings={allBuildings} climate={climate} />
          </div>
        )}

        {activeTab === "spareparts" && (
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 15, color: T.white }}>📦 Spare Parts Forecast — HVAC</h2>
            <p style={{ margin: "0 0 20px", fontSize: 12, color: T.textDim }}>LRU consumption estimate over time, computed from sizing results — MTBF-based and scheduled replacements</p>
            <SparePartsView installedQty={installedQty} />
          </div>
        )}

        {activeTab === "maintenance" && (
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 15, color: T.white }}>
              🔧 Preventive Maintenance — {MEP_MODULES.find(m => m.id === activeModule)?.icon} {MEP_MODULES.find(m => m.id === activeModule)?.label}
            </h2>
            <MaintenanceView module={activeModule} />
          </div>
        )}

        {activeTab === "lru" && (
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 15, color: T.white }}>
              🗂 Equipment Tree — {MEP_MODULES.find(m => m.id === activeModule)?.icon} {MEP_MODULES.find(m => m.id === activeModule)?.label}
            </h2>
            <p style={{ margin: "0 0 20px", fontSize: 12, color: T.textDim }}>Assemblies down to Lowest Replaceable Unit level — MTBF, service life, replacement data and supplier references</p>
            <EquipmentTreeView module={activeModule} installedQty={activeModule === "hvac" ? installedQty : {}} />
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
        <span>MEP Railway Simulator v1.5 — HVAC Module</span>
        <span>Thermal loads W/m² • ASHRAE / EN standards</span>
      </div>
    </div>
  );
}
