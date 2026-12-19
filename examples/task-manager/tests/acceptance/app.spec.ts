// Independent browser acceptance tests, run against the production build on
// desktop and mobile. Written from the specifications only.
import { expect, test, type Page } from "@playwright/test";

const KEY = "llmc.tasks.v1";

async function add(page: Page, title: string, description = "") {
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Description", { exact: true }).fill(description);
  await page.getByRole("button", { name: "Add task" }).click();
}
const cards = (page: Page) => page.getByRole("list", { name: "Tasks" }).getByRole("article");
const titles = (page: Page) => cards(page).getByRole("heading", { level: 3 });
const checkbox = (page: Page, title: string) => page.getByRole("checkbox", { name: `Mark ${title} as completed` });

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/");
});
test.afterEach(() => { expect(errors).toEqual([]); });

test("empty dashboard", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "My Tasks" })).toBeVisible();
  const title = page.getByText("No tasks yet");
  await expect(title).toBeVisible();
  const message = page.getByText("Add your first task to get started.");
  const [above, below] = [await title.boundingBox(), await message.boundingBox()];
  expect(below!.y).toBeGreaterThanOrEqual(above!.y + above!.height);
  await expect(page.getByText("0 of 0 tasks completed")).toBeVisible();
});

test("creates a task, trims it and clears the form", async ({ page }) => {
  await add(page, "  Write report ", "Quarterly");
  await expect(titles(page)).toHaveText(["Write report"]);
  await expect(page.getByText("Quarterly")).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue("");
});

test("rejects empty and whitespace-only titles", async ({ page }) => {
  for (const title of ["", "   "]) {
    await add(page, title);
    await expect(page.getByRole("alert")).toHaveText("Title is required");
    await expect(cards(page)).toHaveCount(0);
  }
  await page.getByLabel("Title", { exact: true }).fill("x");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("controls use the theme colors and cards have rounded corners", async ({ page }) => {
  await add(page, "Styled");
  const submit = page.getByRole("button", { name: "Add task" });
  await page.mouse.move(0, 0);
  await expect(submit).toHaveCSS("background-color", "rgb(52, 84, 209)");
  await expect(submit).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.getByRole("button", { name: "All" })).toHaveCSS("background-color", "rgb(52, 84, 209)");
  await expect(page.getByRole("button", { name: "Delete Styled" })).toHaveCSS("color", "rgb(179, 38, 30)");
  await expect(cards(page)).not.toHaveCSS("border-radius", "0px");
});

test("completes, uncompletes and deletes", async ({ page }) => {
  await add(page, "One");
  await add(page, "Two");
  await checkbox(page, "One").check();
  await expect(page.getByText("1 of 2 tasks completed")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Completion" })).toHaveAttribute("value", "50");
  await expect(page.getByText("50%")).toBeVisible();
  await expect(titles(page).filter({ hasText: "One" })).toHaveCSS("text-decoration-line", "line-through");
  await expect(titles(page).filter({ hasText: "Two" })).toHaveCSS("text-decoration-line", "none");
  await checkbox(page, "One").uncheck();
  await expect(page.getByText("0 of 2 tasks completed")).toBeVisible();
  await page.getByRole("button", { name: "Delete One" }).click();
  await expect(titles(page)).toHaveText(["Two"]);
});

test("searches, filters and sorts", async ({ page }) => {
  for (const t of ["Buy milk", "Buy bread", "Call home"]) {
    await add(page, t);
    await page.waitForTimeout(5);
  }
  await expect(titles(page)).toHaveText(["Call home", "Buy bread", "Buy milk"]);
  await page.getByRole("button", { name: "Newest first" }).click();
  await expect(titles(page)).toHaveText(["Buy milk", "Buy bread", "Call home"]);
  await expect(page.getByRole("button", { name: "Oldest first" })).toBeVisible();

  await page.getByLabel("Search tasks").fill("BUY");
  await expect(titles(page)).toHaveText(["Buy milk", "Buy bread"]);
  await checkbox(page, "Buy milk").check();
  const status = page.getByRole("group", { name: "Filter by status" });
  await status.getByRole("button", { name: "Pending" }).click();
  await expect(titles(page)).toHaveText(["Buy bread"]);
  await status.getByRole("button", { name: "Completed" }).click();
  await expect(titles(page)).toHaveText(["Buy milk"]);
  await expect(status.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");
  await expect(status.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");
  await page.getByLabel("Search tasks").fill("nothing");
  await expect(page.getByText("No matching tasks")).toBeVisible();
  await expect(page.getByText("1 of 3 tasks completed")).toBeVisible();
});

test("shares state with the statistics page", async ({ page }) => {
  for (const t of ["A", "B", "C"]) await add(page, t);
  await checkbox(page, "A").check();
  await page.getByRole("link", { name: "Statistics" }).click();
  await expect(page).toHaveURL(/\/statistics$/);
  await expect(page.getByRole("heading", { level: 1, name: "Statistics" })).toBeVisible();
  for (const [label, value] of [["Total tasks", "3"], ["Completed tasks", "1"], ["Pending tasks", "2"], ["Completion rate", "33%"]]) {
    await expect(page.getByText(label!, { exact: true }).locator("..")).toContainText(value!);
  }
  const progress = page.getByRole("progressbar", { name: "Overall progress" });
  await expect(progress).toHaveAttribute("value", "33");
  const [bar, main] = [await progress.boundingBox(), await page.locator("main").boundingBox()];
  expect(bar!.width).toBeGreaterThan(main!.width * 0.8);
  await expect(page.getByRole("link", { name: "Statistics" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(cards(page)).toHaveCount(3);
});

test("persists tasks across a reload", async ({ page }) => {
  await add(page, "Keep me", "please");
  await checkbox(page, "Keep me").check();
  await page.reload();
  await expect(titles(page)).toHaveText(["Keep me"]);
  await expect(checkbox(page, "Keep me")).toBeChecked();
});

for (const [name, stored] of Object.entries({
  "invalid JSON": "{oops",
  "not an array": '{"a":1}',
  "null": "null",
  "incomplete element": '[{"id":"1","title":"x"}]',
  "valid and invalid elements": '[{"id":"1","title":"Good","description":"","status":"pending","createdAt":"2026-01-01T00:00:00.000Z","completedAt":null},{"id":"2"}]',
  "null element": "[null]",
  "completed task without a title": '[{"id":"1","description":"","status":"completed","createdAt":"2026-01-01T00:00:00.000Z","completedAt":null}]',
  "invalid status": '[{"id":"1","title":"x","description":"","status":"later","createdAt":"2026-01-01T00:00:00.000Z","completedAt":null}]',
})) {
  test(`recovers from malformed storage: ${name}`, async ({ page }) => {
    await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [KEY, stored]);
    await page.reload();
    await expect(page.getByText("No tasks yet")).toBeVisible();
    await add(page, "Works");
    await expect(titles(page)).toHaveText(["Works"]);
  });
}

test("unknown routes redirect to the dashboard", async ({ page }) => {
  await page.goto("/nowhere");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "My Tasks" })).toBeVisible();
});

test("works with the keyboard alone", async ({ page }) => {
  await page.getByLabel("Title", { exact: true }).focus();
  await page.keyboard.type("Typed");
  await page.keyboard.press("Enter");
  await expect(titles(page)).toHaveText(["Typed"]);
  await checkbox(page, "Typed").focus();
  await page.keyboard.press("Space");
  await expect(checkbox(page, "Typed")).toBeChecked();
  await page.keyboard.press("Tab");
  const remove = page.getByRole("button", { name: "Delete Typed" });
  await expect(remove).toBeFocused();
  await expect(remove).not.toHaveCSS("outline-style", "none");
  await page.keyboard.press("Enter");
  await expect(cards(page)).toHaveCount(0);
});

test("fits the viewport and shows no horizontal scrolling", async ({ page }, info) => {
  await add(page, "Averyveryverylongtitlewithoutanyspaces".repeat(2), "Description ".repeat(12));
  for (const path of ["/", "/statistics"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await info.attach(path, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  }
});

test("needs no network beyond its own files", async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith("data:")) foreign.push(r.url()); });
  await page.goto("/");
  await add(page, "Offline");
  await page.getByRole("link", { name: "Statistics" }).click();
  expect(foreign).toEqual([]);
});
