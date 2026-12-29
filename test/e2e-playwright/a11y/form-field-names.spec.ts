/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"

test.describe("Names of form fields", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(
      "/?url=/documents/a11y/form-field-names.openapi.yaml&docExpansion=full&tryItOutEnabled=true"
    )
  })

  test("should name fields after their parameter or property", async ({
    page,
  }) => {
    const field = (name: string) => page.getByLabel(name, { exact: true })

    await expect(field("itemId")).toHaveAttribute("aria-required", "true")
    await expect(field("status")).toHaveValue("")
    await expect(field("tags item 1")).toHaveValue("red")
    await expect(field("range")).toBeVisible()
    await expect(field("Request body")).toBeVisible()

    await field("Request content type").selectOption("multipart/form-data")
    await expect(field("photo")).toHaveAttribute("type", "file")
  })

  test("should keep the name when a field has an error", async ({
    page,
    swaggerUi,
  }) => {
    await swaggerUi.execute()

    const field = page.locator('[data-param-name="itemId"] input')
    await expect(field).toHaveAccessibleDescription(
      "Required field is not provided"
    )
    await expect(field).toHaveAccessibleName("itemId")
  })

  test('should toggle the "Send empty value" checkbox next to the clicked text', async ({
    page,
  }) => {
    const toggle = (name: string) =>
      page.locator(`[data-param-name="${name}"] .parameter__empty_value_toggle`)

    await toggle("hint").getByText("Send empty value").click()
    await expect(toggle("hint").locator("input")).toBeChecked()
    await expect(toggle("note").locator("input")).not.toBeChecked()
  })
})
