/**
 * @prettier
 */
import React, { memo, useCallback } from "react"

import { getEntryHref } from "../navigation"
import type { NavigationEntry, NavigationGroup, EntryKey } from "../types"

const SHORT_METHODS: Record<string, string> = { delete: "DEL", options: "OPT" }

const isPlainClick = (event: React.MouseEvent) =>
  event.button === 0 &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey &&
  !event.altKey

interface OpenHandler {
  onOpen: (key: EntryKey) => void
  deepLinking?: boolean
}

interface EntryProps extends OpenHandler {
  key?: string
  entry: NavigationEntry
  isOpen: boolean
}

const Entry = ({ entry, isOpen, onOpen, deepLinking }: EntryProps) => {
  const { key, method, label, title, isDeprecated } = entry
  const href = getEntryHref(key, { deepLinking })
  const Element = href ? "a" : "button"
  const className = [
    "modern-entry",
    isOpen && "modern-entry--open",
    isDeprecated && "modern-entry--deprecated",
  ]
    .filter(Boolean)
    .join(" ")

  const openInPage = useCallback(
    (event: React.MouseEvent) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      onOpen(key)
    },
    [key, onOpen]
  )

  return (
    <li>
      <Element
        {...(href ? { href } : { type: "button" as const })}
        className={className}
        title={title}
        onClick={openInPage}
      >
        {method && (
          <span
            className={`modern-entry__method modern-method--${method.toLowerCase()}`}
          >
            {SHORT_METHODS[method] ?? method.toUpperCase()}
          </span>
        )}
        <span className="modern-entry__label">{label}</span>
        {isOpen && <span className="modern-visually-hidden"> (open)</span>}
      </Element>
    </li>
  )
}

interface NavigationProps extends OpenHandler {
  groups: NavigationGroup[]
  openKeys: string[]
}

const Navigation = ({
  groups,
  openKeys,
  onOpen,
  deepLinking,
}: NavigationProps) => (
  <>
    {groups.map(({ id, title, entries }) => (
      <div key={id} className="modern-group">
        <p className="modern-group__title">{title}</p>
        <ul aria-label={title}>
          {entries.map((entry) => (
            <Entry
              key={`${entry.title} ${entry.key.join()}`}
              entry={entry}
              isOpen={openKeys.includes(entry.key.join("\n"))}
              onOpen={onOpen}
              deepLinking={deepLinking}
            />
          ))}
        </ul>
      </div>
    ))}
  </>
)

/** Every keystroke in a request body rerenders the connected sidebar, but not the navigation. */
export default memo(
  Navigation,
  (previous, next) =>
    previous.groups === next.groups &&
    previous.deepLinking === next.deepLinking &&
    previous.openKeys.join() === next.openKeys.join()
)
