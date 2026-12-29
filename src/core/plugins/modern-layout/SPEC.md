---
id: modern-layout
type: module-design
status: draft
title: Modern layout (opt-in)
parent: architecture
depends-on:
  - core-runtime
  - document-lifecycle
  - auth
  - ui-shell
---

## Responsibility

Provides the layout `ModernLayout`: a sidebar with search, navigation, server and authorization
next to the page that `BaseLayout` renders, and a restyled page. It is shown only when the
existing option `layout` is `"ModernLayout"`. With any other layout, nothing changes.

Not in scope: the top bar with its field for any URL and the online validator badge. Both belong
to [standalone](../../../standalone/SPEC.md), which `ModernLayout` neither needs nor includes.

## Gating

- The plugin is part of the apis preset, because the `layout` of an instance isn't visible at load
  time ([core-runtime](../../SPEC.md)).
- Its wrappers (icons, `OperationSummaryPath`, `authorizationPopup`) read `ModernLayoutContext`
  **at render time**. Outside of `ModernLayout` they render the original.
- The theme is only touched when `ModernLayout` mounts.

## Page

- `ModernLayout` renders `BaseLayout` and passes it its own `getComponent`. This empties the slots
  of `ServersContainer`, `SchemesContainer` and `AuthorizeBtnContainer`, which the sidebar shows,
  and puts `InfoContainer` into a labelled section. Everything else is the core markup, so
  plugins that replace or wrap core components keep working.
- The authorization popup is rendered next to the sidebar, not in it: the locks of the operations
  open it as well, also while the menu of a small screen is closed.

## Sidebar

- The navigation lists what the page shows, in the same order: operations by tag, webhooks (3.1 and
  later), and schemas (unless `defaultModelsExpandDepth` is negative).
- Entries use the same layout keys as the page (`["operations", tag, operationId]`, with the tag
  `webhooks` for webhooks, or the path of the schema), so both show the same expanded state.
- Operations and webhooks are links to the deep link when `deepLinking` is on. Everything else is a
  button, because schemas have no deep link. A plain click stays in the page: it expands the entry
  and what contains it, scrolls there, and moves the focus.
- The renderers of schemas have neither a common id nor do all of them follow the layout state.
  All report their elements through `layoutActions.readyToScroll`, though, so the plugin wraps that
  action, marks the element with `data-layout-key`, and uses its toggle to expand it.
- The search covers tag, method and path, summary, operation id, and schema name. It filters the navigation,
  not the page; the option `filter` still does that, and the navigation follows it.
- "Collapse all" appears from two expanded operations on, and includes webhooks but not schemas. There is
  deliberately no "expand all": rendering every operation of a large definition is slow.

## Several definitions (`urls`)

- The core doesn't load anything when `urls` is set, so `ModernDefinitions` does it, with the rules
  of the top bar: `urls.primaryName` from the address, then from the configuration, then the first
  one. The choice is kept in the address, and the authorization is dropped unless
  `persistAuthorization` is on.
- The sidebar then exists without a definition as well. Otherwise a definition that fails to load
  would leave no way to choose another one.

## Styles

- `src/style/_modern-layout.scss`, part of `swagger-ui.css`. Every rule starts with
  `.modern-layout:not(#_)`, whose weight of an id beats the original rules including dark mode.
- Colors, type sizes and spacing are custom properties at the top of the file. Light and dark
  define the same set.
- System fonts only, so nothing is loaded from other hosts.
