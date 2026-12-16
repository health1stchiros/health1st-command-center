import fs from "fs";
import { chromium } from "playwright-core";

const env = Object.fromEntries(
  fs
    .readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index), line.slice(index + 1).replace(/^"|"$/g, "")];
    }),
);

const base = process.env.APP_URL || "http://localhost:3000";
const shots = "/opt/cursor/artifacts";
fs.mkdirSync(shots, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
});

function fail(message) {
  console.error("FAIL", message);
  process.exitCode = 1;
}

try {
  await page.goto(`${base}/today`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-hydrated=yes]");
  await page.getByTestId("staff-password").fill("not-the-password");
  await page.getByTestId("sign-in-submit").click();
  await page.waitForSelector("[data-testid=sign-in-error]");

  await page.getByTestId("staff-name").fill("Raquel");
  await page.getByTestId("staff-password").fill(env.STAFF_PASSWORD);
  await page.getByTestId("sign-in-submit").click();
  await page.waitForSelector("[data-testid=today-inbox]");
  const desk = await page.getByTestId("needs-front-desk").innerText();
  if (!desk.includes("Needs front desk")) fail(`front desk list missing: ${desk}`);
  if (!desk.includes("GoHighLevel")) fail(`front desk list should explain the missing key: ${desk}`);
  const gina = await page.getByTestId("needs-dr-gina").innerText();
  if (!gina.includes("Needs Dr. Gina")) fail(`dr gina list missing: ${gina}`);
  await page.screenshot({ path: `${shots}/today-phone.png` });
  const headline = await page.getByTestId("today-headline").innerText();
  if (!headline.includes("80,000")) fail(`today headline missing sample goal: ${headline}`);
  await page.getByTestId("briefing-next").click();
  await page.getByTestId("nav-inbox").click();
  await page.waitForSelector("[data-testid=card-title]");
  const first = await page.getByTestId("card-title").innerText();
  if (first !== "What a first visit looks like") fail(`unexpected first card: ${first}`);
  await page.screenshot({ path: `${shots}/inbox-needs-review.png` });

  await page.getByTestId("approve").click();
  await page.getByTestId("confirm-approve").click();
  await page.waitForSelector("[data-testid=decision-message]");
  const approvedMessage = await page.getByTestId("decision-message").innerText();
  if (!approvedMessage.includes("Approved. The team will schedule it.")) fail(approvedMessage);
  const selected = await page.getByTestId("tab-approved").getAttribute("aria-selected");
  if (selected !== "true") fail("did not move to Approved");
  const approvedTitle = await page.getByTestId("card-title").innerText();
  if (approvedTitle !== "What a first visit looks like") fail(`approved card was ${approvedTitle}`);
  const pill = await page.getByTestId("progress-pill").innerText();
  if (!pill.includes("waiting on the team")) fail(pill);
  await page.screenshot({ path: `${shots}/inbox-approved.png` });

  await page.getByTestId("tab-needs_review").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=card-title]")?.textContent === "Move breaks for desk days");
  await page.getByTestId("deny").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=tab-denied]")?.getAttribute("aria-selected") === "true");
  const deniedTitle = await page.getByTestId("card-title").innerText();
  if (deniedTitle !== "Move breaks for desk days") fail(`denied card was ${deniedTitle}`);
  const deniedMessage = await page.getByTestId("decision-message").innerText();
  if (!deniedMessage.includes("Denied")) fail(deniedMessage);

  await page.getByTestId("tab-needs_review").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=card-title]")?.textContent === "Office hours and how to find us");
  await page.getByTestId("suggest-edit").click();
  await page.getByTestId("edit-note").fill("Say the city in the first line.");
  await page.getByTestId("save-edit").click();
  await page.waitForSelector("[data-testid=badge-edits]");
  const editMessage = await page.getByTestId("decision-message").innerText();
  if (!editMessage.includes("Edit note saved")) fail(editMessage);
  await page.screenshot({ path: `${shots}/inbox-edit.png` });

  await page.getByTestId("nav-grow").click();
  await page.waitForSelector("[data-testid=grow-headline]");
  const grow = await page.getByTestId("grow-headline").innerText();
  if (!grow.includes("27,000") || !grow.includes("80,000")) fail(`grow headline ${grow}`);
  const next = await page.getByTestId("milestone-next").innerText();
  const reached = await page.getByTestId("milestone-reached").innerText();
  if (!next.includes("100th new patient")) fail(next);
  if (!reached.includes("100 visits")) fail(reached);
  await page.screenshot({ path: `${shots}/grow-phone.png` });

  await page.getByTestId("goal-edit").click();
  await page.getByTestId("goal-title-input").fill("Collections this month");
  await page.getByTestId("goal-target-input").fill("90000");
  await page.getByTestId("goal-save").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=goal-collections-month]")?.textContent?.includes("Collections this month"));

  await page.getByTestId("week-visits").fill("42");
  await page.getByTestId("week-new").fill("3");
  await page.getByTestId("week-react").fill("1");
  await page.getByTestId("week-collections").fill("1000");
  await page.getByTestId("week-goal").fill("2000");
  await page.getByTestId("week-save").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=stat-visits]")?.textContent?.trim() === "42");
  const collections = await page.getByTestId("stat-collections").innerText();
  if (!collections.includes("1,000") || !collections.includes("2,000")) fail(collections);
  await page.screenshot({ path: `${shots}/grow-after-entry.png` });
} catch (error) {
  await page.screenshot({ path: `${shots}/phone-failure.png` }).catch(() => undefined);
  console.error(error);
  process.exitCode = 1;
}

try {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto(`${base}/today`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-testid=needs-front-desk]");
  const todayOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (todayOverflow) fail("today overflows at 360px");
  await page.screenshot({ path: `${shots}/today-narrow.png` });
  await page.goto(`${base}/grow`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-testid=grow-headline]");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (overflow) fail("horizontal overflow at 360px");
  const nav = await page.getByTestId("nav-inbox").isVisible();
  if (!nav) fail("nav hidden in narrow iframe size");
  await page.screenshot({ path: `${shots}/grow-narrow.png` });
  await page.getByTestId("nav-plan").click();
  await page.waitForSelector("text=Add to the queue");
  const planOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  if (planOverflow) fail("plan overflows at 360px");
} catch (error) {
  await page.screenshot({ path: `${shots}/narrow-failure.png` }).catch(() => undefined);
  console.error(error);
  process.exitCode = 1;
}

await browser.close();
if (process.exitCode) process.exit(process.exitCode);
console.log("phone flow ok");
