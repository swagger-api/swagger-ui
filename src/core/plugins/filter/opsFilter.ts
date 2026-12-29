/**
 * @prettier
 */
import { List, Map, OrderedMap } from "immutable"

type TagObj = Map<string, unknown>
type TaggedOps = OrderedMap<unknown, TagObj>
type Operation = Map<unknown, unknown>

const searchableFields = [
  ["path"],
  ["operation", "summary"],
  ["operation", "operationId"],
]

const hasMatchingField = (op: Operation, normalizedPhrase: string): boolean =>
  searchableFields.some((keyPath) =>
    String(op.getIn(keyPath, "")).toLowerCase().includes(normalizedPhrase)
  )

/**
 * Matches "get" and "get /pets". Only complete methods count, so that "pat" finds
 * "/patients" without listing every PATCH operation.
 */
const hasMatchingMethod = (
  op: Operation,
  normalizedPhrase: string
): boolean => {
  const method = String(op.get("method")).toLowerCase()
  const path = String(op.get("path")).toLowerCase()

  return (
    normalizedPhrase === method ||
    (normalizedPhrase.startsWith(`${method} `) &&
      `${method} ${path}`.startsWith(normalizedPhrase))
  )
}

export default function (taggedOps: TaggedOps, phrase?: string): TaggedOps {
  if (!phrase) {
    return taggedOps
  }

  const normalizedPhrase = phrase.toLowerCase()

  return taggedOps
    .map((tagObj, tag) => {
      if (String(tag).toLowerCase().includes(normalizedPhrase)) {
        return tagObj
      }

      const operations = Map.isMap(tagObj)
        ? tagObj.get("operations")
        : undefined

      if (!List.isList(operations)) {
        return null
      }

      const matchingOperations = operations.filter(
        (op) =>
          Map.isMap(op) &&
          (hasMatchingField(op, normalizedPhrase) ||
            hasMatchingMethod(op, normalizedPhrase))
      )

      return matchingOperations.size > 0
        ? tagObj.set("operations", matchingOperations)
        : null
    })
    .filter((tagObj): tagObj is TagObj => tagObj !== null)
}
