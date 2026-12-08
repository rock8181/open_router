const task = await taskSpace("bonuschip live recon");
const page = (await task.pages())[0] ?? (await task.adopt((await task.tabs())[0].page));
console.log({ taskSpaceId: task.spaceId, page: page.label });

await page.goto("https://bonuschip.app/", { timeout: 60000 });
await page.waitForLoadState("load", { timeout: 45000 }).catch(() => {});

const info = await page.evaluate(() => {
  const short = (s, n = 110) => (s || "").replace(/\s+/g, " ").trim().slice(0, n);
  const list = (sel, map, limit = 200) => [...document.querySelectorAll(sel)].slice(0, limit).map(map);
  return {
    title: document.title,
    theme: document.documentElement.getAttribute("data-theme"),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    ink: getComputedStyle(document.body).color,
    font: getComputedStyle(document.body).fontFamily,
    headings: list("main h1, main h2, main h3", (n) => ({
      tag: n.tagName,
      text: short(n.textContent),
      cls: short(n.className.toString(), 60),
    })),
    tabs: list("[role=tab]", (n) => ({
      text: short(n.textContent, 80),
      selected: n.getAttribute("aria-selected"),
      cls: short(n.className.toString(), 60),
    })),
    buttons: list("main button", (n) => ({
      text: short(n.textContent, 80),
      aria: n.getAttribute("aria-label"),
      pressed: n.getAttribute("aria-pressed"),
      expanded: n.getAttribute("aria-expanded"),
      cls: short(n.className.toString(), 60),
    })),
    inputs: list("main input, main select, main textarea", (n) => ({
      tag: n.tagName,
      type: n.type,
      id: n.id,
      name: n.name,
      value: n.value,
      min: n.min,
      max: n.max,
      step: n.step,
      checked: n.checked,
      cls: short(n.className.toString(), 60),
    })),
    details: list("main details", (n) => ({
      summary: short(n.querySelector("summary")?.textContent, 90),
      open: n.open,
    })),
    tables: list("main table", (n) => ({
      rows: n.rows.length,
      head: [...(n.tHead?.rows[0]?.cells || [])].map((c) => short(c.textContent, 40)),
      sample: [...n.rows].slice(0, 3).map((r) => [...r.cells].map((c) => short(c.textContent, 30))),
    })),
    links: list("main a[href]", (n) => ({
      text: short(n.textContent, 60),
      href: n.getAttribute("href"),
    }), 150),
    sections: list("main section, main > div, main > article", (n) => ({
      id: n.id,
      cls: short(n.className.toString(), 70),
      heading: short(n.querySelector("h1, h2, h3")?.textContent),
    })),
    svgCharts: list("main svg", (n) => ({
      cls: short(n.getAttribute("class"), 60),
      w: n.getAttribute("width") || n.viewBox?.baseVal?.width,
      h: n.getAttribute("height") || n.viewBox?.baseVal?.height,
      paths: n.querySelectorAll("path").length,
      rects: n.querySelectorAll("rect").length,
      texts: [...n.querySelectorAll("text")].slice(0, 8).map((t) => short(t.textContent, 25)),
    }), 40),
  };
});

console.log(JSON.stringify(info, null, 2));
console.log(await page.snapshot({ scope: "full_page" }));
