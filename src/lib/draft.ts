/** Text someone is still writing, kept on this phone until it is saved (a call or a dead battery must not cost them their answer). */
export const readDraft = <T,>(key: string): T | null => {
  try { const v = localStorage.getItem(`ps-draft:${key}`); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
};
export const writeDraft = (key: string, value: unknown) => {
  try { if (value == null) localStorage.removeItem(`ps-draft:${key}`); else localStorage.setItem(`ps-draft:${key}`, JSON.stringify(value)); } catch { /* private mode */ }
};
