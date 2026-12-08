const task = await taskSpace("bonuschip local mobile verify");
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
await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
});
await page.reload();
await page.waitForSelector("#yearly-table-body tr", { state: "visible", timeout: 10000 });

await step("mobileAudit", () =>
  page.evaluate(() => {
    const vw = window.innerWidth;
    const overflowing = [...document.querySelectorAll("body *")]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        const style = getComputedStyle(el);
        if (style.position === "fixed") return false;
        return rect.right > vw + 2;
      })
      .slice(0, 15)
      .map((el) => ({
        tag: el.tagName,
        cls: String(el.className).slice(0, 60),
        right: Math.round(el.getBoundingClientRect().right),
      }));

    const smallTargets = [...document.querySelectorAll("button, a, input")]
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          label: (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        };
      })
      .filter((t) => t.w > 0 && t.h > 0 && (t.w < 24 || t.h < 24))
      .slice(0, 25);

    return {
      viewport: { w: vw, h: window.innerHeight, dpr: window.devicePixelRatio },
      docScrollWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > vw + 1,
      overflowing,
      smallTargets,
      tables: [...document.querySelectorAll("table")].map((t) => ({
        cls: t.className || t.closest("section")?.id || "",
        scrollWidth: t.scrollWidth,
        clientWidth: t.clientWidth,
      })),
      gridColumns: getComputedStyle(document.querySelector("main")).gridTemplateColumns,
      heroVisible: Boolean(document.getElementById("result-annual")?.getBoundingClientRect().height),
    };
  }),
);

await step("mobileInteractions", async () => {
  await page.click("#tab-hynix");
  await page.waitForTimeout(300);
  const hynix = await page.evaluate(() => document.getElementById("result-annual")?.textContent?.trim());
  await page.click("#tab-samsung");
  await page.click('.chip[data-preset="12000"]');
  await page.waitForTimeout(300);
  const preset = await page.evaluate(() => ({
    salary: document.getElementById("salary-input")?.value,
    hero: document.getElementById("result-annual")?.textContent?.trim(),
  }));
  await page.click("#theme-toggle");
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.click("#theme-toggle");
  return { hynix, preset, theme };
});

await step("screenshot", async () => {
  const path = await page.screenshot({ path: "C:/work/openrouter/doc/bonuschip/verify/mobile-390x844.png", fullPage: false });
  return path;
});

await step("snapshotTop", async () => {
  const snap = await page.snapshot();
  return snap.split("\n").slice(0, 45).join("\n");
});

await page.cdp("Emulation.clearDeviceMetricsOverride");
console.log(JSON.stringify(out, null, 2));
