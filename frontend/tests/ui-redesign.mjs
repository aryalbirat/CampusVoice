// Run with the demo launcher on an isolated database and Playwright available locally.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const modulePath = process.env.CAMPUSVOICE_PLAYWRIGHT;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : "playwright");
const browser = await chromium.launch({ channel: process.env.CAMPUSVOICE_BROWSER_CHANNEL || "chrome", headless: true });
const baseURL = process.env.CAMPUSVOICE_UI_URL || "http://127.0.0.1:5173";
const captureDir = process.env.CAMPUSVOICE_SCREEN_DIR;
const widths = [1920, 1440, 1280, 1024, 768, 390, 360];
const demoCase = "Broken fan in SWSC Room B204";
const errors = [];
let responsiveChecks = 0;

async function browserPage() {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", (issue) => errors.push(issue.message));
  return page;
}

async function open(page, path, heading) {
  await page.goto(path);
  await page.getByRole("heading", { level: 1, name: heading }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function login(page, handle) {
  await open(page, "/login", "Log in");
  await page.getByLabel("Email").fill(`${handle}@swsc.example.com`);
  await page.getByLabel("Password", { exact: true }).fill("CampusVoice-Demo-2026");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL(/\/(my-reports|dashboard)$/);
}

async function save(page, name, fullPage = false) {
  if (captureDir) await page.screenshot({ path: join(captureDir, `${name}.png`), fullPage, animations: "disabled" });
}

async function checkWidths(page, routes) {
  for (const { name, path, heading, ready, fullPage } of routes) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await open(page, path, heading);
    if (ready) await ready(page);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, `${name} overflows at ${width}px`);
      responsiveChecks += 1;
      if (name === "administrator" || name === "staff") {
        const sizes = await page.locator(".recharts-wrapper:visible").evaluateAll((nodes) => nodes.map((node) => node.clientWidth));
        assert.ok(sizes.length && sizes.every((size) => size > 0), `Chart width on ${name} at ${width}px`);
      }
      if (width === 1440) await save(page, name, fullPage);
      if (width === 390 && ["landing", "student", "submission", "staff", "administrator"].includes(name)) await save(page, `${name}-mobile`);
    }
  }
}

function luminance(hex) {
  const channels = hex.replace("#", "").match(/../g).map((pair) => Number.parseInt(pair, 16) / 255)
    .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
}

try {
  if (captureDir) await mkdir(captureDir, { recursive: true });
  const guest = await browserPage();
  await open(guest, "/", /Your voice/);
  await guest.keyboard.press("Tab");
  assert.equal(await guest.evaluate(() => document.activeElement.textContent), "Skip to content");
  await guest.keyboard.press("Enter");
  assert.equal(await guest.evaluate(() => document.activeElement.id), "main-content");
  const results = await (await guest.request.get("/api/complaints?search=Broken%20fan%20in%20SWSC%20Room%20B204")).json();
  const caseId = results.items.find(({ title }) => title === demoCase).id;
  const detail = `/reports/${caseId}`;

  await checkWidths(guest, [
    { name: "landing", path: "/", heading: /Your voice/, ready: (page) => page.locator(".hero-photo img").evaluate((image) => image.decode()) },
    { name: "login", path: "/login", heading: "Log in" },
    { name: "registration", path: "/register", heading: "Create a student account" },
    { name: "about", path: "/about", heading: "How CampusVoice works" },
    { name: "community-guest", path: "/reports", heading: "Community feed", ready: (page) => page.locator(".complaint-card").first().waitFor() },
    { name: "public-case", path: detail, heading: demoCase },
  ]);

  const student = await browserPage();
  await login(student, "student3");
  await checkWidths(student, [
    { name: "student", path: "/my-reports", heading: /Welcome/, ready: (page) => page.getByText(demoCase, { exact: true }).waitFor(), fullPage: true },
    { name: "submission", path: "/submit", heading: "File a student grievance",
      ready: (page) => page.getByRole("option", { name: "Campus Facilities" }).waitFor({ state: "attached" }), fullPage: true },
    { name: "student-case", path: detail, heading: demoCase, fullPage: true },
  ]);
  const menu = student.getByRole("button", { name: "Toggle menu", exact: true });
  await menu.focus();
  await student.keyboard.press("Enter");
  const drawer = student.getByRole("dialog", { name: "CampusVoice navigation" });
  await drawer.getByRole("navigation", { name: "Mobile navigation" }).waitFor();
  await save(student, "mobile-navigation");
  await student.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  assert.equal(await menu.evaluate((button) => button === document.activeElement), true);
  await student.setViewportSize({ width: 1440, height: 1000 });
  await student.getByRole("button", { name: "Collapse sidebar" }).click();
  await student.getByRole("button", { name: "Expand sidebar" }).waitFor();
  await student.getByRole("button", { name: "Expand sidebar" }).click();

  const staff = await browserPage();
  await login(staff, "facilities");
  await checkWidths(staff, [
    { name: "staff", path: "/dashboard", heading: "Department dashboard", ready: (page) => page.locator(".recharts-wrapper").first().waitFor(), fullPage: true },
    { name: "staff-case", path: detail, heading: demoCase, ready: (page) => page.getByText("Official response or status note").waitFor(), fullPage: true },
  ]);
  await staff.setViewportSize({ width: 1440, height: 1000 });
  await open(staff, "/dashboard", "Department dashboard");
  await staff.getByLabel("Search assigned complaints").fill("Missing synthetic search marker");
  await staff.getByLabel("Search assigned complaints").press("Enter");
  await staff.getByText("No cases match this view", { exact: true }).waitFor();

  const admin = await browserPage();
  await login(admin, "admin");
  await checkWidths(admin, [
    { name: "administrator", path: "/dashboard", heading: "Administrator dashboard", ready: (page) => page.locator(".recharts-wrapper").first().waitFor(), fullPage: true },
    { name: "administration", path: "/administration", heading: "Manage departments and staff", ready: (page) => page.getByLabel("New department name").waitFor(), fullPage: true },
    { name: "student-accounts", path: "/administration/governance", heading: "Accounts and moderation", ready: (page) => page.getByRole("region", { name: "Student account table" }).waitFor(), fullPage: true },
    { name: "community-moderation", path: "/administration/governance?view=comments", heading: "Accounts and moderation", ready: (page) => page.getByLabel("Visibility").waitFor() },
    { name: "admin-case", path: detail, heading: demoCase, ready: (page) => page.getByLabel("Reassign department").waitFor(), fullPage: true },
  ]);
  await admin.setViewportSize({ width: 1440, height: 1000 });
  await open(admin, "/administration", "Manage departments and staff");
  await admin.getByRole("button", { name: "Add staff" }).click();
  await admin.getByRole("dialog", { name: "Create staff account" }).waitFor();
  await save(admin, "staff-dialog");
  await admin.keyboard.press("Escape");
  await admin.getByRole("dialog", { name: "Create staff account" }).waitFor({ state: "hidden" });
  console.log(`${responsiveChecks} page/viewport checks passed, with responsive charts and keyboard navigation`);

  const voter = await browserPage();
  await login(voter, "student2");
  await open(voter, "/reports", "Community feed");
  await voter.getByLabel("Filter by department").selectOption({ label: "Facilities" });
  const card = voter.locator(".complaint-card").filter({ has: voter.getByRole("heading", { name: demoCase }) });
  const up = card.getByRole("button", { name: `Upvote ${demoCase}` });
  const down = card.getByRole("button", { name: `Downvote ${demoCase}` });
  await up.click();
  await card.getByRole("button", { name: `Upvote ${demoCase}`, pressed: true }).waitFor();
  await voter.reload();
  await card.getByRole("button", { name: `Upvote ${demoCase}`, pressed: true }).waitFor();
  await down.click();
  await card.getByRole("button", { name: `Downvote ${demoCase}`, pressed: true }).waitFor();
  await down.click();
  await card.getByRole("button", { name: `Downvote ${demoCase}`, pressed: false }).waitFor();
  await open(voter, "/reports", "Community feed");
  await voter.locator(".workspace .complaint-card").first().waitFor();
  await save(voter, "community");

  await open(guest, "/login", "Log in");
  await guest.getByRole("button", { name: "Show password" }).click();
  assert.equal(await guest.getByLabel("Password", { exact: true }).getAttribute("type"), "text");
  await guest.getByRole("button", { name: "Hide password" }).click();
  assert.equal(await guest.getByLabel("Password", { exact: true }).getAttribute("type"), "password");
  await guest.getByLabel("Email").fill("student1@swsc.example.com");
  await guest.getByLabel("Password", { exact: true }).fill("wrong-password");
  await guest.getByRole("button", { name: "Log in", exact: true }).click();
  await guest.getByRole("alert").filter({ hasText: "Incorrect email or password" }).waitFor();
  await save(guest, "login-error");

  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await guest.route((url) => url.pathname === "/api/complaints", async (route) => {
    await held;
    await route.fulfill({ status: 503, json: { detail: "Community feed temporarily unavailable" } });
  });
  await guest.goto("/reports", { waitUntil: "domcontentloaded" });
  try {
    await guest.getByRole("status").filter({ hasText: "Loading community complaints" }).waitFor();
    await save(guest, "community-loading");
  } finally {
    release();
  }
  await guest.getByRole("alert").filter({ hasText: "Community feed temporarily unavailable" }).waitFor();
  await save(guest, "community-error");
  await guest.unrouteAll();

  const palette = await guest.evaluate(() => Object.fromEntries([
    "--ink", "--muted", "--surface", "--canvas", "--blue", "--navy", "--navy-deep", "--orange",
    "--blue-soft", "--red", "--red-soft", "--green", "--green-soft", "--orange-ink", "--orange-soft", "--control",
  ].map((key) => [key, getComputedStyle(document.documentElement).getPropertyValue(key).trim()])));
  for (const [front, back, minimum] of [
    ["--ink", "--surface", 4.5], ["--muted", "--canvas", 4.5], ["--blue", "--surface", 4.5],
    ["--navy-deep", "--orange", 4.5], ["--blue", "--blue-soft", 4.5], ["--red", "--red-soft", 4.5],
    ["--green", "--green-soft", 4.5], ["--orange-ink", "--orange-soft", 4.5], ["--control", "--surface", 3],
  ]) {
    const levels = [luminance(palette[front] === "#fff" ? "#ffffff" : palette[front]),
      luminance(palette[back] === "#fff" ? "#ffffff" : palette[back])].sort((a, b) => b - a);
    const ratio = (levels[0] + .05) / (levels[1] + .05);
    assert.ok(ratio >= minimum, `${front} on ${back}: ${ratio.toFixed(2)} below ${minimum}:1`);
  }
  assert.deepEqual(errors, []);
  console.log("Inline voting, search filters, password visibility, loading, errors and nine contrast pairs passed");
} finally {
  await browser.close();
}
