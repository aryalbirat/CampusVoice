// Run against a disposable CampusVoice demo database with Playwright available locally.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const modulePath = process.env.CAMPUSVOICE_PLAYWRIGHT;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : "playwright");
const channel = process.env.CAMPUSVOICE_BROWSER_CHANNEL || "chrome";
const browser = await chromium.launch({ channel, headless: true });
const baseURL = process.env.CAMPUSVOICE_UI_URL || "http://127.0.0.1:5173";
const captureDir = process.env.CAMPUSVOICE_SCREEN_DIR;
const stamp = `${Date.now()}-${channel}`;
const title = `Synthetic lab fan discussion ${stamp}`;
const message = "The fan stopped again during the afternoon lab session.";
const studentName = "Synthetic Campus Student";
const email = `governance-${stamp}@swsc.example.com`;
const password = "CampusVoice-Demo-2026";
const pageErrors = [];

async function page() {
  const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const tab = await context.newPage();
  tab.on("pageerror", (issue) => pageErrors.push(issue.message));
  return tab;
}

async function login(tab, userEmail) {
  await tab.goto("/login");
  await tab.getByLabel("Email", { exact: true }).fill(userEmail);
  await tab.getByLabel("Password", { exact: true }).fill(password);
  await tab.getByRole("button", { name: "Log in", exact: true }).click();
  await tab.waitForURL(/\/(my-reports|dashboard)$/);
}

async function screen(tab, name) {
  if (!captureDir) return;
  await mkdir(captureDir, { recursive: true });
  await tab.screenshot({ path: join(captureDir, `${name}.png`), animations: "disabled" });
}

try {
  const student = await page();
  await student.goto("/register");
  await student.getByText("Optional study profile", { exact: true }).click();
  await student.getByLabel("Programme", { exact: true }).selectOption("BCA");
  await student.getByLabel("Semester", { exact: true }).selectOption("3");
  await student.getByLabel("Academic year", { exact: true }).selectOption("2");
  await student.getByLabel("Name", { exact: true }).fill(studentName);
  await student.getByLabel("Email", { exact: true }).fill(email);
  await student.getByLabel("Password", { exact: true }).fill(password);
  await student.getByRole("button", { name: "Create account" }).click();
  await student.waitForURL("**/my-reports");
  await student.getByText("Student workspace · BCA · Semester 3 · Year 2", { exact: true }).waitFor();
  await student.getByText("Edit study details", { exact: true }).click();
  await student.getByLabel("Semester", { exact: true }).selectOption("4");
  await student.getByRole("button", { name: "Save study details" }).click();
  await student.getByText("Study profile saved.", { exact: true }).waitFor();
  await student.getByRole("heading", { name: "Study profile" }).scrollIntoViewIfNeeded();
  await screen(student, "persistent-study-profile");
  const secondSession = await page();
  await login(secondSession, email);
  await secondSession.getByText("Student workspace · BCA · Semester 4 · Year 2", { exact: true }).waitFor();
  console.log("Registration, study-profile editing and persistence in a second browser context passed");

  await student.goto("/submit");
  await student.getByLabel("Category", { exact: true }).selectOption({ label: "Campus Facilities" });
  await student.getByLabel("Title", { exact: true }).fill(title);
  await student.getByLabel("Description", { exact: true }).fill("The synthetic fixture stopped during an afternoon lab.");
  await student.getByLabel("Hide my name").check();
  await student.getByRole("button", { name: "Submit complaint" }).click();
  await student.getByRole("heading", { name: "Complaint submitted" }).waitFor();
  const caseUrl = await student.getByRole("link", { name: "View complaint" }).getAttribute("href");
  await student.getByRole("link", { name: "View complaint" }).click();
  await student.getByLabel("Your comment").fill(message);
  await student.getByLabel("Hide my display name").uncheck();
  await student.getByRole("button", { name: "Post comment" }).click();
  const discussion = student.getByRole("region", { name: "Community discussion", exact: true });
  await discussion.getByText(message, { exact: true }).waitFor();
  await discussion.getByText("Anonymous student", { exact: true }).waitFor();
  await screen(student, "public-student-discussion");

  const guest = await page();
  await guest.goto("/reports");
  const search = guest.getByLabel("Search public complaints");
  await search.fill(title);
  await search.press("Enter");
  const searchCase = guest.getByRole("article").filter({ has: guest.getByRole("heading", { name: title, exact: true }) });
  await searchCase.getByRole("link", { name: "1 comment", exact: true }).click();
  await guest.getByRole("region", { name: "Community discussion", exact: true }).getByText(message, { exact: true }).waitFor();
  assert.equal(await guest.evaluate(() => document.activeElement.id), "discussion");
  assert.equal(await guest.getByText(studentName, { exact: true }).count(), 0);
  assert.equal(await guest.getByText("Case timeline", { exact: true }).count(), 0);

  const admin = await page();
  await login(admin, "admin@swsc.example.com");
  await admin.goto("/administration/governance?view=comments");
  const comment = admin.getByRole("listitem").filter({ hasText: title }).filter({ hasText: message });
  await comment.getByRole("button", { name: "Hide comment", exact: true }).click();
  await admin.getByRole("dialog", { name: "Hide comment?" }).getByRole("button", { name: "Confirm hide comment" }).click();
  await admin.getByText("Comment hidden.", { exact: true }).waitFor();
  await guest.reload();
  await guest.getByText("No community comments yet", { exact: true }).waitFor();
  await admin.getByLabel("Visibility").selectOption("hidden");
  await comment.getByText(message, { exact: true }).waitFor();
  await screen(admin, "comment-moderation");
  await comment.getByRole("button", { name: "Restore comment", exact: true }).click();
  await admin.getByRole("dialog", { name: "Restore comment?" }).getByRole("button", { name: "Confirm restore comment" }).click();
  await admin.getByText("Comment restored.", { exact: true }).waitFor();
  await guest.reload();
  await guest.getByText(message, { exact: true }).waitFor();
  console.log("Public count and discussion, anonymous author protection, hide and restore passed");

  await admin.getByRole("link", { name: "Students", exact: true }).click();
  const accountSearch = admin.getByLabel("Search student accounts");
  await accountSearch.fill(email);
  await accountSearch.press("Enter");
  const accountRow = admin.getByRole("row").filter({ hasText: email });
  await accountRow.getByRole("button", { name: "Suspend access" }).click();
  await admin.getByRole("dialog", { name: "Suspend access?" }).getByRole("button", { name: "Confirm suspend access" }).click();
  await accountRow.getByText("Suspended", { exact: true }).waitFor();
  await screen(admin, "student-account-moderation");
  assert.equal((await student.request.get("/api/auth/me")).status(), 401);
  assert.equal((await secondSession.request.get("/api/auth/me")).status(), 401);
  await student.goto("/my-reports");
  await student.waitForURL("**/login");
  await accountRow.getByRole("button", { name: "Restore access" }).click();
  await admin.getByRole("dialog", { name: "Restore access?" }).getByRole("button", { name: "Confirm restore access" }).click();
  await accountRow.getByText("Active", { exact: true }).waitFor();
  assert.equal((await secondSession.request.get("/api/auth/me")).status(), 401);
  await login(student, email);
  await student.getByText(title, { exact: true }).waitFor();
  await student.goto(caseUrl);
  await student.getByText(message, { exact: true }).waitFor();
  await admin.setViewportSize({ width: 360, height: 860 });
  assert.equal(await admin.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  assert.deepEqual(pageErrors, []);
  console.log("Suspension invalidated both sessions; reinstatement required fresh login and preserved records");
} finally {
  await browser.close();
}
