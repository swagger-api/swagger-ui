/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"
import type { Page } from "@playwright/test"

const PAGE = "/pages/modern-layout/"
const DOCUMENT = "/documents/features/modern-layout.openapi.yaml"
const PHONE = { width: 390, height: 844 }

const openLayout = async (page: Page, query = ""): Promise<void> => {
  await page.goto(`${PAGE}?url=${DOCUMENT}${query}`)
  await expect(page.locator(".opblock").first()).toBeVisible()
}

const search = (page: Page) =>
  page.getByRole("searchbox", { name: "Search operations" })

const entry = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Operations" })
    .getByRole("link", { name })

const collapseAll = (page: Page) =>
  page.getByRole("button", { name: /^Collapse all/ })

const expandOperations = async (page: Page, count: number): Promise<void> => {
  const controls = page.locator(".opblock-summary-control")
  for (let index = 0; index < count; index += 1) {
    await controls.nth(index).click()
  }
}

test.describe("ModernLayout: navigation", () => {
  test("lists the operations as deep links, grouped by tag", async ({
    page,
  }) => {
    await openLayout(page)

    await expect(page.locator(".modern-group__title")).toHaveText([
      "Items",
      "Orders",
    ])
    await expect(page.locator(".modern-entry")).toHaveCount(5)
    await expect(entry(page, "Place an order")).toHaveAttribute(
      "href",
      "#/Orders/placeOrder"
    )
  })

  test("offers buttons when deep linking is off", async ({ page }) => {
    await openLayout(page, "&deepLinking=false")

    await expect(page.locator("a.modern-entry")).toHaveCount(0)
    await page.getByRole("button", { name: "POST Place an order" }).click()
    await expect(page.locator("#operations-Orders-placeOrder")).toHaveClass(
      /is-open/
    )
  })

  test("opens an operation of a collapsed tag and moves the focus there", async ({
    page,
  }) => {
    await openLayout(page)
    await page.locator("#operations-tag-Orders .expand-operation").click()
    await expect(page.locator("#operations-Orders-placeOrder")).toHaveCount(0)

    await entry(page, "Place an order").click()

    const operation = page.locator("#operations-Orders-placeOrder")
    await expect(operation).toHaveClass(/is-open/)
    await expect(operation).toBeInViewport()
    await expect(operation.locator(".opblock-summary-control")).toBeFocused()
  })

  test("reaches operations that are not rendered yet", async ({ page }) => {
    const paths = Object.fromEntries(
      Array.from({ length: 200 }, (_, index) => [
        `/items/${index}`,
        {
          get: {
            tags: ["Items"],
            operationId: `item${index}`,
            responses: { 200: { description: "OK" } },
          },
        },
      ])
    )
    await page.route(/^[^?]+\/large\.json$/, (route) =>
      route.fulfill({
        json: {
          openapi: "3.0.3",
          info: { title: "Large", version: "1" },
          paths,
        },
      })
    )
    await page.goto(`${PAGE}?url=/large.json`)

    await entry(page, "/items/180").click()

    const operation = page.locator("#operations-Items-item180")
    await expect(operation).toHaveClass(/is-open/)
    await expect(operation).toBeInViewport()
  })

  for (const phrase of ["place an", "PLACEORDER", "post /orders"]) {
    test(`finds an operation by "${phrase}"`, async ({ page }) => {
      await openLayout(page)
      await search(page).fill(phrase)
      await expect(page.locator(".modern-entry__label")).toHaveText([
        "Place an order",
      ])
    })
  }

  test("can be used with the keyboard only", async ({ page }) => {
    await openLayout(page)
    await page.keyboard.press("Control+k")
    await expect(search(page)).toBeFocused()

    await page.keyboard.type("item")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await expect(entry(page, "Create an item")).toBeFocused()
    await page.keyboard.press("Enter")

    await expect(page.locator("#operations-Items-createItem")).toHaveClass(
      /is-open/
    )
  })

  test("explains a search without matches and can clear it", async ({
    page,
  }) => {
    await openLayout(page)
    await search(page).fill("nothing")
    await expect(page.getByText("No operations match “nothing”.")).toBeVisible()

    await page.getByRole("button", { name: "Clear search" }).click()

    await expect(search(page)).toBeFocused()
    await expect(page.locator(".modern-entry")).toHaveCount(5)
  })
})

test.describe("ModernLayout: collapse all", () => {
  test("appears with the second expanded operation and keeps the tags open", async ({
    page,
  }) => {
    await openLayout(page)
    await expandOperations(page, 1)
    await expect(collapseAll(page)).toHaveCount(0)
    await page.locator(".opblock-summary-control").nth(1).click()

    await collapseAll(page).click()

    await expect(page.locator(".opblock-body")).toHaveCount(0)
    await expect(page.locator(".opblock-tag-section.is-open")).toHaveCount(2)
    await expect(page.getByRole("navigation")).toBeFocused()
  })

  test("includes webhooks and operations that are expanded by default", async ({
    page,
  }) => {
    await openLayout(page, "&docExpansion=full")
    await expect(page.locator(".opblock-body")).toHaveCount(6)

    await collapseAll(page).click()

    await expect(page.locator(".opblock-body")).toHaveCount(0)
  })
})

test.describe("ModernLayout: server and authorization", () => {
  test("stay visible at the end of the page", async ({ page }) => {
    await openLayout(page, "&docExpansion=full")
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))

    await expect(page.getByRole("combobox", { name: "Servers" })).toHaveCount(1)
    await expect(
      page.getByRole("combobox", { name: "Servers" })
    ).toBeInViewport()
    await expect(page.locator(".btn.authorize")).toBeInViewport()
  })

  test("shows who is authorized", async ({ page }) => {
    await openLayout(page)
    const status = page.locator(".modern-connection__status")
    await expect(status).toHaveText("Not authorized")

    await page.locator(".btn.authorize").click()
    const dialog = page.getByRole("dialog", {
      name: "Available authorizations",
    })
    await dialog.locator("input").fill("token")
    await dialog.locator(".btn.authorize").click()
    await page.keyboard.press("Escape")

    await expect(status).toHaveText("AuthorizedaccessToken")
  })

  test("the dialog holds the focus and gives it back", async ({ page }) => {
    await openLayout(page)
    const opener = page
      .locator("#operations-Items-createItem")
      .getByRole("button", { name: /authorization button/ })
    await opener.press("Enter")
    const dialog = page.getByRole("dialog", {
      name: "Available authorizations",
    })
    await expect(dialog.locator("input")).toBeFocused()

    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press("Tab")
      await expect(dialog.locator(":focus")).toHaveCount(1)
    }
    await page.keyboard.press("Escape")

    await expect(dialog).toHaveCount(0)
    await expect(opener).toBeFocused()
  })
})

test.describe("ModernLayout: small screens", () => {
  test.use({ viewport: PHONE })

  test("shows the navigation on demand and never scrolls sideways", async ({
    page,
  }) => {
    await openLayout(page)
    const menuButton = page.getByRole("button", { name: "Operations" })
    await expect(search(page)).toBeHidden()

    await menuButton.click()
    await expect(menuButton).toHaveAttribute("aria-expanded", "true")
    await entry(page, "Place an order").click()

    await expect(page.locator("#operations-Orders-placeOrder")).toHaveClass(
      /is-open/
    )
    await expect(search(page)).toBeHidden()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test("Escape closes the menu and returns to its button", async ({ page }) => {
    await openLayout(page)
    await page.keyboard.press("Control+k")
    await expect(search(page)).toBeFocused()

    await page.keyboard.press("Escape")

    const menuButton = page.getByRole("button", { name: "Operations" })
    await expect(menuButton).toBeFocused()
    await expect(menuButton).toHaveAttribute("aria-expanded", "false")
  })

  test("a lock opens the dialog while the menu is closed", async ({ page }) => {
    await openLayout(page)
    await page
      .locator("#operations-Items-createItem .authorization__btn")
      .click()
    await expect(
      page.getByRole("dialog", { name: "Available authorizations" })
    ).toBeVisible()
  })
})

test.describe("ModernLayout: theme", () => {
  test("follows the operating system until the reader chooses", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" })
    await openLayout(page)
    const themeSwitch = page.getByRole("button", { name: "Dark theme" })
    await expect(page.locator("html")).toHaveClass("dark-mode")
    await expect(themeSwitch).toHaveAttribute("aria-pressed", "true")

    await themeSwitch.click()
    await page.reload()

    await expect(themeSwitch).toHaveAttribute("aria-pressed", "false")
    await expect(page.locator("html")).not.toHaveClass("dark-mode")
  })
})

test("other layouts keep their icons, links and popup", async ({ page }) => {
  await page.goto(`/?url=${DOCUMENT}&deepLinking=true`)
  await expect(page.locator(".opblock").first()).toBeVisible()

  await expect(page.locator(".modern-layout, .modern-icon")).toHaveCount(0)
  await expect(page.locator(".opblock-summary-path a")).toHaveCount(5)
  await page.locator(".btn.authorize").click()
  await expect(page.locator(".modal-ux")).not.toHaveAttribute("role")
})
