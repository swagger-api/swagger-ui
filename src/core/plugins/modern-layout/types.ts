/**
 * @prettier
 */
import type React from "react"
import type { List, Map } from "immutable"

/**
 * The key of an entry in the layout state: `["operations", tag, operationId]` for
 * operations and webhooks, the path in the definition for schemas.
 */
export type EntryKey = string[]

/** An API definition of the option `urls`. */
export interface Definition {
  name: string
  url: string
}

export type Definitions = Definition[] & { primaryName?: string }

export interface NavigationEntry {
  key: EntryKey
  /** Schemas have none. */
  method?: string
  label: string
  /** Only if it says more than the label. */
  title?: string
  isDeprecated: boolean
  searchText: string
}

export interface NavigationGroup {
  /** Differs from the title, because a tag may be called like another group. */
  id: string
  title: string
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
  getConfigs: () => {
    deepLinking?: boolean
    defaultModelsExpandDepth?: number
    docExpansion?: string
    persistAuthorization?: boolean
    urls?: Definitions | null
  }
  fn: {
    opId?: (operation: ImmutableMap, path: string, method: string) => string
  }
  specActions: {
    download: (url: string) => void
    updateUrl: (url: string) => void
  }
  specSelectors: {
    definitions: () => ImmutableMap
    info: () => ImmutableMap
    isOAS3?: () => boolean
    isOAS31?: () => boolean
    isOAS32?: () => boolean
    loadingStatus: () => string | undefined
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
    url: () => string
    validOperationMethods: () => string[]
  }
  layoutSelectors: {
    currentFilter: () => unknown
    isShown: (key: string[], defaultValue?: boolean) => boolean
  }
  layoutActions: {
    show: (key: string[], isShown: boolean) => void
    scrollToVirtualizedOperation?: (key: string[]) => void
    scrollToVirtualizedSchema?: (name: string) => void
  }
  authSelectors: {
    authorized: () => ImmutableMap | undefined
    definitionsToAuthorize: () => List<ImmutableMap>
    shownDefinitions: () => List<ImmutableMap> | false | undefined
  }
  authActions: {
    restoreAuthorization: (payload: { authorized: object }) => void
    showDefinitions: (definitions: List<ImmutableMap> | false) => void
  }
}
