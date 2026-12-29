/**
 * @prettier
 */
import { test, expect } from "../support/fixtures"
import type { Page } from "@playwright/test"

const OPERATION = "#operations-pet-addPet"

const openOperation = async (page: Page, document: string): Promise<void> => {
  await page.goto(`/?url=/documents/${document}`)
  await page.locator(".opblock-summary-control").first().click()
  await expect(page.locator(".opblock.is-open")).toBeVisible()
}

/** Elements with block content inside elements that only allow text-level content. */
const MISPLACED_ELEMENTS = [
  "button :is(div, p, pre)",
  "h1 :is(div, p, pre)",
  "h3 :is(div, p, pre)",
  "label :is(div, p, pre)",
  "small :is(div, p, pre)",
  "hgroup > :not(h1, h4, p, button)",
].join(", ")

const findDuplicateIds = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id)
    return ids.filter((id, index) => ids.indexOf(id) !== index)
  })

const findControlsWithoutTarget = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll("[role=tab][aria-controls]")]
      .map((tab) => tab.getAttribute("aria-controls")!)
      .filter((id) => !document.getElementById(id))
  )

test.describe("Valid HTML", () => {
  for (const { version, document } of [
    { version: "OpenAPI 2.0", document: "petstore.swagger.yaml" },
    { version: "OpenAPI 3.0", document: "petstore-expanded.openapi.yaml" },
    { version: "OpenAPI 3.1", document: "features/webhooks-openAPI31.yaml" },
  ]) {
    test(`${version}: elements are only used where HTML allows them`, async ({
      page,
    }) => {
      await openOperation(page, document)

      await expect(page.locator(MISPLACED_ELEMENTS)).toHaveCount(0)
      expect(await findDuplicateIds(page)).toEqual([])
      expect(await findControlsWithoutTarget(page)).toEqual([])
    })
  }

  test("the heading of a tag contains its name only", async ({ page }) => {
    await openOperation(page, "petstore.swagger.yaml")

    const tag = page.locator('.opblock-tag[data-tag="pet"]')
    await expect(
      tag.getByRole("heading", { name: "pet", exact: true })
    ).toBeVisible()
    await expect(tag).toContainText("Everything about your Pets")
  })

  test("the properties of an object model are row headers", async ({
    page,
  }) => {
    await openOperation(page, "petstore.swagger.yaml")

    const operation = page.locator(OPERATION)
    await operation.getByRole("tab", { name: "Model" }).first().click()
    await expect(
      operation.getByRole("rowheader", { name: "name*" }).first()
    ).toBeVisible()
  })
})
