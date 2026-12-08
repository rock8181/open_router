export const TAX_RATE = 0.46;
export const SALARY_GROWTH = 1.04;

export const COMPANIES = {
  "samsung-ds": { name: "삼성전자 DS", accent: "#0ea5e9" },
  "sk-hynix": { name: "SK하이닉스", accent: "#ec4899" }
};

export const DIVISION_MODIFIER = { memory: 1, common: 0.7, nonmemory: 0.5 };

export const DEFAULT_OPS = {
  "samsung-ds": [383, 623, 576, 518, 466],
  "sk-hynix": [284, 465, 420, 380, 340]
};

const PSU_NOTE = "PSU 600주 가정 포함, 2028년부터 3년간 분할 지급";

function toFinite(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function resolveCompany(company) {
  return COMPANIES[company] ? company : "samsung-ds";
}

function resolveDivision(division) {
  return DIVISION_MODIFIER[division] !== undefined ? division : "memory";
}

export function computeAnnual(company, division, salary, op) {
  const baseSalary = toFinite(salary);
  const profit = toFinite(op);

  if (resolveCompany(company) === "sk-hynix") {
    const opi = baseSalary * 0.15;
    const tai = 0;
    const special = profit * 261.4;
    return { opi, tai, special, gross: baseSalary + opi + tai + special };
  }

  const modifier = DIVISION_MODIFIER[division] ?? 1;
  const opi = baseSalary * 0.6;
  const tai = baseSalary * 0.1;
  const special = profit * 190.2 * modifier;
  return { opi, tai, special, gross: baseSalary + opi + tai + special };
}

export function computePlan({ company, division, salary, ops } = {}) {
  const companyKey = resolveCompany(company);
  const divisionKey = resolveDivision(division);
  const baseSalary = toFinite(salary);
  const defaults = DEFAULT_OPS[companyKey] || [];
  const opList = Array.isArray(ops) ? ops : defaults;

  const first = computeAnnual(companyKey, divisionKey, baseSalary, opList[0] ?? defaults[0]);
  const tax = first.gross * TAX_RATE;
  const net = first.gross - tax;
  const multiple = baseSalary > 0 ? first.gross / baseSalary : 0;

  const yearly = [];
  for (let index = 0; index < 5; index += 1) {
    const op = toFinite(opList[index] ?? defaults[index]);
    const yearSalary = baseSalary * SALARY_GROWTH ** index;
    const annual = computeAnnual(companyKey, divisionKey, yearSalary, op);
    yearly.push({
      year: 2026 + index,
      op,
      salary: yearSalary,
      total: toFinite(annual.gross),
      afterTax: toFinite(annual.gross * (1 - TAX_RATE))
    });
  }

  const fiveYearTotal = yearly.reduce((sum, entry) => sum + entry.total, 0);
  const fiveYearAfterTax = yearly.reduce((sum, entry) => sum + entry.afterTax, 0);

  return {
    company: companyKey,
    division: divisionKey,
    accent: COMPANIES[companyKey].accent,
    hero: {
      opi: toFinite(first.opi),
      tai: toFinite(first.tai),
      special: toFinite(first.special),
      gross: toFinite(first.gross),
      tax: toFinite(tax),
      net: toFinite(net),
      multiple: toFinite(multiple)
    },
    yearly,
    fiveYearTotal,
    average: fiveYearTotal / 5,
    fiveYearAfterTax,
    loanLimit: fiveYearTotal * 0.5,
    psuNote: PSU_NOTE
  };
}
