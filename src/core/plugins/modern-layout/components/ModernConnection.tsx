/**
 * @prettier
 */
import React, { useCallback } from "react"

import type { System } from "../types"

const AuthorizationStatus = ({
  authSelectors,
}: Pick<System, "authSelectors">) => {
  const schemeNames = authSelectors.authorized()?.keySeq().join(", ")

  return (
    <div role="status" className="modern-connection__status">
      {schemeNames ? <strong>Authorized</strong> : "Not authorized"}
      {schemeNames && <span title={schemeNames}>{schemeNames}</span>}
    </div>
  )
}

const Authorization = ({
  authSelectors,
  authActions,
  getComponent,
}: System) => {
  const AuthorizeBtn = getComponent("authorizeBtn")
  const showDefinitions = useCallback(
    () => authActions.showDefinitions(authSelectors.definitionsToAuthorize()),
    [authActions, authSelectors]
  )

  return (
    <div className="modern-connection__authorization">
      <AuthorizationStatus authSelectors={authSelectors} />
      <AuthorizeBtn
        getComponent={getComponent}
        isAuthorized={Boolean(authSelectors.authorized()?.size)}
        showPopup={false}
        onClick={showDefinitions}
      />
    </div>
  )
}

/** Decides where requests go and who sends them, so it stays visible while the page scrolls. */
const ModernConnection = (props: System) => {
  const { specSelectors, getComponent } = props
  const hasServers = Boolean(specSelectors.servers()?.size)
  const hasSchemes = Boolean(specSelectors.schemes()?.size)
  const hasSecurity = Boolean(specSelectors.securityDefinitions())
  const ServersContainer = getComponent("ServersContainer", true)
  const SchemesContainer = getComponent("SchemesContainer", true)

  if (!hasServers && !hasSchemes && !hasSecurity) return null

  return (
    <div
      role="region"
      className="modern-connection swagger-ui"
      aria-label="Server and authorization"
    >
      {(hasServers || hasSchemes) && (
        <div className="modern-connection__servers">
          {hasServers && <ServersContainer />}
          {hasSchemes && <SchemesContainer />}
        </div>
      )}
      {hasSecurity && <Authorization {...props} />}
    </div>
  )
}

export default ModernConnection
