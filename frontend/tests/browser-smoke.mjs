// Requires Playwright and Chrome. Run on an isolated server started with --demo.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.CAMPUSVOICE_PLAYWRIGHT;
const module = await import(modulePath ? pathToFileURL(modulePath).href : "playwright");
const { chromium } = module.default ?? module;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const baseURL = process.env.CAMPUSVOICE_UI_URL || "http://127.0.0.1:5173";
const suffix = Date.now().toString(36);
const password = "CampusVoice-Demo-2026";
const errors = [];

async function pageFor() {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 850 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  return page;
}

async function login(page, handle) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${handle}@swsc.example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/(my-reports|dashboard)$/);
}

async function submit(page, title, description, options = {}) {
  await page.goto("/submit");
  await page.getByLabel("Category", { exact: true }).selectOption({ label: options.category || "Campus Facilities" });
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Description", { exact: true }).fill(description);
  await page.getByLabel("Campus location (optional)").fill("SWSC Room B204");
  if (options.restricted) {
    await page.getByLabel("Hide my name").check();
    await page.getByLabel("Restrict to Student Support and administrators").check();
    await page.getByLabel(/Attachment/).setInputFiles({
      name: "qa-pixel.png", mimeType: "image/png", buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=", "base64"),
    });
  }
  await page.getByRole("button", { name: "Submit complaint" }).click();
  await page.getByRole("heading", { name: "Complaint submitted" }).waitFor();
  await page.getByText(/SWSC-\d{4}-[A-F0-9]{12}/).waitFor();
  const route = await page.getByRole("link", { name: "View complaint" }).getAttribute("href");
  return route;
}

async function changeStatus(page, button, status) {
  await page.getByRole("button", { name: button, exact: true }).click();
  const timeline = page.getByRole("heading", { name: "Case timeline" }).locator("..");
  await timeline.getByText(new RegExp(`· ${status}$`)).waitFor();
}

try {
  const owner = await pageFor();
  await owner.goto("/register");
  await owner.getByLabel("Name", { exact: true }).fill("Browser Student");
  await owner.getByLabel("Email").fill(`browser-${suffix}@swsc.example.com`);
  await owner.getByLabel("Password", { exact: true }).fill(password);
  await owner.getByRole("button", { name: "Create account" }).click();
  await owner.waitForURL("**/my-reports");
  await owner.getByRole("button", { name: "Log out", exact: true }).click();
  await owner.waitForURL(baseURL + "/");
  await login(owner, `browser-${suffix}`);
  const title = `SWSC B204 fan stalls during class ${suffix}`;
  const description = "The ceiling fan stops intermittently during synthetic afternoon lectures.";
  const route = await submit(owner, title, description);
  await owner.getByText("Facilities", { exact: true }).waitFor();
  await owner.goto("/my-reports");
  await owner.getByText(title, { exact: true }).waitFor();
  await owner.reload();
  await owner.getByText(title, { exact: true }).waitFor();
  console.log("A registered, signed in, routed, and persisted after refresh");

  const duplicate = await submit(owner, title, description);
  await owner.getByRole("link", { name: "Review the existing complaint" }).waitFor();
  const categories = await (await owner.request.get("/api/complaints/categories")).json();
  const category = categories.find((entry) => entry.name === "Campus Facilities");
  for (const index of [1, 2, 3]) {
    const result = await owner.request.post("/api/complaints", {
      headers: { "X-CampusVoice-Request": "1" },
      form: { title: `Pagination fixture ${suffix} ${index}`, description, category_id: category.id },
    });
    assert.equal(result.status(), 201);
  }
  const voter = await pageFor();
  await login(voter, "student2");
  await voter.goto("/reports");
  await voter.getByLabel("Search public complaints").fill(title);
  await voter.getByLabel("Search public complaints").press("Enter");
  await voter.getByText(title, { exact: true }).first().waitFor();
  await voter.goto(route);
  await voter.getByRole("button", { name: "Upvote", exact: true }).click();
  await voter.getByText(/1 up · 0 down/).waitFor();
  await voter.getByRole("button", { name: "Downvote", exact: true }).click();
  await voter.getByText(/0 up · 1 down/).waitFor();
  await voter.reload();
  await voter.getByRole("button", { name: "Downvote", pressed: true }).waitFor();
  await voter.getByRole("button", { name: "Remove vote" }).click();
  await voter.getByText(/0 up · 0 down/).waitFor();
  await voter.goto("/reports");
  await voter.getByLabel("Sort public complaints").selectOption("community");
  await voter.waitForURL(/sort=community/);
  await voter.getByText(/Wilson 0\.342/).first().waitFor();
  await voter.getByRole("button", { name: "2", exact: true }).click();
  await voter.waitForURL(/page=2/);
  await voter.getByRole("button", { name: "2", exact: true }).waitFor();
  assert.equal(await voter.getByRole("button", { name: "2", exact: true }).getAttribute("aria-current"), "page");
  console.log("B vote, switch, refresh, remove, Wilson sort, and pagination");

  const staff = await pageFor();
  await login(staff, "facilities");
  await staff.getByRole("heading", { name: "Department dashboard" }).waitFor();
  await staff.getByText(title, { exact: true }).first().waitFor();
  await staff.goto(route);
  await changeStatus(staff, "Mark acknowledged", "acknowledged");
  await changeStatus(staff, "Mark in progress", "in progress");
  await staff.getByLabel("Official response or status note").fill("Synthetic repair scheduled at the end of the lab session.");
  await staff.getByRole("button", { name: "Add response" }).click();
  await staff.getByText("Synthetic repair scheduled at the end of the lab session.").waitFor();
  await changeStatus(staff, "Mark resolved", "resolved");
  await owner.goto("/my-reports");
  const note = owner.getByText("An official response was added.", { exact: true }).locator("..");
  await note.getByRole("button", { name: "Mark as read" }).click();
  await note.getByRole("button", { name: "Mark as read" }).waitFor({ state: "detached" });
  console.log("C staff lifecycle, response, owner notification and read mark");

  const admin = await pageFor();
  await login(admin, "admin");
  await admin.getByRole("link", { name: "Manage departments and staff" }).click();
  const office = `Learning Access ${suffix}`;
  const renamed = `Learning Services ${suffix}`;
  await admin.getByLabel("New department name").fill(office);
  await admin.getByRole("button", { name: "Create department" }).click();
  await admin.getByText("Department created.", { exact: true }).waitFor();
  const name = admin.getByLabel(`Name of ${office}`, { exact: true });
  await name.fill(renamed);
  await name.locator("..").getByRole("button", { name: "Rename" }).click();
  await admin.getByText("Department renamed.", { exact: true }).waitFor();
  const department = admin.getByLabel("Department for Demo IT Officer", { exact: true });
  await department.selectOption({ label: renamed });
  await department.locator("..").getByRole("button", { name: "Save assignment" }).click();
  await admin.getByText("Staff assignment saved.", { exact: true }).waitFor();
  await admin.goto(duplicate);
  await admin.getByLabel("Reassign department").selectOption({ label: renamed });
  await admin.getByRole("button", { name: "Reassign complaint" }).click();
  await admin.getByRole("region", { name: "Priority score" }).getByText(renamed, { exact: true }).waitFor();
  await admin.goto("/dashboard");
  await admin.getByText(`${renamed} (1)`, { exact: true }).waitFor();
  console.log("D department creation, rename, staff assignment, case reassignment and analytics");

  const privateRoute = await submit(owner, `Restricted synthetic advising concern ${suffix}`,
    "A fictional scheduling concern for the Student Support demonstration.", { restricted: true });
  await owner.goto(privateRoute);
  await owner.getByText("Anonymous student", { exact: true }).waitFor();
  const attachment = await owner.getByRole("link", { name: "Download attachment" }).getAttribute("href");
  assert.equal((await owner.request.get(attachment)).status(), 200);
  assert.equal(await owner.getByRole("button", { name: "Upvote" }).count(), 0);
  for (const page of [voter, staff]) {
    await page.goto(privateRoute);
    await page.getByText("Complaint not found", { exact: true }).waitFor();
    assert.equal((await page.request.get(attachment)).status(), 404);
  }
  const support = await pageFor();
  await login(support, "support");
  await support.goto(privateRoute);
  await support.getByRole("link", { name: "Download attachment" }).waitFor();
  await changeStatus(support, "Mark acknowledged", "acknowledged");
  console.log("E restricted and anonymous UI, attachment authorization, support handling");

  const urgent = await submit(owner, `Live wire outside the SWSC west stairwell ${suffix}`,
    "A live wire hangs directly above the campus stairwell landing.", { category: "Campus Safety" });
  await voter.goto(urgent);
  await voter.getByText("84 / 100", { exact: true }).waitFor();
  await voter.getByRole("button", { name: "Downvote", exact: true }).click();
  await voter.getByText(/0 up · 1 down/).waitFor();
  await voter.getByText("84 / 100", { exact: true }).waitFor();
  await owner.setViewportSize({ width: 390, height: 844 });
  await owner.goto("/my-reports");
  await owner.getByRole("button", { name: "Toggle menu" }).click();
  await owner.getByRole("link", { name: "Community feed" }).first().waitFor();
  assert.equal(await owner.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  if (process.env.CAMPUSVOICE_SCREENSHOT) {
    await owner.screenshot({ path: process.env.CAMPUSVOICE_SCREENSHOT, fullPage: true });
  }
  assert.deepEqual(errors, []);
  console.log("F duplicate and urgent priority isolation, mobile navigation, no uncaught page errors");
} finally {
  await browser.close();
}
