/**
 * @prettier
 */
import React from "react"

import type { System } from "../types"

/**
 * Lives outside the sidebar, because the locks of the operations also open it
 * while the menu of a small screen is closed.
 */
const ModernAuthorizationDialog = ({ authSelectors, getComponent }: System) => {
  const AuthorizationPopup = getComponent("authorizationPopup", true)

  if (!authSelectors.shownDefinitions()) return null

  return (
    <div className="modern-dialog swagger-ui">
      <AuthorizationPopup />
    </div>
  )
}

export default ModernAuthorizationDialog
