/**
 * @prettier
 */
import React, { useCallback, useMemo, useRef, useState } from "react"

import Icon from "./icons"
import Navigation from "./Navigation"
import Search from "./Search"
import ThemeSwitch from "./ThemeSwitch"
import {
  createNavigationGroups,
  filterNavigationGroups,
  getOpenKeys,
  isOperationKey,
} from "../navigation"
import { keepCurrentOperationInView, openEntry } from "../page"
import type { NavigationGroup, EntryKey, System } from "../types"

const MIN_OPEN_TO_COLLAPSE = 2
const ARROW_KEY_STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

/** Lets the arrow keys walk from the search field through the matches and back, but not out of other fields. */
const moveFocusWithArrowKeys = (event: React.KeyboardEvent) => {
  const step = ARROW_KEY_STEPS[event.key]
  if (!step) return
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      ".modern-search__input, .modern-entry"
    ),
  ]
  const currentIndex = stops.indexOf(document.activeElement as HTMLElement)
  const nextStop = stops[currentIndex + step]
  if (currentIndex === -1 || !nextStop) return
  event.preventDefault()
  nextStop.focus()
}

interface CollapseAllButtonProps {
  openCount: number
  onCollapse: () => void
}

const CollapseAllButton = ({
  openCount,
  onCollapse,
}: CollapseAllButtonProps) => {
  if (openCount < MIN_OPEN_TO_COLLAPSE) return null
  const label = `Collapse all ${openCount} open operations`

  return (
    <button
      type="button"
      className="modern-button modern-sidebar__collapse"
      aria-label={label}
      title={label}
      onClick={onCollapse}
    >
      <Icon name="collapse" />
    </button>
  )
}

interface MenuButtonProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>
  isOpen: boolean
  onToggle: () => void
}

const MenuButton = ({ buttonRef, isOpen, onToggle }: MenuButtonProps) => (
  <button
    ref={buttonRef}
    type="button"
    className="modern-button modern-sidebar__menu"
    aria-expanded={isOpen}
    onClick={onToggle}
  >
    <Icon name={isOpen ? "close" : "menu"} />
    Menu
  </button>
)

const NoMatches = ({
  phrase,
  onClear,
}: {
  phrase: string
  onClear: () => void
}) => (
  <div className="modern-sidebar__empty">
    <p>Nothing matches “{phrase.trim()}”.</p>
    <p>Try a path, a method, an operation ID or a schema.</p>
    <button type="button" className="modern-button" onClick={onClear}>
      Clear search
    </button>
  </div>
)

const MatchAnnouncement = ({
  phrase,
  groups,
}: {
  phrase: string
  groups: NavigationGroup[]
}) => {
  const matchCount = groups.reduce(
    (sum, { entries }) => sum + entries.length,
    0
  )

  return (
    <div role="status" className="modern-visually-hidden">
      {phrase.trim() ? `${matchCount} matches` : ""}
    </div>
  )
}

export interface ModernSidebarProps extends System {
  /** `false` while there is nothing to navigate, for example after a failed download. */
  hasDefinition: boolean
}

const ModernSidebar = (props: ModernSidebarProps) => {
  const {
    getComponent,
    hasDefinition,
    layoutActions,
    layoutSelectors,
    specSelectors,
  } = props
  const [phrase, setPhrase] = useState("")
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const navigationRef = useRef<HTMLElement>(null)
  const ModernConnection = getComponent("ModernConnection", true)
  const ModernDefinitions = getComponent("ModernDefinitions", true)

  const specification = specSelectors.specJson()
  const filter = layoutSelectors.currentFilter()
  const webhooks = specSelectors.selectWebhooksOperations?.()
  const groups = useMemo(
    () => createNavigationGroups(props),
    [specification, filter, webhooks]
  )
  const visibleGroups = useMemo(
    () => filterNavigationGroups(groups, phrase),
    [groups, phrase]
  )
  const openKeys = getOpenKeys(groups, props)
  const openOperationKeys = openKeys.filter(isOperationKey)

  const getRoot = () => navigationRef.current!.closest(".modern-layout")!
  const openMenu = useCallback(() => setIsMenuOpen(true), [])
  const toggleMenu = useCallback(() => setIsMenuOpen((isOpen) => !isOpen), [])
  const open = useCallback(
    (key: EntryKey) => {
      setIsMenuOpen(false)
      openEntry(getRoot(), key, layoutActions)
    },
    [layoutActions]
  )
  const openFirstMatch = useCallback(() => {
    const firstMatch = visibleGroups[0]?.entries[0]
    if (firstMatch) open(firstMatch.key)
  }, [visibleGroups, open])
  const clearSearch = useCallback(() => {
    setPhrase("")
    inputRef.current?.focus()
  }, [])
  const collapseAll = useCallback(() => {
    const isMenuButtonVisible = menuButtonRef.current!.offsetParent !== null
    const nextFocus = isMenuButtonVisible ? menuButtonRef : navigationRef
    nextFocus.current!.focus({ preventScroll: true })
    setIsMenuOpen(false)
    keepCurrentOperationInView(getRoot(), () =>
      openOperationKeys.forEach((key) => layoutActions.show(key, false))
    )
  }, [openOperationKeys, layoutActions])
  const closeMenuOnEscape = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key !== "Escape" || !isMenuOpen || phrase) return
      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    },
    [isMenuOpen, phrase]
  )

  return (
    <aside
      aria-label="Sidebar"
      className={`modern-sidebar ${isMenuOpen ? "modern-sidebar--open" : ""}`}
      onKeyDown={closeMenuOnEscape}
    >
      <header className="modern-sidebar__header">
        <strong>
          {(hasDefinition && (specSelectors.info().get("title") as string)) ||
            "API"}
        </strong>
        <MenuButton
          buttonRef={menuButtonRef}
          isOpen={isMenuOpen}
          onToggle={toggleMenu}
        />
        <ThemeSwitch />
      </header>
      <div
        className="modern-sidebar__content"
        onKeyDown={moveFocusWithArrowKeys}
      >
        <ModernDefinitions />
        {hasDefinition && (
          <>
            <div className="modern-sidebar__tools">
              <Search
                inputRef={inputRef}
                phrase={phrase}
                onChange={setPhrase}
                onSubmit={openFirstMatch}
                onActivate={openMenu}
              />
              <CollapseAllButton
                openCount={openOperationKeys.length}
                onCollapse={collapseAll}
              />
            </div>
            <MatchAnnouncement phrase={phrase} groups={visibleGroups} />
            <nav ref={navigationRef} tabIndex={-1} aria-label="API contents">
              {visibleGroups.length === 0 && phrase ? (
                <NoMatches phrase={phrase} onClear={clearSearch} />
              ) : (
                <Navigation
                  groups={visibleGroups}
                  openKeys={openKeys.map((key) => key.join("\n"))}
                  onOpen={open}
                  deepLinking={props.getConfigs().deepLinking}
                />
              )}
            </nav>
            <ModernConnection />
          </>
        )}
      </div>
    </aside>
  )
}

export default ModernSidebar
