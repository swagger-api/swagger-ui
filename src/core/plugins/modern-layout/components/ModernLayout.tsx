/**
 * @prettier
 */
import React, { useCallback, useEffect, useMemo, useState } from "react"

import { ModernLayoutContext } from "../context"
import { useRestoredTheme } from "../theme"
import type { GetComponent, System } from "../types"

const COPY_FEEDBACK_MS = 1500

const Nothing = () => null

/** The components of `BaseLayout` that the sidebar shows, or that need a landmark. */
const replacePageComponents = (getComponent: GetComponent): GetComponent => {
  const InfoContainer = getComponent("InfoContainer", true)
  /** No `<section>`: the title of the page would then count as a heading inside a section. */
  const ApiDescription = () => (
    <div role="region" aria-label="About this API">
      <InfoContainer />
    </div>
  )
  const replacements: Record<string, React.ComponentType> = {
    InfoContainer: ApiDescription,
    ServersContainer: Nothing,
    SchemesContainer: Nothing,
    AuthorizeBtnContainer: Nothing,
  }

  return (name, ...options) =>
    replacements[name] ?? getComponent(name, ...options)
}

/** The original copy buttons give no sign that they worked. */
const useCopyFeedback = () => {
  const [copiedButton, setCopiedButton] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!copiedButton) return undefined
    copiedButton.dataset.copied = "true"
    const timer = setTimeout(() => setCopiedButton(null), COPY_FEEDBACK_MS)
    return () => {
      clearTimeout(timer)
      delete copiedButton.dataset.copied
    }
  }, [copiedButton])

  const showCopied = useCallback(({ target }: React.MouseEvent) => {
    const button = (target as Element).closest<HTMLElement>(
      ".copy-to-clipboard"
    )
    if (button) setCopiedButton(button)
  }, [])

  return { showCopied, isCopied: copiedButton !== null }
}

/** The states in which `BaseLayout` shows a message instead of the definition. */
const STATES_WITHOUT_DEFINITION = ["loading", "failed", "failedConfig"]

/**
 * The opt-in layout `ModernLayout`: a sidebar with search and navigation next to
 * `BaseLayout`, which keeps rendering the page. Its look comes from
 * `src/style/_modern-layout.scss`.
 */
const ModernLayout = ({ getComponent, getConfigs, specSelectors }: System) => {
  useRestoredTheme()
  const { showCopied, isCopied } = useCopyFeedback()
  const getPageComponent = useMemo(
    () => replacePageComponents(getComponent),
    [getComponent]
  )
  const BaseLayout = getComponent("BaseLayout", true)
  const SkipToOperations = getComponent("SkipToOperations", true)
  const ModernSidebar = getComponent("ModernSidebar", true)
  const ModernAuthorizationDialog = getComponent(
    "ModernAuthorizationDialog",
    true
  )
  const hasDefinition =
    Boolean(specSelectors.specStr()) &&
    !STATES_WITHOUT_DEFINITION.includes(specSelectors.loadingStatus())
  const hasDefinitions = Boolean(getConfigs().urls?.length)

  return (
    <ModernLayoutContext.Provider value={true}>
      <div className="swagger-ui modern-layout" onClick={showCopied}>
        {hasDefinition && <SkipToOperations />}
        {(hasDefinition || hasDefinitions) && (
          <ModernSidebar hasDefinition={hasDefinition} />
        )}
        <div className="modern-main">
          <BaseLayout getComponent={getPageComponent} />
        </div>
        <ModernAuthorizationDialog />
        <div role="status" className="modern-visually-hidden">
          {isCopied ? "Copied to clipboard" : ""}
        </div>
      </div>
    </ModernLayoutContext.Provider>
  )
}

export default ModernLayout
