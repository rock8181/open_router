const SPACE_ID = 3;

const entry = (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = entry ? await taskSpace(SPACE_ID) : await taskSpace("bonuschip live recon");
const page = (await task.pages())[0] ?? (await task.adopt((await task.tabs())[0].page));
const out = { taskSpaceId: task.spaceId, page: page.label, url: await page.url() };

const read = (sel, all = false) =>
  page.evaluate(
    ({ sel, all }) => {
      const pick = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim().slice(0, 200) : null);
      if (all) return [...document.querySelectorAll(sel)].map(pick);
      return pick(document.querySelector(sel));
    },
    { sel, all },
  );

const step = async (name, fn) => {
  try {
    out[name] = await fn();
  } catch (error) {
    out[name] = `ERROR: ${String(error).slice(0, 200)}`;
  }
};

await step("heroBefore", async () => ({
  total: await read("main h2 + * .hero-value, main [class*=heroResult]"),
  table26: await page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][0];
    const r = [...(t?.rows || [])][1];
    return r ? [...r.cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | ") : null;
  }),
}));

await step("clickHynix", async () => {
  await page.click('loc=role:tab[name="SK하이닉스"]');
  await page.waitForTimeout(800);
  const r = [...document.querySelectorAll("main table")][0];
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][0];
    return {
      row26: t ? [...t.rows[1].cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | ") : null,
      salary: document.getElementById("multiyear-base-salary")?.value,
      body: [...document.querySelectorAll("main h2")].map((h) => h.textContent.trim()).slice(0, 6),
    };
  });
});

await step("clickSamsung", async () => {
  await page.click('loc=role:tab[name="삼성전자 DS"]');
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][0];
    return t ? [...t.rows[1].cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | ") : null;
  });
});

await step("clickDSCommon", async () => {
  await page.click('loc=role:button[name="DS 공통"]');
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][0];
    return t ? [...t.rows[1].cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | ") : null;
  });
});

await step("clickMemory", async () => {
  await page.click('loc=role:button[name="메모리"]');
  await page.waitForTimeout(500);
  return "ok";
});

await step("setSalary10000", async () => {
  const input = page.use("#multiyear-base-salary");
  await page.fill("#multiyear-base-salary", "10000");
  await page.waitForTimeout(1200);
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][0];
    return {
      row26: t ? [...t.rows[1].cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | ") : null,
      fiveYearText: document.body.textContent.match(/5년 총보상.{0,80}/)?.[0] ?? null,
    };
  });
});

await step("openYear2026Breakdown", async () => {
  await page.click('css:button[aria-label="2026년 성과 보상 구성 아래로 펼치기"]');
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const btn = document.querySelector('button[aria-label*="2026년 성과 보상 구성"]');
    const tr = btn?.closest("tr")?.nextElementSibling;
    return { expanded: btn?.getAttribute("aria-expanded"), text: tr?.textContent.replace(/\s+/g, " ").trim().slice(0, 500) };
  });
});

await step("liqNetTab", async () => {
  await page.click('loc=role:tab[name="세후"]');
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent.trim() === "세후");
    const section = tab?.closest("section, div")?.parentElement;
    return {
      selected: tab?.getAttribute("aria-selected"),
      table: [...document.querySelectorAll("main table")][2]?.rows?.[1]
        ? [...[...document.querySelectorAll("main table")][2].rows].slice(1, 3).map((r) => [...r.cells].map((c) => c.textContent.trim()).join(" | "))
        : null,
    };
  });
});

await step("hopeSlider", async () => {
  return page.evaluate(() => {
    const range = document.querySelector('input[type="range"]');
    const input = document.querySelector('input[class*="priceInput"]');
    if (!range || !input) return null;
    return { rangeValue: range.value, target: input.value };
  });
});

await step("changeJudgePrice", async () => {
  const inputs = await page.evaluate(() =>
    [...document.querySelectorAll('input[class*="priceInput"]')].map((n, i) => ({ i, label: n.getAttribute("aria-label"), value: n.value })),
  );
  return inputs;
});

await step("uncheckPsu", async () => {
  await page.click('css:input[class*="psuCheck"]');
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")][1];
    return {
      checked: document.querySelector('input[class*="psuCheck"]')?.checked,
      psuRow: t ? [...t.rows].find((r) => r.textContent.includes("PSU"))?.textContent.replace(/\s+/g, " ").trim() : null,
      totalRow: t ? [...t.rows].at(-1)?.textContent.replace(/\s+/g, " ").trim() : null,
    };
  });
});

await step("monthlyYear29", async () => {
  await page.click('css:button[aria-label="2029년 보기"]');
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const t = [...document.querySelectorAll("main table")].find((x) => x.getAttribute("aria-label")?.includes("월급"));
    return t
      ? [...t.rows].map((r) => [...r.cells].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" | "))
      : [...document.querySelectorAll("main table")].map((x) => x.getAttribute("aria-label") ?? x.rows[0]?.textContent?.trim().slice(0, 40));
  });
});

await step("themeToggle", async () => {
  return page.evaluate(() => ({
    themeAttr: document.documentElement.getAttribute("data-theme"),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
  }));
});

await step("shareButton", async () => {
  const btn = await page.evaluate(() =>
    [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label")?.includes("공유"))?.getAttribute("aria-label"),
  );
  return { firstShareButton: btn };
});

console.log(JSON.stringify(out, null, 2));
