/**
 * @prettier
 */
import { useEffect, useLayoutEffect, useState } from "react"

const DARK_MODE_CLASS = "dark-mode"
const STORAGE_KEY = "swagger-ui-theme"

const isDarkMode = (): boolean =>
  document.documentElement.classList.contains(DARK_MODE_CLASS)

const applyTheme = (isDark: boolean): void => {
  document.documentElement.classList.toggle(DARK_MODE_CLASS, isDark)
}

/** Access to the storage throws when the browser blocks site data. */
const readStoredTheme = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

const storeTheme = (isDark: boolean): void => {
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light")
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}

/** Without an own choice the page follows the operating system. */
const restoreTheme = (): void => {
  const storedTheme = readStoredTheme()
  if (storedTheme) applyTheme(storedTheme === "dark")
  else if (matchMedia("(prefers-color-scheme: dark)").matches) applyTheme(true)
}

export const useRestoredTheme = (): void => useLayoutEffect(restoreTheme, [])

/** Follows the class, because the host page or the top bar can change it as well. */
export const useDarkMode = (): [boolean, () => void] => {
  const [isDark, setIsDark] = useState(isDarkMode)

  useEffect(() => {
    const update = () => setIsDark(isDarkMode())
    const observer = new MutationObserver(update)
    update()
    observer.observe(document.documentElement, { attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  const toggle = () => {
    applyTheme(!isDark)
    storeTheme(!isDark)
  }

  return [isDark, toggle]
}
