const SPACE_ID = null;

const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry ? await taskSpace("bonuschip local verify v2") : await taskSpace(SPACE_ID);
const page = (await task.pages())[0] ?? (await task.adopt((await task.tabs())[0].page));

const out = { taskSpaceId: task.spaceId, page: page.label };
const step = async (name, fn) => {
  try {
    out[name] = await fn();
  } catch (error) {
    out[name] = `ERROR: ${String(error).slice(0, 250)}`;
  }
};

await page.goto("http://localhost:4000/", { timeout: 15000 });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector("#yearly-table-body tr", { state: "visible", timeout: 10000 });

await step("boot", () =>
  page.evaluate(() => ({
    title: document.title,
    plan: Boolean(window.__bonuschipPlan),
    fiveYear: window.__bonuschipPlan?.fiveYearTotal ?? null,
    hero: document.getElementById("result-annual")?.textContent?.trim(),
    multiple: document.getElementById("result-multiple")?.textContent?.trim(),
    afterTax: document.getElementById("result-after-tax")?.textContent?.trim(),
    yearlyRows: document.querySelectorAll("#yearly-table-body tr:not(.year-breakdown)").length,
    breakdownRows: document.querySelectorAll("#yearly-table-body tr.year-breakdown").length,
    opInputs: document.querySelectorAll(".yearly-op-input").length,
    stockRows: document.querySelectorAll("#stock-table-body tr").length,
    liquidityRows: document.querySelectorAll("#liquidity-table-body tr").length,
    monthlyRows: document.querySelectorAll("#monthly-table-body tr").length,
    fiveYearText: document.getElementById("result-five-year")?.textContent?.trim(),
    monthlyNet: document.getElementById("monthly-net")?.textContent?.trim(),
    liquidityHeadline: document.getElementById("liquidity-headline")?.textContent?.trim(),
    chartSvg: document.querySelectorAll("#liquidity-chart svg rect").length,
  })),
);

await step("switchHynix", async () => {
  await page.click("#tab-hynix");
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    selected: document.getElementById("tab-hynix")?.getAttribute("aria-selected"),
    divisionHidden: document.getElementById("division-picker")?.style.display === "none",
    hero: document.getElementById("result-annual")?.textContent?.trim(),
    accent: getComputedStyle(document.documentElement).getPropertyValue("--company-accent").trim(),
  }));
});

await step("switchSamsung", async () => {
  await page.click("#tab-samsung");
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    hero: document.getElementById("result-annual")?.textContent?.trim(),
    divisionHidden: document.getElementById("division-picker")?.style.display === "none",
    accent: getComputedStyle(document.documentElement).getPropertyValue("--company-accent").trim(),
  }));
});

await step("divisionCommon", async () => {
  await page.click('.division-btn[data-division="common"]');
  await page.waitForTimeout(300);
  const press = await page.evaluate(() => ({
    pressed: document.querySelector('.division-btn[data-division="common"]')?.getAttribute("aria-pressed"),
    hero: document.getElementById("result-annual")?.textContent?.trim(),
  }));
  await page.click('.division-btn[data-division="memory"]');
  return press;
});

await step("salaryPreset", async () => {
  await page.click('.chip[data-preset="10000"]');
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    salary: document.getElementById("salary-input")?.value,
    hero: document.getElementById("result-annual")?.textContent?.trim(),
    chipActive: document.querySelector('.chip[data-preset="10000"]')?.classList.contains("is-active"),
  }));
});

await step("yearOpEdit", async () => {
  await page.evaluate(() => {
    const input = document.querySelector('.yearly-op-input[data-index="1"]');
    if (!input) return;
    input.value = "700";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    opValue: document.querySelector('.yearly-op-input[data-index="1"]')?.value,
    fiveYear: document.getElementById("result-five-year")?.textContent?.trim(),
    yearTotal: document.querySelector("#yearly-table-body tr:nth-child(2) .year-total")?.textContent?.trim(),
  }));
});

await step("breakdownToggle", async () => {
  await page.click('.year-breakdown-toggle[aria-controls="year-breakdown-2026"]');
  await page.waitForTimeout(200);
  const first = await page.evaluate(() => {
    const btn = document.querySelector('.year-breakdown-toggle[aria-controls="year-breakdown-2026"]');
    return {
      expanded: btn?.getAttribute("aria-expanded"),
      rowHidden: document.getElementById("year-breakdown-2026")?.hidden,
      content: document.getElementById("year-breakdown-2026")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 160),
    };
  });
  await page.click(".chip[data-preset=\"8000\"]");
  await page.waitForTimeout(300);
  const afterRerender = await page.evaluate(() => {
    const btn = document.querySelector('.year-breakdown-toggle[aria-controls="year-breakdown-2026"]');
    return { expanded: btn?.getAttribute("aria-expanded"), rowHidden: document.getElementById("year-breakdown-2026")?.hidden };
  });
  return { first, afterRerender };
});

await step("hopeInteraction", async () => {
  await page.fill("#target-price-input", "80");
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => ({
    target: document.getElementById("stock-target-label")?.textContent?.trim(),
    value: document.getElementById("stock-target-value")?.textContent?.trim(),
    slider: document.getElementById("target-price-slider")?.value,
  }));
  await page.click("#stock-mode-owned");
  const b = await page.evaluate(() => ({
    pressed: document.getElementById("stock-mode-owned")?.getAttribute("aria-pressed"),
    base: document.getElementById("stock-base-value")?.textContent?.trim(),
  }));
  await page.click("#stock-mode-receive");
  await page.fill("#psu-price-input", "5");
  await page.waitForTimeout(300);
  const c = await page.evaluate(() => ({
    multiplier: document.getElementById("psu-multiplier")?.textContent?.trim(),
    value: document.getElementById("psu-value")?.textContent?.trim(),
  }));
  return { target80: a, owned: b, psuJudge5: c };
});

await step("liquidityTabs", async () => {
  const gross = await page.evaluate(() =>
    [...document.querySelectorAll("#liquidity-table-body tr")][0]?.textContent?.replace(/\s+/g, " ").trim(),
  );
  await page.click("#liq-tab-net");
  await page.waitForTimeout(300);
  const net = await page.evaluate(() => ({
    selected: document.getElementById("liq-tab-net")?.getAttribute("aria-selected"),
    firstRow: [...document.querySelectorAll("#liquidity-table-body tr")][0]?.textContent?.replace(/\s+/g, " ").trim(),
    headline: document.getElementById("liquidity-headline")?.textContent?.trim(),
  }));
  await page.click("#liq-tab-gross");
  return { gross, net };
});

await step("monthlyYear", async () => {
  await page.click('.monthly-year-btn[data-year="2029"]');
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    active: document.querySelector('.monthly-year-btn[data-year="2029"]')?.classList.contains("is-active"),
    label: document.getElementById("monthly-year-label")?.textContent?.trim(),
    net: document.getElementById("monthly-net")?.textContent?.trim(),
    details: [...document.querySelectorAll("#monthly-details .breakdown-row")].map((r) => r.textContent.replace(/\s+/g, " ").trim()),
  }));
});

await step("themeToggle", async () => {
  await page.click("#theme-toggle");
  await page.waitForTimeout(200);
  return page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    stored: localStorage.getItem("bonuschip:color-theme"),
    pressed: document.getElementById("theme-toggle")?.getAttribute("aria-pressed"),
  }));
});

await step("shareDialog", async () => {
  await page.click("#share-btn");
  await page.waitForSelector("#share-dialog[open]", { state: "visible", timeout: 5000 });
  const url = await page.evaluate(() => document.getElementById("share-url")?.value);
  await page.click("#close-share-btn");
  return { url, closed: await page.evaluate(() => !document.getElementById("share-dialog")?.open) };
});

await step("persistImmediateReload", async () => {
  await page.fill("#salary-input", "12000");
  await page.reload();
  await page.waitForSelector("#yearly-table-body tr", { state: "visible", timeout: 10000 });
  return page.evaluate(() => ({
    salary: document.getElementById("salary-input")?.value,
    theme: document.documentElement.dataset.theme,
  }));
});

await step("reset", async () => {
  await page.click("#reset-btn");
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    salary: document.getElementById("salary-input")?.value,
    fiveYear: document.getElementById("result-five-year")?.textContent?.trim(),
    storedInputs: localStorage.getItem("bonuschip:calculator-inputs"),
  }));
});

await step("consoleErrors", async () =>
  page.evaluate(() => ({
    scriptCount: document.querySelectorAll("script").length,
    hasPlan: Boolean(window.__bonuschipPlan),
  })),
);

console.log(JSON.stringify(out, null, 2));
