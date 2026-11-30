import { test, expect } from "@playwright/test";
test("mobile navigation, pack selection and basket", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Good food",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("link", { name: "Collections", exact: true }).click();
  await expect(page).toHaveURL(/\/categories$/);
  await page.goto("/products/kerala-black-pepper");
  await page.getByRole("button", { name: "250 g", exact: true }).click();
  await page
    .getByRole("button", { name: "Add to basket", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Added to your basket");
  await page.goto("/cart");
  await expect(page.locator("main")).toContainText("Kerala Black Pepper");
  await expect(page.getByLabel("Pack for Kerala Black Pepper")).toContainText(
    "250 g",
  );
});
test("admin signs in and opens product creation", async ({ page }) => {
  test.skip(
    !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD,
    "Set seeded admin credentials to test admin UI.",
  );
  await page.goto("/login?next=/admin");
  await page
    .getByLabel("Email address", { exact: true })
    .fill(process.env.ADMIN_EMAIL!);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "A good day for flavour." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "+ Add product", exact: true }).click();
  await expect(page.getByLabel("Product name", { exact: true })).toBeVisible();
});
