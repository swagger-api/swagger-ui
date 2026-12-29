/**
 * @prettier
 */
import { fromJS, Map } from "immutable"

import {
  createNavigationGroups,
  filterNavigationGroups,
  getEntryHref,
  getOpenKeys,
} from "core/plugins/modern-layout/navigation"
import type { System } from "core/plugins/modern-layout/types"

const taggedOperations = fromJS({
  "pet shop": {
    operations: [
      {
        path: "/pets",
        method: "get",
        operation: { summary: "Find pets", operationId: "findPets" },
      },
      {
        path: "/pets",
        method: "post",
        operation: {
          operationId: "clean_id",
          __originalOperationId: "add pet",
        },
      },
      { path: "/pets", method: "x-internal", operation: {} },
    ],
  },
  store: {
    operations: [
      { path: "/orders", method: "delete", operation: { deprecated: true } },
    ],
  },
}) as unknown as Map<string, Map<string, unknown>>

const createSystem = ({
  shown = {} as Record<string, boolean>,
  docExpansion = "list",
  defaultModelsExpandDepth = 1,
  webhooks = {},
  schemas = {},
  isOAS31 = true,
} = {}) =>
  ({
    fn: {
      opId: (_: unknown, path: string, method: string) => `${method}${path}`,
    },
    getConfigs: () => ({ docExpansion, defaultModelsExpandDepth }),
    specSelectors: {
      definitions: () => fromJS(schemas),
      isOAS3: () => isOAS31,
      isOAS31: () => isOAS31,
      selectWebhooksOperations: () => webhooks,
      taggedOperations: () => taggedOperations,
      validOperationMethods: () => ["get", "post", "delete"],
    },
    layoutSelectors: {
      isShown: (key: string[], defaultValue: boolean) =>
        shown[key.join("/")] ?? defaultValue,
    },
  }) as unknown as System

describe("modern-layout navigation", () => {
  const groups = createNavigationGroups(createSystem())

  it("uses the same keys as the operations list", () => {
    expect(groups.map(({ entries }) => entries.map(({ key }) => key))).toEqual([
      [
        ["operations", "pet shop", "findPets"],
        ["operations", "pet shop", "add pet"],
      ],
      [["operations", "store", "delete/orders"]],
    ])
  })

  it("labels an operation without summary with its path", () => {
    const labels = groups.flatMap(({ entries }) =>
      entries.map(({ label }) => label)
    )
    expect(labels).toEqual(["Find pets", "/pets", "/orders"])
  })

  it("marks deprecated operations", () => {
    expect(groups[0].entries[0].isDeprecated).toBe(false)
    expect(groups[1].entries[0].isDeprecated).toBe(true)
  })

  it.each([
    ["FIND", ["findPets"]],
    ["post /pets", ["add pet"]],
    [" store ", ["delete/orders"]],
    ["", ["findPets", "add pet", "delete/orders"]],
    ["unknown", []],
  ])("filters by %p", (phrase, expected) => {
    const matches = filterNavigationGroups(groups, phrase).flatMap(
      ({ entries }) => entries.map(({ key }) => key[2])
    )
    expect(matches).toEqual(expected)
  })

  it("links to the deep link, and only when deep linking is on", () => {
    const { key } = groups[0].entries[1]
    expect(getEntryHref(key, { deepLinking: true })).toBe(
      "#/pet%20shop/add%20pet"
    )
    expect(getEntryHref(key, { deepLinking: false })).toBeUndefined()
  })

  it("finds the expanded operations", () => {
    const system = createSystem({
      shown: { "operations/pet shop/findPets": true },
    })
    expect(getOpenKeys(groups, system)).toEqual([
      ["operations", "pet shop", "findPets"],
    ])
  })

  const webhooks = {
    created: [
      {
        operation: Map({ operation: Map({ operationId: "created" }) }),
        path: "created",
        method: "post",
      },
    ],
  }
  const schemas = { Pet: { title: "A pet" }, Old: { deprecated: true } }

  it("respects docExpansion and includes webhooks, but not schemas", () => {
    const system = createSystem({
      docExpansion: "full",
      shown: { "operations/store/delete/orders": false },
      webhooks,
      schemas,
    })
    const openKeys = getOpenKeys(createNavigationGroups(system), system)
    expect(openKeys.map((key) => key[2])).toEqual([
      "findPets",
      "add pet",
      "created",
    ])
  })

  it("appends webhooks and schemas in the order of the page", () => {
    const system = createSystem({ webhooks, schemas })
    const [webhookGroup, schemaGroup] = createNavigationGroups(system).slice(2)

    expect(webhookGroup.title).toBe("Webhooks")
    expect(webhookGroup.entries[0].key).toEqual([
      "operations",
      "webhooks",
      "created",
    ])
    expect(schemaGroup.title).toBe("Schemas")
    expect(
      schemaGroup.entries.map(({ key, label, isDeprecated }) => [
        key.join("/"),
        label,
        isDeprecated,
      ])
    ).toEqual([
      ["components/schemas/Pet", "A pet", false],
      ["components/schemas/Old", "Old", true],
    ])
  })

  it("leaves out webhooks before OpenAPI 3.1 and uses the names of 2.0", () => {
    const system = createSystem({ webhooks, schemas, isOAS31: false })
    const lastGroup = createNavigationGroups(system).at(-1)

    expect(lastGroup?.title).toBe("Models")
    expect(lastGroup?.entries[0].key).toEqual(["definitions", "Pet"])
    expect(getEntryHref(["definitions", "Pet"], { deepLinking: true })).toBe(
      undefined
    )
  })

  it("leaves out schemas that the page hides", () => {
    const system = createSystem({ schemas, defaultModelsExpandDepth: -1 })
    expect(createNavigationGroups(system)).toHaveLength(2)
  })
})
