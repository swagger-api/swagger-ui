/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"
import type { Page } from "@playwright/test"

const executeOperation = async (page: Page, query = ""): Promise<void> => {
  await page.route("**/store/inventory", (route) =>
    route.fulfill({ json: { available: 1 } })
  )
  await page.goto(`/?url=/documents/petstore.swagger.yaml${query}`)
  const operation = page.locator("#operations-store-getInventory")
  await operation.locator(".opblock-summary-control").click()
  await operation.getByRole("button", { name: "Try it out" }).click()
  await operation.getByRole("button", { name: "Execute" }).click()
  await expect(operation.locator(".live-responses-table")).toBeVisible()
}

test.describe("Copy buttons: only the button has a name", () => {
  for (const { label, query } of [
    { label: "Copy path to clipboard", query: "" },
    { label: "Copy cURL command to clipboard", query: "" },
    { label: "Copy code to clipboard", query: "" },
    {
      label: "Copy request snippet to clipboard",
      query: "&requestSnippetsEnabled=true",
    },
  ]) {
    test(label, async ({ page }) => {
      await executeOperation(page, query)

      const operation = page.locator("#operations-store-getInventory")
      const button = operation.getByRole("button", { name: label })
      await expect(button.first()).toHaveAttribute("title", label)
      const buttonCount = await button.count()
      await expect(operation.getByLabel(label)).toHaveCount(buttonCount)
      await expect(operation.getByTitle(label)).toHaveCount(buttonCount)
    })
  }
})
