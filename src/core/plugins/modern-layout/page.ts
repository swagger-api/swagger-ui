/**
 * @prettier
 */
import { escapeDeepLinkPath } from "core/utils"

import { isOperationKey } from "./navigation"
import type { EntryKey, System } from "./types"

type LayoutActions = System["layoutActions"]
type FindElement = () => HTMLElement | null

const MAX_FRAMES_UNTIL_RENDERED = 60

/** Large definitions only render what is visible, so the target may not exist yet. */
const whenRendered = (
  find: FindElement,
  use: (element: HTMLElement) => void,
  framesLeft = MAX_FRAMES_UNTIL_RENDERED
): void => {
  const element = find()
  if (element) use(element)
  else if (framesLeft > 0) {
    requestAnimationFrame(() => whenRendered(find, use, framesLeft - 1))
  }
}

/** Keyboard and screen reader users continue at the target instead of in the navigation. */
const focus = (element: Element | null): void =>
  (element as HTMLElement | null)?.focus({ preventScroll: true })

const openOperation = (
  root: Element,
  key: EntryKey,
  layoutActions: LayoutActions
): void => {
  const [, tag] = key
  const find = () =>
    root.querySelector<HTMLElement>(`#${key.map(escapeDeepLinkPath).join("-")}`)

  layoutActions.show(["operations-tag", tag], true)
  layoutActions.show(key, true)
  requestAnimationFrame(() => {
    const element = find()
    if (element) element.scrollIntoView({ block: "start" })
    else layoutActions.scrollToVirtualizedOperation?.(key)
    whenRendered(find, (rendered) =>
      focus(rendered.querySelector(".opblock-summary-control"))
    )
  })
}

const serializeKey = (key: Iterable<string>): string => [...key].join("/")

type ReadyToScroll = (key: Iterable<string>, element: Element) => unknown

/**
 * Every renderer of schemas reports its elements with their key, but only some
 * give them an id. The attribute makes them all findable.
 */
export const markSchemaElement =
  (original: ReadyToScroll): ReadyToScroll =>
  (key, element) => {
    if (element?.closest(".modern-layout")) {
      element.setAttribute("data-layout-key", serializeKey(key))
    }
    return original(key, element)
  }

const expandSchema = (element: HTMLElement): void => {
  const findToggle = () => element.querySelector<HTMLElement>("[aria-expanded]")
  const toggle = findToggle()

  element.scrollIntoView({ block: "start" })
  if (toggle?.getAttribute("aria-expanded") === "false") toggle.click()
  // Some renderers replace the toggle when it expands.
  requestAnimationFrame(() => focus(findToggle()))
}

/** Not every renderer of schemas follows the layout state, but all have a toggle. */
const openSchema = (
  root: Element,
  key: EntryKey,
  layoutActions: LayoutActions
): void => {
  const selector = `[data-layout-key="${CSS.escape(serializeKey(key))}"]`
  const find = () => root.querySelector<HTMLElement>(selector)

  layoutActions.show(key.slice(0, -1), true)
  requestAnimationFrame(() => {
    if (!find()) layoutActions.scrollToVirtualizedSchema?.(key.at(-1))
    whenRendered(find, expandSchema)
  })
}

export const openEntry = (
  root: Element,
  key: EntryKey,
  layoutActions: LayoutActions
): void =>
  isOperationKey(key)
    ? openOperation(root, key, layoutActions)
    : openSchema(root, key, layoutActions)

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
