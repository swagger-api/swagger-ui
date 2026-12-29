/**
 * @prettier
 */
import React, { useContext, useEffect, useRef } from "react"

import { ModernLayoutContext } from "../context"

const FOCUSABLE =
  "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)"

const keepFocusInside = (dialog: Element, event: KeyboardEvent) => {
  if (event.key !== "Tab") return
  const stops = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const [first, last] = [stops[0], stops[stops.length - 1]]
  const edge = event.shiftKey ? first : last
  if (document.activeElement !== edge) return
  event.preventDefault()
  const oppositeEdge = event.shiftKey ? last : first
  oppositeEdge.focus()
}

const describeDialog = (dialog: Element) => {
  dialog.setAttribute("role", "dialog")
  dialog.setAttribute("aria-modal", "true")
  dialog.setAttribute("aria-label", "Available authorizations")
  dialog.querySelector(".close-modal")?.setAttribute("aria-label", "Close")
}

type PopupProps = Record<string, unknown>

/**
 * The original popup closes on Escape, but doesn't hold the focus or give it back.
 * The opener is read while rendering, because an autofocused field takes the focus
 * before effects run.
 */
const PopupWithFocus = ({
  Original,
  ...props
}: PopupProps & { Original: React.ComponentType<PopupProps> }) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef(document.activeElement as HTMLElement | null)

  useEffect(() => {
    const dialog = rootRef.current?.querySelector<HTMLElement>(".modal-ux")
    if (!dialog) return undefined
    const holdFocus = (event: KeyboardEvent) => keepFocusInside(dialog, event)
    describeDialog(dialog)
    const firstField =
      dialog.querySelector<HTMLElement>("input:not(:disabled)") ??
      dialog.querySelector<HTMLElement>(FOCUSABLE)
    firstField?.focus()
    dialog.addEventListener("keydown", holdFocus)
    return () => {
      dialog.removeEventListener("keydown", holdFocus)
      openerRef.current?.focus()
    }
  }, [])

  return (
    <div ref={rootRef}>
      <Original {...props} />
    </div>
  )
}

const AuthorizationPopupWrapper = (
  Original: React.ComponentType<PopupProps>
) => {
  const AuthorizationPopup = (props: PopupProps) =>
    useContext(ModernLayoutContext) ? (
      <PopupWithFocus Original={Original} {...props} />
    ) : (
      <Original {...props} />
    )

  return AuthorizationPopup
}

export default AuthorizationPopupWrapper
