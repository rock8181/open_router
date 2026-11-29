var STORAGE_KEY = "bonuschip:inputs";
var VERSION = 1;
var MAX_AGE_MS = 2592000000;

function parseMoney(value) {
  if (value === null || value === undefined) return 0;
  var num = parseFloat(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

function formatMoney(value) {
  return Math.round(value).toLocaleString("ko-KR") + "원";
}

function loadSaved() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    var data = JSON.parse(raw);
    if (
      data &&
      data.version === VERSION &&
      typeof data.savedAt === "number" &&
      Date.now() - data.savedAt <= MAX_AGE_MS
    ) {
      return data;
    }
  } catch {}
  return null;
}

function saveData(data) {
  try {
    data.version = VERSION;
    data.savedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

function clearSaved() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

window.BonusStorage = {
  load: loadSaved,
  save: saveData,
  clear: clearSaved,
  parse: parseMoney,
  format: formatMoney,
};
