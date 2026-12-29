import { expect, test } from "@playwright/test";

test.describe("IUI Studio Vertical Slice", () => {
  test("navigates Assistants, UI Library, and Live Playground", async ({ page }) => {
    await page.goto("http://localhost:3000/");
    await expect(page.getByRole("heading", { name: "Deployed assistants" })).toBeVisible();

    await page.getByRole("link", { name: "UI Library" }).click();
    await expect(page.getByRole("heading", { name: "Web Analytics Dashboard" })).toBeVisible();

    await page.getByRole("link", { name: "Assistants" }).click();
    await page.getByRole("link", { name: "Order Support Assistant" }).click();
    await expect(page.getByText("Live OpenUI Playground")).toBeVisible();
  });
});
