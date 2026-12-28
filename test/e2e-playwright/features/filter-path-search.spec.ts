/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"

test.describe("Filter: search by tag and operation", () => {
  test.describe("petstore", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/?url=/documents/petstore.swagger.yaml&filter=true")
    })

    test("filters by tag name case-insensitively", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("USER")
      await expect(page.locator(".opblock-tag")).toHaveCount(1)
      await expect(page.locator(".opblock-tag").first()).toContainText("user")
    })

    test("filters operations by path", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("findbystatus")
      await expect(page.locator(".opblock")).toHaveCount(1)
      await expect(page.locator(".opblock-summary-path")).toContainText(
        "/pet/findByStatus"
      )
    })

    test("filters operations by summary", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("place an order")
      await expect(page.locator(".opblock")).toHaveCount(1)
      await expect(page.locator("#operations-store-placeOrder")).toBeVisible()
    })

    test("filters operations by operationId", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("getpetbyid")
      await expect(page.locator(".opblock")).toHaveCount(1)
      await expect(page.locator("#operations-pet-getPetById")).toBeVisible()
    })

    test("filters operations by method and path", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("delete /store")
      await expect(page.locator(".opblock")).toHaveCount(1)
      await expect(page.locator("#operations-store-deleteOrder")).toBeVisible()
    })

    test("explains that nothing matches the filter", async ({ page }) => {
      await page.locator(".operation-filter-input").fill("doesnotexist")
      await expect(page.locator(".opblock")).toHaveCount(0)
      await expect(
        page.getByText("No operations match the filter.")
      ).toBeVisible()
    })
  })

  test.describe("virtualized definition", () => {
    test("finds and renders an operation initially outside the viewport", async ({
      page,
    }) => {
      await page.goto("/?url=/documents/perf/many-operations.yaml&filter=true")

      const operation = page.locator("#operations-perfTag24-perfOp24_22")
      await expect(page.locator(".operation-filter-input")).toBeVisible()
      await expect(operation).toHaveCount(0)
      await page
        .locator(".operation-filter-input")
        .fill("/perf/tag24/resource22")
      await expect(operation).toBeAttached()
    })
  })
})
