/**
 * @prettier
 */
import type { Page } from "@playwright/test"
import {
  test,
  expect,
  schemaLocators,
  UNIFIED_JSON_SCHEMA_PARAM,
} from "../support/fixtures"

// Numbers a double cannot hold: they must be shown, validated and sent as written
const DECIMAL = "9999999999999.999999"
const INT64_MAX = "9223372036854775807"
const EXTERNAL = "8888888888888.888887"
const TEXT = "12345678901234567891"

const API = "https://big-numbers.test"
const versions = ["2.0", "3.0.4", "3.1.2", "3.2.0"]
const isOAS2 = (version: string) => version === "2.0"

const header = (version: string) =>
  isOAS2(version)
    ? `swagger: "2.0"
host: big-numbers.test
schemes: [https]`
    : `openapi: ${version}
servers: [{ url: "${API}" }]`

const schemas = (version: string, body: string) =>
  isOAS2(version)
    ? `definitions:
  Price: ${body}`
    : `components:
  schemas:
    Price: ${body}`

const priceDocument = (version: string) => {
  const parameter = (keywords: string) =>
    isOAS2(version) ? keywords : `schema: { ${keywords} }`
  const prefill = isOAS2(version) ? "default" : "example"

  return `${header(version)}
info: { title: Big numbers, version: "1" }
paths:
  /price/{id}:
    get:
      operationId: getPrice
      parameters:
        - { name: id, in: path, required: true, ${parameter(`type: integer, ${prefill}: ${INT64_MAX}, maximum: ${INT64_MAX}`)} }
        - { name: price, in: query, ${parameter(`type: number, ${prefill}: ${DECIMAL}, maximum: ${DECIMAL}`)} }
      responses: { "200": { description: OK } }
${schemas(
  version,
  `{ type: object, properties: { price: { type: number, maximum: ${DECIMAL} }, id: { type: integer, maximum: ${INT64_MAX} }, external: { $ref: "/external.yaml#/Price" } } }`
)}
`
}

// every field below is a string by specification, written without quotes
const textDocument = (version: string) => `${header(version)}
info: { title: ${TEXT}, version: ${TEXT}, description: ${TEXT}, contact: { name: ${TEXT}, email: ${TEXT} }, license: { name: ${TEXT} } }
tags: [{ name: ${TEXT}, description: ${TEXT} }]
paths:
  /text:
    get:
      tags: [${TEXT}]
      summary: ${TEXT}
      description: ${TEXT}
      parameters: [{ name: ${TEXT}, in: query, description: ${TEXT}, ${isOAS2(version) ? "type: string" : "schema: { type: string }"} }]
      responses: { "200": { description: ${TEXT} } }
${schemas(version, `{ type: object, title: ${TEXT}, description: ${TEXT} }`)}
`

const postDocument = (requestBody: string, version = "3.0.4") => `
${header(version)}
info: { title: Big numbers, version: "1" }
paths:
  /post:
    post:
      operationId: post
      requestBody: { content: { ${requestBody} } }
      responses: { "200": { description: OK } }
`

const openDocument = async (page: Page, body: string, options = {}) => {
  await page.route(
    (url) => url.pathname === "/big-numbers.yaml",
    (route) => route.fulfill({ body, contentType: "application/yaml" })
  )
  await page.route(
    (url) => url.pathname === "/external.yaml",
    (route) =>
      route.fulfill({
        body: `Price: { type: number, maximum: ${EXTERNAL} }`,
        contentType: "application/yaml",
      })
  )
  const query = new URLSearchParams({
    url: "/big-numbers.yaml",
    docExpansion: "full",
    defaultModelExpandDepth: "20",
    defaultModelsExpandDepth: "20",
    ...options,
  })
  await page.goto(`/?${query}`)
}

/** Answers API calls and returns the list of received requests. */
const mockAPI = async (page: Page) => {
  const requests: { url: string; body: string }[] = []

  await page.route(`${API}/**`, async (route) => {
    const request = route.request()
    requests.push({
      url: decodeURIComponent(request.url()),
      body: request.postData() ?? "",
    })
    await route.fulfill({
      body: `{"id":${INT64_MAX},"price":${DECIMAL}}`,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
    })
  })

  return requests
}

test.describe("Numbers a double cannot hold", () => {
  for (const version of versions) {
    test.describe(`OpenAPI ${version}`, () => {
      for (const unified of ["false", "true"]) {
        const options = { [UNIFIED_JSON_SCHEMA_PARAM]: unified }

        test(`should render exact limits (unified view: ${unified})`, async ({
          page,
        }) => {
          await openDocument(page, priceDocument(version), options)

          const schemaUi = schemaLocators(page, unified === "true")
          const models = schemaUi.modelsSection()
          // the other views start expanded
          if (unified === "false" && ["2.0", "3.0.4"].includes(version)) {
            await schemaUi
              .modelToggle(models, ".model-box-control")
              .first()
              .click()
          }

          await expect(models).toContainText(DECIMAL)
          await expect(models).toContainText(INT64_MAX)
          await expect(models).toContainText(EXTERNAL)
        })
      }

      test("should send and display exact values", async ({
        page,
        swaggerUi,
      }) => {
        const requests = await mockAPI(page)
        await openDocument(page, priceDocument(version))
        await swaggerUi.tryItOut()
        await swaggerUi.execute()

        const url = `${API}/price/${INT64_MAX}?price=${DECIMAL}`
        await expect(page.locator(".request-url pre")).toHaveText(url)
        await expect(page.locator(".curl-command")).toContainText(url)
        const response = page.locator(".live-responses-table")
        await expect(response).toContainText(`"id": ${INT64_MAX}`)
        await expect(response).toContainText(`"price": ${DECIMAL}`)
        expect(requests.map((request) => request.url)).toEqual([url])
      })

      test("should validate against exact limits", async ({
        page,
        swaggerUi,
      }) => {
        const requests = await mockAPI(page)
        await openDocument(page, priceDocument(version))
        await swaggerUi.tryItOut()
        const inputs = page.locator(".parameters input[type=text]")
        await inputs.nth(0).fill("9223372036854775808")
        await inputs.nth(1).fill("10000000000000")
        await swaggerUi.execute()

        await expect(page.locator(".parameters input.invalid")).toHaveCount(2)
        expect(requests).toEqual([])
      })

      test("should render text fields written as numbers", async ({ page }) => {
        await openDocument(page, textDocument(version))

        await expect(page.locator(".info .title")).toContainText(TEXT)
        await expect(page.locator(".info .version").first()).toHaveText(
          new RegExp(TEXT)
        )
        await expect(page.locator(".opblock-tag").first()).toContainText(TEXT)
        await expect(page.locator(".parameter__name")).toContainText(TEXT)
        await expect(page.locator(".models")).toContainText(TEXT)
        await expect(page.getByText("Could not render")).toHaveCount(0)
      })
    })
  }

  test("should render server variables written as numbers", async ({
    page,
  }) => {
    const document = priceDocument("3.0.4").replace(
      /servers:.*/,
      `servers: [{ url: "${API}/{tenant}", variables: { tenant: { default: ${INT64_MAX}, enum: [5, ${INT64_MAX}] } } }]`
    )
    await openDocument(page, document)

    await expect(page.locator(".computed-url")).toContainText(
      `${API}/${INT64_MAX}`
    )
    await expect(page.locator(".servers table select")).toHaveValue(INT64_MAX)
  })

  for (const version of ["3.0.4", "3.1.2"]) {
    test(`should keep the string type of examples (OpenAPI ${version})`, async ({
      page,
    }) => {
      await openDocument(
        page,
        postDocument(
          `application/json: { schema: { type: object, properties: { account: { type: string, example: ${TEXT} } } } }`,
          version
        )
      )

      await expect(page.locator(".body-param__example")).toContainText(
        `"account": "${TEXT}"`
      )
    })
  }

  test.describe("OpenAPI 3.x form request bodies", () => {
    const schema = `{ type: object, properties: { id: { type: integer, example: ${INT64_MAX} }, obj: { type: object, example: { n: ${DECIMAL} } }, list: { type: array, items: { type: integer }, example: [${INT64_MAX}, 5] } } }`

    test("should send application/x-www-form-urlencoded exactly", async ({
      page,
      swaggerUi,
    }) => {
      const requests = await mockAPI(page)
      await openDocument(
        page,
        postDocument(`application/x-www-form-urlencoded: { schema: ${schema} }`)
      )
      await swaggerUi.tryItOut()
      await swaggerUi.execute()

      await expect.poll(() => requests.length).toBe(1)
      const body = new URLSearchParams(requests[0].body)
      expect(body.get("id")).toBe(INT64_MAX)
      expect(JSON.stringify(body.get("obj"))).toContain(DECIMAL)
      expect(body.get("list")).toBe(`${INT64_MAX},5`)
    })

    test("should send multipart/form-data exactly", async ({
      page,
      swaggerUi,
    }) => {
      const requests = await mockAPI(page)
      await openDocument(
        page,
        postDocument(`multipart/form-data: { schema: ${schema} }`)
      )
      await swaggerUi.tryItOut()
      await swaggerUi.execute()

      await expect.poll(() => requests.length).toBe(1)
      const { body } = requests[0]
      expect(body).toContain(`name="id"\r\n\r\n${INT64_MAX}\r\n`)
      expect(body).toContain(DECIMAL)
      expect(body).toContain(`name="list"\r\n\r\n${INT64_MAX},5\r\n`)
    })
  })

  test("should send deepObject query parameters exactly", async ({
    page,
    swaggerUi,
  }) => {
    const requests = await mockAPI(page)
    await openDocument(
      page,
      `${header("3.0.4")}
info: { title: Big numbers, version: "1" }
paths:
  /filter:
    get:
      parameters: [{ name: filter, in: query, style: deepObject, explode: true, schema: { type: object, example: { id: ${INT64_MAX} } } }]
      responses: { "200": { description: OK } }
`
    )
    await swaggerUi.tryItOut()
    await swaggerUi.execute()

    await expect
      .poll(() => requests.map(({ url }) => url))
      .toEqual([`${API}/filter?filter[id]=${INT64_MAX}`])
  })
})
