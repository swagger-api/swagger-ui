/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"
import type { Page } from "@playwright/test"

const documentedResponses = (page: Page) =>
  page.locator(".responses-table:not(.live-responses-table)")
const documentedResponsesToggle = (page: Page) =>
  page.getByRole("button", { name: "Responses", exact: true })
const serverResponse = (page: Page) => page.locator(".server-response")

const definitions = [
  {
    version: "OpenAPI 2.0",
    url: "/documents/petstore.swagger.yaml",
    operation: "#operations-pet-addPet",
    request: "**/pet",
  },
  {
    version: "OpenAPI 3.0",
    url: "/documents/petstore-expanded.openapi.yaml",
    operation: "#operations-default-addPet",
    request: "**/pets",
  },
]

definitions.forEach(({ version, url, operation, request }) => {
  test.describe(`#11200: Server response and documented responses in ${version}`, () => {
    test.beforeEach(async ({ page, swaggerUi }) => {
      await page.route(request, (route) =>
        route.fulfill({
          status: 200,
          headers: { "access-control-allow-origin": "*" },
          contentType: "application/json",
          body: '{"from":"server"}',
        })
      )
      await page.goto(`/?url=${url}`)
      await swaggerUi.toggleOperation(operation)
      await expect(documentedResponses(page)).toBeVisible()
    })

    test("should expand and collapse the documented responses", async ({
      page,
      swaggerUi,
    }) => {
      await swaggerUi.tryItOut()
      await swaggerUi.execute()

      await documentedResponsesToggle(page).click()
      await expect(documentedResponses(page)).toBeVisible()

      await documentedResponsesToggle(page).click()
      await expect(documentedResponses(page)).toBeHidden()
    })

    test("should show the server response first and collapse the documented responses", async ({
      page,
      swaggerUi,
    }) => {
      await swaggerUi.tryItOut()
      await swaggerUi.execute()

      await expect(serverResponse(page)).toContainText('"from": "server"')
      await expect(documentedResponses(page)).toBeHidden()

      const answer = await page.locator(".live-responses-table").boundingBox()
      const curl = await page.locator(".curl-command").boundingBox()
      expect(answer!.y).toBeLessThan(curl!.y)
    })

    test("should restore the documented responses after clearing", async ({
      page,
      swaggerUi,
    }) => {
      await swaggerUi.tryItOut()
      await swaggerUi.execute()
      await expect(documentedResponses(page)).toBeHidden()

      await page.getByRole("button", { name: "Clear" }).click()

      await expect(serverResponse(page)).toHaveCount(0)
      await expect(documentedResponses(page)).toBeVisible()
    })
  })
})
