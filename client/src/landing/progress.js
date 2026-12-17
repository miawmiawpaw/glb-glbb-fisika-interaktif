// s = jarak scroll (px) sejak trek landing menempel di bawah header; stage = tinggi layar di bawah header.
// Fase: [0, stage] tirai naik; [stage, stage + SCRUB*stage] scroll mengisi t; setelahnya bebas.
export const SCRUB = 1.5
export const DWELL = 0.6

export function scrollToSim(s, stage, T) {
  const p = Math.min(Math.max((s - stage) / (SCRUB * stage), 0), 1)
  return { t: p < 1 ? p * T : null, covered: s < stage * 0.95 }
}
