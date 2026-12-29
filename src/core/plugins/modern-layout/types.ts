/**
 * @prettier
 */
import type React from "react"
import type { List, Map } from "immutable"

/** `["operations", tag, operationId]`, the key of an operation in the layout state. */
export type OperationKey = [string, string, string]

export interface NavigationEntry {
  key: OperationKey
  method: string
  path: string
  label: string
  isDeprecated: boolean
  searchText: string
}

export interface NavigationGroup {
  tag: string
  entries: NavigationEntry[]
}

export type ImmutableMap = Map<string, unknown>

/** Components are looked up by name, so their props are not known here. */
export type GetComponent = (
  name: string,
  container?: boolean | "root",
  config?: { failSilently?: boolean }
) => React.ComponentType<Record<string, unknown>>

/** The part of the System that this plugin uses. */
export interface System {
  getComponent: GetComponent
  getConfigs: () => { deepLinking?: boolean; docExpansion?: string }
  fn: {
    opId?: (operation: ImmutableMap, path: string, method: string) => string
  }
  specSelectors: {
    info: () => ImmutableMap
    schemes: () => List<string> | undefined
    securityDefinitions: () => ImmutableMap | null
    selectWebhooksOperations?: () => Record<
      string,
      { operation: ImmutableMap; path: string; method: string }[]
    > | null
    servers: () => List<ImmutableMap> | undefined
    specJson: () => ImmutableMap
    specStr: () => string
    taggedOperations: () => Map<string, ImmutableMap>
    validOperationMethods: () => string[]
  }
  layoutSelectors: {
    currentFilter: () => unknown
    isShown: (key: string[], defaultValue?: boolean) => boolean
  }
  layoutActions: {
    show: (key: string[], isShown: boolean) => void
    scrollToVirtualizedOperation?: (key: string[]) => void
  }
  authSelectors: {
    authorized: () => ImmutableMap | undefined
    definitionsToAuthorize: () => List<ImmutableMap>
    shownDefinitions: () => List<ImmutableMap> | false | undefined
  }
  authActions: {
    showDefinitions: (definitions: List<ImmutableMap> | false) => void
  }
}
