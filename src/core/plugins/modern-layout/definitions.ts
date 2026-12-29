/**
 * @prettier
 */
import { useCallback, useEffect } from "react"
import { parseSearch, serializeSearch } from "core/utils"

import type { Definition, Definitions, System } from "./types"

const PRIMARY_NAME = "urls.primaryName"

/** The address wins over the configuration, so that a shared link opens the same definition. */
export const findPrimaryDefinition = (
  definitions: Definitions,
  search: Record<string, string>
): Definition | undefined => {
  const primaryName = search[PRIMARY_NAME] || definitions.primaryName
  return definitions.find(({ name }) => name === primaryName) ?? definitions[0]
}

const rememberInAddress = ({ name }: Definition): void => {
  const search = serializeSearch({ ...parseSearch(), [PRIMARY_NAME]: name })
  history.replaceState(null, "", `${location.pathname}?${search}`)
}

/** The credentials of one API must not be sent to another one. */
const forgetAuthorization = ({
  getConfigs,
  authActions,
}: Pick<System, "getConfigs" | "authActions">): void => {
  if (getConfigs().persistAuthorization) return
  authActions.restoreAuthorization({ authorized: {} })
}

const loadDefinition = (
  { url }: Definition,
  { specActions, ...system }: System
): void => {
  forgetAuthorization(system)
  specActions.updateUrl(url)
  specActions.download(url)
}

/** With the option `urls` the layout has to load the definition, because the core leaves that to it. */
export const useDefinitions = (system: System) => {
  const definitions = system.getConfigs().urls ?? []
  const isLoading = system.specSelectors.loadingStatus() === "loading"

  useEffect(() => {
    const primaryDefinition = findPrimaryDefinition(definitions, parseSearch())
    if (primaryDefinition) loadDefinition(primaryDefinition, system)
  }, [])

  const select = useCallback(
    (url: string) => {
      const definition = definitions.find((candidate) => candidate.url === url)
      if (!definition || isLoading) return
      loadDefinition(definition, system)
      rememberInAddress(definition)
    },
    [definitions, isLoading, system]
  )

  return { definitions, isLoading, select }
}
