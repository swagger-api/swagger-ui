/**
 * @prettier
 */
import React from "react"

/** Outlines from Lucide (https://lucide.dev, ISC licence), so that all icons share one style. */
const ICON_PATHS = {
  chevronDown: ["m6 9 6 6 6-6"],
  chevronRight: ["m9 18 6-6-6-6"],
  chevronUp: ["m18 15-6-6-6 6"],
  close: ["M18 6 6 18", "m6 6 12 12"],
  collapse: ["m7 20 5-5 5 5", "m7 4 5 5 5-5"],
  lock: [
    "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z",
    "M7 11V7a5 5 0 0 1 10 0v4",
  ],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
  moon: ["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"],
  search: ["M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z", "m21 21-4.3-4.3"],
  sun: [
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    "M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41",
  ],
  unlock: [
    "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z",
    "M7 11V7a5 5 0 0 1 9.9-1",
  ],
}

export type IconName = keyof typeof ICON_PATHS

interface IconProps {
  name: IconName
  className?: string
}

const Icon = ({ name, className = "" }: IconProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={`modern-icon ${className}`.trim()}
    viewBox="0 0 24 24"
    width={20}
    height={20}
    aria-hidden="true"
    focusable="false"
  >
    {ICON_PATHS[name].map((path) => (
      <path key={path} d={path} />
    ))}
  </svg>
)

export default Icon
