/**
 * @prettier
 */
import YAML from "js-yaml"

import {
  LOSSLESS_JSON_SCHEMA,
  LosslessNumber,
} from "core/utils/lossless-number"
import { textFieldsToStrings } from "core/utils/spec-text-fields"

const BIG = "12345678901234567891"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- parsed YAML
const convert = (yaml: string): any =>
  textFieldsToStrings(YAML.load(yaml, { schema: LOSSLESS_JSON_SCHEMA }))

const number = new LosslessNumber(BIG)

describe("textFieldsToStrings", () => {
  it("converts text fields of the document", () => {
    const spec = convert(`
info: { title: ${BIG}, version: ${BIG}, contact: { name: ${BIG} } }
tags: [{ name: ${BIG}, description: ${BIG} }]
paths:
  /a:
    get:
      tags: [${BIG}, pets]
      summary: ${BIG}
      operationId: ${BIG}
      parameters: [{ name: ${BIG}, in: query }]
      responses:
        default: { description: ${BIG} }
`)
    const operation = spec.paths["/a"].get

    expect(spec.info).toEqual({
      title: BIG,
      version: BIG,
      contact: { name: BIG },
    })
    expect(spec.tags).toEqual([{ name: BIG, description: BIG }])
    expect(operation.tags).toEqual([BIG, "pets"])
    expect(operation.summary).toBe(BIG)
    expect(operation.operationId).toBe(BIG)
    expect(operation.parameters[0].name).toBe(BIG)
    expect(operation.responses.default.description).toBe(BIG)
  })

  it("converts server variables and OAuth2 scopes", () => {
    const spec = convert(`
servers:
  - url: "/{tenant}"
    variables:
      tenant: { default: ${BIG}, enum: [${BIG}, 5], description: ${BIG} }
components:
  securitySchemes:
    auth: { type: oauth2, flows: { implicit: { scopes: { read: ${BIG} } } } }
`)

    expect(spec.servers[0].variables.tenant).toEqual({
      default: BIG,
      enum: [BIG, 5],
      description: BIG,
    })
    expect(
      spec.components.securitySchemes.auth.flows.implicit.scopes.read
    ).toBe(BIG)
  })

  it("keeps numbers in data and in numeric keywords", () => {
    const schema = convert(`
title: ${BIG}
maximum: ${BIG}
maxLength: ${BIG}
default: { title: ${BIG} }
example: { name: ${BIG}, tags: [${BIG}] }
examples: [{ description: ${BIG} }]
enum: [${BIG}]
const: ${BIG}
x-extension: { version: ${BIG} }
`)

    expect(schema).toEqual({
      title: BIG,
      maximum: number,
      maxLength: number,
      default: { title: number },
      example: { name: number, tags: [number] },
      examples: [{ description: number }],
      enum: [number],
      const: number,
      "x-extension": { version: number },
    })
  })

  it("tells names chosen by the author from keywords", () => {
    const schema = convert(`
properties:
  example: { title: ${BIG}, maximum: ${BIG} }
  default: { description: ${BIG} }
  title: { type: integer, example: ${BIG} }
`)

    expect(schema.properties).toEqual({
      example: { title: BIG, maximum: number },
      default: { description: BIG },
      title: { type: "integer", example: number },
    })
  })

  it("converts the text of Example Objects, but not their data", () => {
    const spec = convert(`
oas3: { examples: { a: { summary: ${BIG}, value: { name: ${BIG} } } } }
oas2: { examples: { application/json: { description: ${BIG} } } }
`)

    expect(spec.oas3.examples.a).toEqual({
      summary: BIG,
      value: { name: number },
    })
    expect(spec.oas2.examples["application/json"]).toEqual({
      description: number,
    })
  })

  it("handles circular references and documents that aren't objects", () => {
    const schema: Record<string, unknown> = { title: number }
    schema.properties = { self: schema }

    expect(textFieldsToStrings(schema).title).toBe(BIG)
    expect(textFieldsToStrings(null)).toBeNull()
    expect(textFieldsToStrings("text")).toBe("text")
  })
})
