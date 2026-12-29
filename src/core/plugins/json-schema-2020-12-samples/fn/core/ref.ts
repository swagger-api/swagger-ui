/**
 * @prettier
 */
import { hasExample } from "./example"
import { isJSONSchemaObject } from "./predicates"

const sampleSources = [
  "type",
  "const",
  "enum",
  "properties",
  "additionalProperties",
  "items",
]

/**
 * swagger-client leaves the $ref that closes a cycle in place. Such a schema
 * tells nothing about its value, unless there is something to generate a
 * sample from next to the $ref.
 */
export const isUnresolvedRef = (schema: unknown): boolean => {
  if (!isJSONSchemaObject(schema) || hasExample(schema)) return false

  const { $ref, ...rest } = schema as Record<string, unknown>
  if (sampleSources.some((keyword) => rest[keyword] !== undefined)) return false
  if (typeof $ref === "string") return true

  return ["allOf", "oneOf", "anyOf"].some((keyword) => {
    const members = rest[keyword]
    return (
      Array.isArray(members) &&
      members.length > 0 &&
      members.every(isUnresolvedRef)
    )
  })
}
