/**
 * @prettier
 */
import React, { useCallback, useEffect, useRef } from "react"

import Icon from "./icons"

const SHORTCUT_LABEL = /Mac|iPhone|iPad/.test(navigator.platform)
  ? "⌘ K"
  : "Ctrl K"

type InputRef = React.RefObject<HTMLInputElement | null>

/** On small screens the field only becomes focusable once React has opened the menu. */
const focusSearchField = (input: HTMLInputElement | null) => {
  queueMicrotask(() => {
    input?.focus()
    input?.select()
  })
}

const useSearchShortcut = (inputRef: InputRef, onActivate: () => void) => {
  const onActivateRef = useRef(onActivate)
  onActivateRef.current = onActivate

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const isShortcut =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k"
      if (!isShortcut) return
      event.preventDefault()
      onActivateRef.current()
      focusSearchField(inputRef.current)
    }
    window.addEventListener("keydown", focusSearch)
    return () => window.removeEventListener("keydown", focusSearch)
  }, [inputRef])
}

interface SearchProps {
  inputRef: InputRef
  phrase: string
  onChange: (phrase: string) => void
  onSubmit: () => void
  onActivate: () => void
}

const Search = ({
  inputRef,
  phrase,
  onChange,
  onSubmit,
  onActivate,
}: SearchProps) => {
  useSearchShortcut(inputRef, onActivate)

  const handleSubmit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault()
      onSubmit()
    },
    [onSubmit]
  )
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) =>
      onChange(event.target.value),
    [onChange]
  )

  return (
    <form role="search" className="modern-search" onSubmit={handleSubmit}>
      <Icon name="search" />
      <input
        ref={inputRef}
        type="search"
        className="modern-search__input"
        aria-label="Search operations and schemas"
        placeholder="Search"
        value={phrase}
        onChange={handleChange}
      />
      <kbd className="modern-search__shortcut" aria-hidden="true">
        {SHORTCUT_LABEL}
      </kbd>
    </form>
  )
}

export default Search
