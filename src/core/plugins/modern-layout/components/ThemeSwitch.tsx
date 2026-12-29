/**
 * @prettier
 */
import React from "react"

import Icon from "./icons"
import { useDarkMode } from "../theme"

const ThemeSwitch = () => {
  const [isDark, toggle] = useDarkMode()

  return (
    <button
      type="button"
      className="modern-icon-button"
      aria-label="Dark theme"
      aria-pressed={isDark}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
    >
      <Icon name={isDark ? "sun" : "moon"} />
    </button>
  )
}

export default ThemeSwitch
