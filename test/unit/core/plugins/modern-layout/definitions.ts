/**
 * @prettier
 */
import { findPrimaryDefinition } from "core/plugins/modern-layout/definitions"
import type { Definitions } from "core/plugins/modern-layout/types"

const createDefinitions = (primaryName?: string): Definitions =>
  Object.assign(
    [
      { name: "One", url: "/1.yaml" },
      { name: "Two", url: "/2.yaml" },
      { name: "Three", url: "/3.yaml" },
    ],
    { primaryName }
  )

describe("modern-layout definitions", () => {
  it.each([
    [undefined, undefined, "One"],
    ["Two", undefined, "Two"],
    ["Two", "Three", "Three"],
    ["unknown", undefined, "One"],
  ])(
    "with the configured name %p and the name %p in the address",
    (configured, inAddress, expected) => {
      const search = inAddress ? { "urls.primaryName": inAddress } : {}
      expect(
        findPrimaryDefinition(createDefinitions(configured), search)?.name
      ).toBe(expected)
    }
  )

  it("finds nothing without definitions", () => {
    expect(findPrimaryDefinition([], {})).toBeUndefined()
  })
})
