/**
 * @prettier
 */
import YAML, { JSON_SCHEMA } from "js-yaml"
import { fromJS, is } from "immutable"
import SwaggerClientPlugin from "core/plugins/swagger-client"
import {
  isBooleanJSONSchema,
  stringifyConstraints,
} from "core/plugins/json-schema-2020-12/fn"
import { stringifyConstraints as stringifyUnifiedConstraints } from "core/plugins/json-schema-unified/fn"
import { makeGetType } from "core/plugins/json-schema-document/fn"
import { sampleFromSchemaGeneric as sampleFromSchema5 } from "core/plugins/json-schema-5-samples/fn"
import { sampleFromSchemaGeneric as sampleFromSchema202012 } from "core/plugins/json-schema-2020-12-samples/fn/main"
import {
  fromJSOrdered,
  stringify,
  validateMaximum,
  validateMinimum,
} from "core/utils"
import {
  LOSSLESS_DUMP_SCHEMA,
  LOSSLESS_JSON_SCHEMA,
  LosslessNumber,
  alignToMultipleOf,
  compareNumeric,
  decodeLosslessNumbers,
  encodeLosslessNumbers,
  isLossy,
  losslessNumbersToText,
  parseJSON,
  stepNumeric,
  stringifyJSON,
} from "core/utils/lossless-number"

// swagger-client/es is native ESM, which Jest does not transform
jest.mock("swagger-client/es/resolver/strategies/generic", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/generic")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-2", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/openapi-2")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-0", () =>
  jest.requireActual("swagger-client/lib/resolver/strategies/openapi-3-0")
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-2-apidom", () =>
  jest.requireActual(
    "swagger-client/lib/resolver/strategies/openapi-3-2-apidom"
  )
)
jest.mock("swagger-client/es/resolver/strategies/openapi-3-1-apidom", () =>
  jest.requireActual(
    "swagger-client/lib/resolver/strategies/openapi-3-1-apidom"
  )
)
jest.mock(
  "swagger-client/es/resolver/strategies/json-schema-2020-12-apidom",
  () =>
    jest.requireActual(
      "swagger-client/lib/resolver/strategies/json-schema-2020-12-apidom"
    )
)
jest.mock("swagger-client/es/resolver", () =>
  jest.requireActual("swagger-client/lib/resolver")
)
jest.mock("swagger-client/es/execute", () =>
  jest.requireActual("swagger-client/lib/execute")
)
jest.mock("swagger-client/es/http", () =>
  jest.requireActual("swagger-client/lib/http")
)
jest.mock("swagger-client/es/subtree-resolver", () =>
  jest.requireActual("swagger-client/lib/subtree-resolver")
)
jest.mock("swagger-client/es/helpers", () =>
  jest.requireActual("swagger-client/lib/helpers")
)

type Tree = Record<string, Record<string, unknown>>

const L = (raw: string) => new LosslessNumber(raw)
const raw = (v: unknown) => (v instanceof LosslessNumber ? `L:${v.raw}` : v)

describe("lossless-number", () => {
  describe("isLossy", () => {
    it.each([
      ["9999999999999.999999", true],
      ["12345678901234567890", true],
      ["9007199254740993", true],
      ["-9223372036854775809", true],
      ["0.1000000000000000055511151231257827", true],
      ["9007199254740992", false],
      ["42", false],
      ["0.1", false],
      ["1.10", false],
      ["-0.0", false],
      ["1e23", false],
      ["1e-7", false],
      ["0.000001", false],
      ["123456789012345", false],
      // notation as written: no exponent in the text, but String() would add one
      ["100000000000000000000000", true], // String() gives 1e+23
      ["0.000000000000000000001", true], // String() gives 1e-21
      ["0.0000000000000000001", true], // String() gives 1e-19
      ["0.0000001", true], // String() gives 1e-7
      ["1e-400", true], // exponent in the text, value changes (0)
      ["0x1F", false],
      ["1.0e+400", false], // not finite
      [".inf", false],
    ])("%s -> %s", (text, expected) => {
      expect(isLossy(text)).toBe(expected)
    })
  })

  describe("LOSSLESS_JSON_SCHEMA", () => {
    const src = [
      "a: 9999999999999.999999",
      "b: 12345678901234567890",
      "c: 42",
      "d: 0.1",
      "e: yes",
      "f: 0x1F",
      "g: '9999999999999.999999'",
      "h: [1, 9223372036854775807]",
      "i: 1.0e+400",
      "j: null",
    ].join("\n")

    it("keeps lossy literals and nothing else", () => {
      const doc = YAML.load(src, { schema: LOSSLESS_JSON_SCHEMA })
      const plain = YAML.load(src, { schema: JSON_SCHEMA })

      expect(raw(doc.a)).toBe("L:9999999999999.999999")
      expect(raw(doc.b)).toBe("L:12345678901234567890")
      expect(doc.h.map(raw)).toEqual([1, "L:9223372036854775807"])
      for (const key of ["c", "d", "e", "f", "g", "i", "j"]) {
        expect(doc[key]).toEqual(plain[key])
      }
    })

    it("dumps LosslessNumber as a plain YAML number", () => {
      const doc = YAML.load(src, { schema: LOSSLESS_JSON_SCHEMA })

      const out = YAML.dump(doc, { schema: LOSSLESS_DUMP_SCHEMA })

      expect(out).toContain("a: 9999999999999.999999\n")
      expect(out).toContain("  - 9223372036854775807\n")
    })
  })

  it("parseJSON / stringifyJSON round-trip exactly", () => {
    const text =
      '{"a":9999999999999.999999,"b":[12345678901234567890,1.5],"c":"9.9"}'

    const value = parseJSON(text) as Record<string, unknown>

    expect(raw(value.a)).toBe("L:9999999999999.999999")
    expect(stringifyJSON(value)).toBe(text)
    expect(stringify(value.a)).toBe("9999999999999.999999")
  })

  it("operators use the source text or an approximate number", () => {
    const n = L("9999999999999.999999")
    // what untyped (JavaScript) callers do: TypeScript has no type for it
    const asNumber = n as unknown as number

    expect(`${n}`).toBe("9999999999999.999999")
    expect("max: " + n).toBe("max: 9999999999999.999999")
    expect(Number(n)).toBe(10000000000000)
    expect(asNumber > 9999999999999).toBe(true)
  })

  it("losslessNumbersToText replaces wrappers with their text (for the xml package)", () => {
    const value = { a: [{ b: L("9999999999999.999999") }], c: 1 }

    expect(losslessNumbersToText(value)).toEqual({
      a: [{ b: "9999999999999.999999" }],
      c: 1,
    })
  })

  it("compareNumeric is exact", () => {
    expect(compareNumeric("10000000000000", L("9999999999999.999999"))).toBe(1)
    expect(
      compareNumeric(L("9999999999999.999999"), "9999999999999.9999990")
    ).toBe(0)
    expect(
      compareNumeric("-9223372036854775809", L("-9223372036854775808"))
    ).toBe(-1)
    expect(compareNumeric(0.5, "1e-1")).toBe(1)
    expect(compareNumeric("abc", 1)).toBeNaN()
  })

  it("stepNumeric and alignToMultipleOf are exact", () => {
    expect(stepNumeric(L("9999999999999.999999"), 1)).toBe(10000000000000)
    expect(raw(stepNumeric(L("9223372036854775807"), 1))).toBe(
      "L:9223372036854775808"
    )
    expect(stepNumeric(1.5, -1)).toBe(1.4)
    expect(raw(alignToMultipleOf(L("12345678901234567891"), 10))).toBe(
      "L:12345678901234567900"
    )
    expect(alignToMultipleOf(L("9999999999999.9999991"), 0.000001)).toBe(
      10000000000000
    )
  })

  it("validateMaximum / validateMinimum compare exactly", () => {
    const max = L("9223372036854775807")
    const min = L("9999999999999.999999")

    expect(validateMaximum("9223372036854775807", max)).toBeUndefined()
    expect(validateMaximum("9223372036854775808", max)).toBeTruthy()
    expect(validateMinimum("9999999999999.999998", min)).toBeTruthy()
    expect(validateMaximum("5", 10)).toBeUndefined()
    expect(validateMaximum("11", 10)).toBeTruthy()
  })

  it("survives Immutable conversion with value semantics", () => {
    const spec = { schema: { maximum: L("9999999999999.999999") } }
    const sameValue = { schema: { maximum: L("9999999999999.9999990") } }
    const rounded = { schema: { maximum: 1e13 } }

    const ordered = fromJSOrdered(spec)

    expect(ordered.getIn(["schema", "maximum"])).toBeInstanceOf(LosslessNumber)
    expect(ordered.toJS().schema.maximum.raw).toBe("9999999999999.999999")
    expect(fromJS(spec).getIn(["schema", "maximum"])).toBeInstanceOf(
      LosslessNumber
    )
    expect(is(fromJS(spec), fromJS(sameValue))).toBe(true)
    expect(is(fromJS(spec), fromJS(rounded))).toBe(false)
  })

  it("encode reuses unchanged subtrees and leaves plain specs untouched", () => {
    const plain = { a: 1, b: { c: [1, 2] } }
    const shared = { maximum: L("12345678901234567890") }

    const first = encodeLosslessNumbers({ x: shared, y: plain }) as Tree
    const second = encodeLosslessNumbers({ x: shared, z: 1 })

    expect(encodeLosslessNumbers(plain)).toBe(plain)
    expect(first.x.maximum).toBe("\u0000LosslessNumber:12345678901234567890")
    expect(second.x).toBe(first.x) // cached per node
    expect(first.y).toBe(plain)
    expect(shared.maximum).toBeInstanceOf(LosslessNumber) // input not mutated
  })

  it("encode tolerates cycles; decode copies and never changes its input", () => {
    const cyclic: Record<string, unknown> = { n: L("12345678901234567890") }
    cyclic.self = cyclic

    const encoded = encodeLosslessNumbers(cyclic) as Record<string, unknown>

    expect(typeof encoded.n).toBe("string")

    const shared = { m: encoded.n }
    const input: Record<string, unknown> = {
      n: encoded.n,
      a: shared,
      b: shared,
      list: [encoded.n, 1],
    }
    input.self = input

    const decoded = decodeLosslessNumbers(input) as Tree

    expect(decoded).not.toBe(input)
    expect(input.n).toBe(encoded.n) // input unchanged
    expect(shared.m).toBe(encoded.n)
    expect(raw(decoded.n)).toBe("L:12345678901234567890")
    expect(raw(decoded.a.m)).toBe("L:12345678901234567890")
    expect((decoded.list as unknown as unknown[]).map(raw)).toEqual([
      "L:12345678901234567890",
      1,
    ])
    expect(decoded.a).toBe(decoded.b) // shared stays shared
    expect(decoded.self).toBe(decoded) // cycle kept
  })

  it("decode returns a value without markers as it is", () => {
    const plain = { a: { b: [1, "x"] } }

    expect(decodeLosslessNumbers(plain)).toBe(plain)
  })

  it("decoding a result does not corrupt the encode cache", () => {
    const spec = { schema: { maximum: L("9999999999999.999999") } }

    // swagger-client can return the very objects it was given
    decodeLosslessNumbers(encodeLosslessNumbers(spec))
    const again = encodeLosslessNumbers(spec) as Tree

    expect(again.schema.maximum).toBe(
      "\u0000LosslessNumber:9999999999999.999999"
    )
  })
})

describe("lossless numbers through swagger-client resolution", () => {
  const { fn } = SwaggerClientPlugin({ configs: {}, getConfigs: () => ({}) })

  const makeSpec = (version: Record<string, string>) => {
    const text = `
paths:
  /x:
    get:
      responses:
        "200":
          description: ok
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Derived"
components:
  schemas:
    Base:
      type: object
      properties:
        amount: { type: number, maximum: 9999999999999.999999, enum: [9999999999999.999999] }
    Derived:
      allOf:
        - $ref: "#/components/schemas/Base"
        - properties:
            id: { type: integer, minimum: 18446744073709551616 }
`
    const spec = {
      ...version,
      info: { title: "t", version: "1" },
      ...(YAML.load(text, { schema: LOSSLESS_JSON_SCHEMA }) as object),
    }

    if ("swagger" in version) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test fixture surgery
      const s = spec as Record<string, any>
      s.definitions = s.components.schemas
      delete s.components
      s.definitions.Derived.allOf[0].$ref = "#/definitions/Base"
      s.paths["/x"].get.responses["200"] = {
        description: "ok",
        schema: { $ref: "#/definitions/Derived" },
      }
    }

    return spec
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- resolved spec
  const expectExactProps = (resolved: Record<string, any>) => {
    const schema =
      resolved.responses["200"].schema ??
      resolved.responses["200"].content["application/json"].schema
    const props = schema.properties ?? {
      ...schema.allOf[0].properties,
      ...schema.allOf[1].properties,
    }

    expect(raw(props.amount.maximum)).toBe("L:9999999999999.999999")
    expect(props.amount.enum.map(raw)).toEqual(["L:9999999999999.999999"])
    expect(raw(props.id.minimum)).toBe("L:18446744073709551616")
  }

  it.each([
    [{ swagger: "2.0" }],
    [{ openapi: "3.0.3" }],
    [{ openapi: "3.1.0" }],
    [{ openapi: "3.2.0" }],
  ])("%j keeps exact values through $ref and allOf", async (version) => {
    const spec = makeSpec(version)

    const { spec: resolved, errors } = await fn.resolveSubtree(spec, [
      "paths",
      "/x",
      "get",
    ])

    expect(errors).toEqual([])
    expectExactProps(resolved)
  })

  // Regression: decoding in place wrote LosslessNumber instances into the encode
  // cache (resolveSubtree returns unresolved parts of its input as they are), and
  // the next allOf merge flattened them to { raw }.
  it.each([
    [{ swagger: "2.0" }, "definitions"],
    [{ openapi: "3.0.3" }, "components"],
    [{ openapi: "3.1.0" }, "components"],
  ])(
    "%j keeps allOf exact when the same spec is resolved again",
    async (version, root) => {
      const spec = makeSpec(version)
      const basePath = root === "definitions" ? [root] : [root, "schemas"]

      const first = await fn.resolveSubtree(spec, [...basePath, "Base"])
      const { spec: resolved, errors } = await fn.resolveSubtree(spec, [
        "paths",
        "/x",
        "get",
      ])

      expect(raw(first.spec.properties.amount.maximum)).toBe(
        "L:9999999999999.999999"
      )
      expect(errors).toEqual([])
      expectExactProps(resolved)
    }
  )

  it("resolve returns a promise, also for bad input", async () => {
    let result: unknown

    expect(() => {
      result = fn.resolve(null)
    }).not.toThrow()
    expect(result).toBeInstanceOf(Promise)

    await (result as Promise<unknown>).catch(() => undefined)
  })

  // macros are user code, so they must not see the marker strings
  describe.each([
    [{ swagger: "2.0" }],
    [{ openapi: "3.0.3" }],
    [{ openapi: "3.1.0" }],
    [{ openapi: "3.2.0" }],
  ])("%j macros", (version) => {
    const MAX = "9223372036854775807"
    const limits = { type: "integer", maximum: L(MAX) }
    const spec = {
      ...version,
      info: { title: "t", version: "1" },
      paths: {
        "/x": {
          get: {
            parameters: [
              "swagger" in version
                ? { name: "q", in: "query", ...limits }
                : { name: "q", in: "query", schema: limits },
            ],
            responses: {},
          },
        },
      },
      definitions: { S: { type: "object", properties: { id: limits } } },
      components: {
        schemas: { S: { type: "object", properties: { id: limits } } },
      },
    }
    const schemaPath =
      "swagger" in version
        ? ["definitions", "S"]
        : ["components", "schemas", "S"]

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- macro input
    const modelPropertyMacro = (property: any) => property.maximum
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- macro input
    const parameterMacro = (_operation: any, parameter: any) =>
      `max ${(parameter.schema ?? parameter).maximum}`

    it.each([
      ["options", {}, { modelPropertyMacro, parameterMacro }],
      ["configs", { modelPropertyMacro, parameterMacro }, {}],
    ])("passed as %s get exact numbers", async (_name, configs, options) => {
      const { fn } = SwaggerClientPlugin({
        configs: {},
        getConfigs: () => configs,
      })

      const schema = await fn.resolveSubtree(spec, schemaPath, options)
      const operation = await fn.resolveSubtree(
        spec,
        ["paths", "/x", "get"],
        options
      )

      expect(raw(schema.spec.properties.id.default)).toBe(`L:${MAX}`)
      expect(operation.spec.parameters[0].default).toBe(`max ${MAX}`)
    })
  })
})

describe("lossless numbers in schemas", () => {
  const MAX = "9223372036854775807"

  it.each([
    ["json-schema-2020-12", stringifyConstraints],
    ["json-schema-unified", stringifyUnifiedConstraints],
  ])("%s shows length and count limits", (_name, stringifyFn) => {
    const values = (schema: Record<string, unknown>) =>
      stringifyFn(schema).map(({ value }: { value: string }) => value)

    expect(values({ maxLength: L(MAX) })).toEqual([`≤ ${MAX} characters`])
    expect(values({ minItems: 1, maxItems: L(MAX) })).toEqual([
      `[1, ${MAX}] items`,
    ])
    expect(values({ minProperties: L(MAX), maxProperties: L(MAX) })).toEqual([
      `${MAX} properties`,
    ])
    expect(values({ minLength: 2, maxLength: 2 })).toEqual(["2 characters"])
  })

  it.each([
    ["json-schema-5-samples", sampleFromSchema5],
    ["json-schema-2020-12-samples", sampleFromSchema202012],
  ])("%s generates strings for the string type", (_name, sampleFn) => {
    const example = L("12345678901234567891")

    expect(sampleFn({ type: "string", example })).toBe(example.raw)
    expect(sampleFn({ type: "string", default: example })).toBe(example.raw)
    expect(sampleFn({ type: "integer", example })).toBe(example)
  })

  it("json-schema-document infers the type of const", () => {
    const fn = { isBooleanJSONSchema } as unknown as ReturnType<
      Parameters<typeof makeGetType>[0]
    >
    const getType = makeGetType(() => fn)

    expect(getType({ const: L(MAX) })).toBe("integer")
    expect(getType({ const: L("9999999999999.999999") })).toBe("number")
    expect(getType({ const: 5 })).toBe("integer")
  })
})
