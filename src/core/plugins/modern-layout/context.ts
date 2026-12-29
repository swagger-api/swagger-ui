/**
 * @prettier
 */
import { createContext } from "react"

/** `true` below `ModernLayout`, so that the wrapped core components change nothing in other layouts. */
export const ModernLayoutContext = createContext(false)
ModernLayoutContext.displayName = "ModernLayoutContext"
