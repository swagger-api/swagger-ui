/**
 * @prettier
 */
// Fields the specifications define as strings (`title`, `version`, tag names...)
// may be written as big unquoted numbers. As a LosslessNumber they would reach
// components that render plain text, and React throws on objects. They become
// their source text here; free-form data (examples, defaults, extensions) is
// left alone.
import { isLosslessNumber } from "./lossless-number"

type Node = Record<string, unknown>
type Scope = "object" | "names" | "variable" | "text"

const TEXT_FIELDS = new Set(
  (
    "title version summary description name operationId operationRef url host basePath email " +
    "identifier termsOfService format pattern in type scheme bearerFormat namespace prefix " +
    "propertyName contentType contentMediaType contentEncoding externalValue parent kind " +
    "authorizationUrl tokenUrl refreshUrl openIdConnectUrl deviceAuthorizationUrl " +
    "jsonSchemaDialect $ref $id $schema $anchor $dynamicRef $dynamicAnchor $comment $self"
  ).split(" ")
)

const TEXT_LISTS = new Set([
  "tags",
  "required",
  "consumes",
  "produces",
  "schemes",
])

// the keys of these objects are chosen by the author, so they aren't keywords
const NAME_MAPS = new Set(
  (
    "properties patternProperties dependentSchemas definitions $defs schemas paths webhooks " +
    "pathItems responses parameters requestBodies headers securitySchemes securityDefinitions " +
    "links callbacks content encoding mediaTypes additionalOperations"
  ).split(" ")
)

const isDataField = (key: string) =>
  ["example", "default", "enum", "const", "value", "dataValue"].includes(key) ||
  key.startsWith("x-")

const isContainer = (value: unknown): value is Node =>
  value !== null && typeof value === "object" && !isLosslessNumber(value)

const listToText = (list: unknown[]) =>
  list.forEach((item, i) => {
    if (isLosslessNumber(item)) list[i] = item.raw
  })

/** Changes `root` in place, so pass only a freshly parsed or copied document. */
export const textFieldsToStrings = <T>(root: T): T => {
  const seen = new WeakSet<object>()
  const stack: [unknown, Scope][] = [[root, "object"]]

  while (stack.length > 0) {
    const [node, scope] = stack.pop() as [unknown, Scope]
    if (!isContainer(node) || seen.has(node)) continue
    seen.add(node)

    Object.keys(node).forEach((key) => {
      const value = node[key]

      if (Array.isArray(node)) {
        stack.push([value, "object"])
      } else if (scope === "text") {
        if (isLosslessNumber(value)) node[key] = value.raw
      } else if (scope === "names") {
        stack.push([value, "object"])
      } else if (scope === "variable" && key === "default") {
        if (isLosslessNumber(value)) node[key] = value.raw
      } else if (scope === "variable" && key === "enum") {
        if (Array.isArray(value)) listToText(value)
      } else if (isLosslessNumber(value)) {
        if (TEXT_FIELDS.has(key)) node[key] = value.raw
      } else if (TEXT_LISTS.has(key) && Array.isArray(value)) {
        listToText(value)
        stack.push([value, "object"])
      } else if (key === "variables" && isContainer(value)) {
        Object.values(value).forEach((v) => stack.push([v, "variable"]))
      } else if (key === "scopes" || key === "mapping") {
        stack.push([value, "text"])
      } else if (key === "examples") {
        // JSON Schema: a list of data; OpenAPI 2.0: data by media type;
        // OpenAPI 3.x: Example Objects by name
        if (isContainer(value) && !Array.isArray(value)) {
          Object.keys(value)
            .filter((name) => !name.includes("/"))
            .forEach((name) => stack.push([value[name], "object"]))
        }
      } else if (!isDataField(key)) {
        const isNames = NAME_MAPS.has(key) && !Array.isArray(value)
        stack.push([value, isNames ? "names" : "object"])
      }
    })
  }

  return root
}
