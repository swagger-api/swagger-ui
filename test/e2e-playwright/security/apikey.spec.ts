/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"

// WCAG 2.5.3 Label in Name: the accessible name must match the visible text
const documents = [
  { name: "OpenAPI 2.0", url: "/?url=/documents/petstore.swagger.yaml" },
  { name: "OpenAPI 3.1", url: "/?url=/documents/security/apikey-oas31.yaml" },
]

test.describe("ApiKey Authorization", () => {
  for (const doc of documents) {
    test(`should name the Authorize and Logout buttons by their visible text (${doc.name})`, async ({
      page,
    }) => {
      await page.goto(doc.url)
      // open authorization dialog
      await page.locator(".btn.authorize").click()
      const apiKeyScheme = page
        .locator(".modal-ux-content .auth-container")
        .filter({ hasText: "api_key (apiKey)" })

      const authorizeButton = apiKeyScheme.locator(
        ".auth-btn-wrapper .authorize"
      )
      await expect(authorizeButton).toHaveAccessibleName("Authorize")

      await apiKeyScheme.locator("input").fill("my-api-key")
      await authorizeButton.click()

      const logoutButton = apiKeyScheme
        .locator(".auth-btn-wrapper button")
        .filter({ hasText: "Logout" })
      await expect(logoutButton).toHaveAccessibleName("Logout")
    })
  }
})
