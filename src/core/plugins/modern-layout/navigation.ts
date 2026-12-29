/**
 * @prettier
 */
import { Map } from "immutable"
import type { List } from "immutable"
import { createDeepLinkPath } from "core/utils"

import type {
  EntryKey,
  ImmutableMap,
  NavigationEntry,
  NavigationGroup,
  System,
} from "./types"

type Specification = Pick<System, "specSelectors" | "fn" | "getConfigs">

const WEBHOOKS_TAG = "webhooks"

/** Mirrors how the operations list derives the id, so that both use the same layout state. */
const getOperationId = (operation: ImmutableMap, fn: System["fn"]): string => {
  const details = operation.get("operation") as ImmutableMap
  const path = operation.get("path") as string
  const method = operation.get("method") as string

  return (details.get("__originalOperationId") ||
    details.get("operationId") ||
    fn.opId?.(details, path, method) ||
    operation.get("id")) as string
}

const createOperationEntry = (
  tag: string,
  operation: ImmutableMap,
  fn: System["fn"]
): NavigationEntry => {
  const path = operation.get("path") as string
  const method = operation.get("method") as string
  const summary = operation.getIn(["operation", "summary"]) as string
  const operationId = getOperationId(operation, fn)

  return {
    key: ["operations", tag, operationId],
    method,
    label: summary || path,
    title: `${method.toUpperCase()} ${path}`,
    isDeprecated: operation.getIn(["operation", "deprecated"]) === true,
    searchText: [tag, `${method} ${path}`, summary, operationId]
      .join("\n")
      .toLowerCase(),
  }
}

const createTagGroups = ({
  specSelectors,
  fn,
}: Specification): NavigationGroup[] => {
  const validMethods = specSelectors.validOperationMethods()

  return specSelectors
    .taggedOperations()
    .entrySeq()
    .map(([tag, tagDetails]) => ({
      id: `tag-${tag}`,
      title: tag,
      entries: (tagDetails.get("operations") as List<ImmutableMap>)
        .filter((operation) =>
          validMethods.includes(operation.get("method") as string)
        )
        .map((operation) => createOperationEntry(tag, operation, fn))
        .toArray(),
    }))
    .toArray()
}

/** The page shows webhooks from OpenAPI 3.1 on, and ignores them in older definitions. */
const createWebhooksGroup = ({
  specSelectors,
  fn,
}: Specification): NavigationGroup => {
  const hasWebhooks = specSelectors.isOAS31?.() || specSelectors.isOAS32?.()
  const webhooks = hasWebhooks
    ? Object.values(specSelectors.selectWebhooksOperations?.() ?? {}).flat()
    : []

  return {
    id: "webhooks",
    title: "Webhooks",
    entries: webhooks.map(({ operation, path, method }) =>
      createOperationEntry(WEBHOOKS_TAG, operation.merge({ path, method }), fn)
    ),
  }
}

const createSchemaEntry = (
  sectionKey: EntryKey,
  name: string,
  schema: unknown
): NavigationEntry => {
  const title = Map.isMap(schema) && (schema.get("title") as string)

  return {
    key: [...sectionKey, name],
    label: title || name,
    title: title ? name : undefined,
    isDeprecated: Map.isMap(schema) && schema.get("deprecated") === true,
    searchText: ["schema", name, title].join("\n").toLowerCase(),
  }
}

/** A negative `defaultModelsExpandDepth` removes the schemas from the page. */
const createSchemasGroup = ({
  specSelectors,
  getConfigs,
}: Specification): NavigationGroup => {
  const isOAS3 = specSelectors.isOAS3?.()
  const sectionKey = isOAS3 ? ["components", "schemas"] : ["definitions"]
  const isHidden = getConfigs().defaultModelsExpandDepth < 0
  const schemas = isHidden ? [] : specSelectors.definitions().entrySeq()

  return {
    id: "schemas",
    title: isOAS3 ? "Schemas" : "Models",
    entries: [...schemas].map(([name, schema]) =>
      createSchemaEntry(sectionKey, name, schema)
    ),
  }
}

const hasEntries = ({ entries }: NavigationGroup): boolean => entries.length > 0

/** All that the page shows, in the same order. */
export const createNavigationGroups = (
  specification: Specification
): NavigationGroup[] =>
  [
    ...createTagGroups(specification),
    createWebhooksGroup(specification),
    createSchemasGroup(specification),
  ].filter(hasEntries)

export const filterNavigationGroups = (
  groups: NavigationGroup[],
  phrase: string
): NavigationGroup[] => {
  const normalizedPhrase = phrase.trim().toLowerCase()

  return groups
    .map((group) => ({
      ...group,
      entries: group.entries.filter(({ searchText }) =>
        searchText.includes(normalizedPhrase)
      ),
    }))
    .filter(hasEntries)
}

export const isOperationKey = ([type]: EntryKey): boolean =>
  type === "operations"

/** The keys of all expanded entries. */
export const getOpenKeys = (
  groups: NavigationGroup[],
  {
    layoutSelectors,
    getConfigs,
  }: Pick<System, "layoutSelectors" | "getConfigs">
): EntryKey[] => {
  const areOperationsOpen = getConfigs().docExpansion === "full"

  return groups
    .flatMap(({ entries }) => entries.map(({ key }) => key))
    .filter((key) =>
      layoutSelectors.isShown(key, isOperationKey(key) && areOperationsOpen)
    )
}

/** Only operations have a deep link, and only when the option is on. */
export const getEntryHref = (
  key: EntryKey,
  { deepLinking }: { deepLinking?: boolean }
): string | undefined => {
  if (!deepLinking || !isOperationKey(key)) return undefined
  const [, tag, operationId] = key
  return `#/${createDeepLinkPath(tag)}/${createDeepLinkPath(operationId)}`
}
