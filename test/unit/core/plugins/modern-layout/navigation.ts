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
  webhooks = {},
} = {}) =>
  ({
    fn: {
      opId: (_: unknown, path: string, method: string) => `${method}${path}`,
    },
    getConfigs: () => ({ docExpansion }),
    specSelectors: {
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

  it("respects docExpansion and includes webhooks", () => {
    const webhooks = {
      created: [
        {
          operation: Map({ operation: Map({ operationId: "created" }) }),
          path: "created",
          method: "post",
        },
      ],
    }
    const system = createSystem({
      docExpansion: "full",
      shown: { "operations/store/delete/orders": false },
      webhooks,
    })
    expect(getOpenKeys(groups, system).map((key) => key[2])).toEqual([
      "findPets",
      "add pet",
      "created",
    ])
  })
})
