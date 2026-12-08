const SPACE_ID = null;

const entry = SPACE_ID === null ? undefined : (await listTaskSpaces()).find((s) => s.id === SPACE_ID);
const task = !entry ? await taskSpace("bonuschip local site verify") : await taskSpace(SPACE_ID);
const page = (await task.pages())[0] ?? (await task.adopt((await task.tabs())[0].page));

const results = {};
results.taskSpaceId = task.spaceId;
results.page = page.label;

await page.goto("http://localhost:4000/", { timeout: 15000 });
await page.waitForSelector("#yearly-table-body tr", { state: "visible", timeout: 10000 });

results.title = await page.title();
results.rows = await page.evaluate(() => document.querySelectorAll("#yearly-table-body tr").length);
results.fiveYearDefault = await page.evaluate(() => document.getElementById("result-five-year")?.textContent?.trim());
results.loanDefault = await page.evaluate(() => document.getElementById("loan-limit")?.textContent?.trim());
results.accentSamsung = await page.evaluate(() =>
  getComputedStyle(document.documentElement).getPropertyValue("--company-accent").trim(),
);

await page.click("#tab-hynix");
results.hynixSelected = await page.evaluate(() =>
  document.getElementById("tab-hynix")?.getAttribute("aria-selected"),
);
results.accentHynix = await page.evaluate(() =>
  getComputedStyle(document.documentElement).getPropertyValue("--company-accent").trim(),
);

await page.fill("#salary-input", "10000");
await page.waitForFunction(() => document.getElementById("result-five-year")?.textContent?.includes("5억"));
results.fiveYearAfterSalary = await page.evaluate(() => document.getElementById("result-five-year")?.textContent?.trim());
results.tableRow2 = await page.evaluate(() =>
  document.querySelector("#yearly-table-body tr:nth-child(2)")?.textContent?.replace(/\s+/g, " ").trim(),
);

await page.click("#theme-toggle");
results.themeAfterToggle = await page.evaluate(() => document.documentElement.dataset.theme);
results.themeStored = await page.evaluate(() => localStorage.getItem("bonuschip:color-theme"));

await page.reload();
await page.waitForSelector("#yearly-table-body tr", { state: "visible", timeout: 10000 });
results.themeAfterReload = await page.evaluate(() => document.documentElement.dataset.theme);
results.salaryAfterReload = await page.evaluate(() => document.getElementById("salary-input")?.value);
results.companyAfterReload = await page.evaluate(() =>
  document.getElementById("tab-hynix")?.getAttribute("aria-selected"),
);

await page.click("#share-btn");
await page.waitForSelector("#share-dialog[open]", { state: "visible", timeout: 5000 });
results.shareUrl = await page.evaluate(() => document.getElementById("share-url")?.value);
await page.click("#close-share-btn");
results.dialogClosed = await page.evaluate(() => !document.getElementById("share-dialog")?.open);

await page.click("#reset-btn");
results.afterReset = {
  salary: await page.evaluate(() => document.getElementById("salary-input")?.value),
  fiveYear: await page.evaluate(() => document.getElementById("result-five-year")?.textContent?.trim()),
  theme: await page.evaluate(() => document.documentElement.dataset.theme),
};

results.snapshot = await page.snapshot({ scope: "full_page" });
console.log(JSON.stringify(results, null, 2));

await task.finish({ keep: [] });
