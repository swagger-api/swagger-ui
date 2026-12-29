/**
 * @prettier
 */
import { createDeepLinkPath, escapeDeepLinkPath } from "core/utils"
import type { List } from "immutable"

import type {
  ImmutableMap,
  NavigationEntry,
  NavigationGroup,
  OperationKey,
  System,
} from "./types"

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

const createEntry = (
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
    path,
    label: summary || path,
    isDeprecated: operation.getIn(["operation", "deprecated"]) === true,
    searchText: [tag, `${method} ${path}`, summary, operationId]
      .join("\n")
      .toLowerCase(),
  }
}

export const createNavigationGroups = ({
  specSelectors,
  fn,
}: Pick<System, "specSelectors" | "fn">): NavigationGroup[] => {
  const validMethods = specSelectors.validOperationMethods()

  return specSelectors
    .taggedOperations()
    .entrySeq()
    .map(([tag, tagDetails]) => ({
      tag,
      entries: (tagDetails.get("operations") as List<ImmutableMap>)
        .filter((operation) =>
          validMethods.includes(operation.get("method") as string)
        )
        .map((operation) => createEntry(tag, operation, fn))
        .toArray(),
    }))
    .toArray()
}

export const filterNavigationGroups = (
  groups: NavigationGroup[],
  phrase: string
): NavigationGroup[] => {
  const normalizedPhrase = phrase.trim().toLowerCase()

  return groups
    .map(({ tag, entries }) => ({
      tag,
      entries: entries.filter(({ searchText }) =>
        searchText.includes(normalizedPhrase)
      ),
    }))
    .filter(({ entries }) => entries.length > 0)
}

const getWebhookKeys = ({
  specSelectors,
  fn,
}: Pick<System, "specSelectors" | "fn">): OperationKey[] =>
  Object.values(specSelectors.selectWebhooksOperations?.() ?? {})
    .flat()
    .map(({ operation, path, method }) =>
      getOperationId(operation.merge({ path, method }), fn)
    )
    .map((operationId) => ["operations", "webhooks", operationId])

/** The keys of all expanded operations, webhooks included. */
export const getOpenKeys = (
  groups: NavigationGroup[],
  system: Pick<
    System,
    "specSelectors" | "layoutSelectors" | "getConfigs" | "fn"
  >
): OperationKey[] => {
  const isOpenByDefault = system.getConfigs().docExpansion === "full"
  const operationKeys = groups.flatMap(({ entries }) =>
    entries.map(({ key }) => key)
  )

  return [...operationKeys, ...getWebhookKeys(system)].filter((key) =>
    system.layoutSelectors.isShown(key, isOpenByDefault)
  )
}

/** Without deep linking the hash leads nowhere, so there is no link to offer. */
export const getEntryHref = (
  [, tag, operationId]: OperationKey,
  { deepLinking }: { deepLinking?: boolean }
): string | undefined =>
  deepLinking
    ? `#/${createDeepLinkPath(tag)}/${createDeepLinkPath(operationId)}`
    : undefined

const findOperationElement = (root: Element, key: OperationKey) =>
  root.querySelector(`#${key.map(escapeDeepLinkPath).join("-")}`)

const MAX_FRAMES_UNTIL_RENDERED = 60

/** Keyboard and screen reader users continue inside the operation instead of the navigation. */
const focusOperation = (
  root: Element,
  key: OperationKey,
  framesLeft = MAX_FRAMES_UNTIL_RENDERED
): void => {
  const element = findOperationElement(root, key)
  if (element) {
    element
      .querySelector<HTMLElement>(".opblock-summary-control")
      ?.focus({ preventScroll: true })
  } else if (framesLeft > 0) {
    requestAnimationFrame(() => focusOperation(root, key, framesLeft - 1))
  }
}

/** Large definitions only render the visible operations, so the target may not exist yet. */
const scrollToOperation = (
  root: Element,
  key: OperationKey,
  layoutActions: System["layoutActions"]
): void => {
  const element = findOperationElement(root, key)
  if (element) element.scrollIntoView({ block: "start" })
  else layoutActions.scrollToVirtualizedOperation?.(key)
  focusOperation(root, key)
}

export const openOperation = (
  root: Element,
  key: OperationKey,
  layoutActions: System["layoutActions"]
): void => {
  const [, tag] = key
  layoutActions.show(["operations-tag", tag], true)
  layoutActions.show(key, true)
  requestAnimationFrame(() => scrollToOperation(root, key, layoutActions))
}

/** Operations above the reader get shorter, which would otherwise move the current one out of sight. */
export const keepCurrentOperationInView = (
  root: Element,
  changeLayout: () => void
): void => {
  const currentOperation = [...root.querySelectorAll(".opblock")].find(
    (element) => element.getBoundingClientRect().bottom > 0
  )
  changeLayout()
  requestAnimationFrame(() =>
    currentOperation?.scrollIntoView({ block: "nearest" })
  )
}
