/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"

test.describe("#3325: recursive schemas", () => {
  for (const version of ["oas2", "oas3", "oas31"]) {
    test(`should end the recursion in the example value (${version})`, async ({
      page,
      swaggerUi,
    }) => {
      await page.goto(`/?url=/documents/bugs/3325-${version}.yaml`)
      await swaggerUi.toggleOperation("#operations-default-getNode")

      const example = page.locator(".responses-table .highlight-code pre")
      await expect(example).toContainText('"name"')
      expect(JSON.parse(await example.innerText())).toEqual({
        name: "string",
        children: [],
      })
    })
  }

  for (const version of ["oas2", "oas3"]) {
    test(`should render the recursive model instead of its $ref (${version})`, async ({
      page,
      swaggerUi,
    }) => {
      await page.goto(`/?url=/documents/bugs/3325-${version}.yaml`)
      await swaggerUi.toggleOperation("#operations-default-getNode")
      const response = page.locator(".responses-table")
      await response.getByRole("tab", { name: /^(Model|Schema)$/ }).click()

      const node = response.locator(".model-box")
      await expect(
        node.locator(".property-row").filter({ hasText: /^name/ })
      ).toHaveCount(1)
      const parent = node
        .locator(".property-row")
        .filter({ hasText: /^parent/ })
      await parent.locator(".model-box-control").first().click()

      await expect(
        parent.locator(".property-row").filter({ hasText: /^name/ })
      ).toBeVisible()
    })
  }
})
