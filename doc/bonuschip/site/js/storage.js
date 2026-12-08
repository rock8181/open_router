const INPUTS_KEY = "bonuschip:calculator-inputs";
const THEME_KEY = "bonuschip:color-theme";
const INPUTS_VERSION = 1;
const INPUTS_MAX_AGE = 2592000000;

export function loadInputs() {
  try {
    const raw = localStorage.getItem(INPUTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== INPUTS_VERSION) return null;
    if (typeof parsed.savedAt !== "number" || !Number.isFinite(parsed.savedAt)) return null;
    if (Date.now() - parsed.savedAt > INPUTS_MAX_AGE) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveInputs(inputs) {
  try {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ ...inputs, version: INPUTS_VERSION, savedAt: Date.now() })
    );
  } catch {
    return;
  }
}

export function clearInputs() {
  try {
    localStorage.removeItem(INPUTS_KEY);
  } catch {
    return;
  }
}

export function loadTheme() {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    return theme === "dark" || theme === "light" ? theme : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    return;
  }
}
