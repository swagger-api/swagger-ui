/**
 * @prettier
 */
import ModernAuthorizationDialog from "./components/ModernAuthorizationDialog"
import ModernConnection from "./components/ModernConnection"
import ModernDefinitions from "./components/ModernDefinitions"
import ModernLayout from "./components/ModernLayout"
import ModernSidebar from "./components/ModernSidebar"
import { markSchemaElement } from "./page"
import AuthorizationPopupWrapper from "./wrap-components/authorization-popup"
import iconWrappers from "./wrap-components/icons"
import OperationSummaryPathWrapper from "./wrap-components/operation-summary-path"

/**
 * Provides the layout `ModernLayout`. The wrapped core components only change
 * below it, so nothing changes for any other layout.
 */
const ModernLayoutPlugin = () => ({
  components: {
    ModernAuthorizationDialog,
    ModernConnection,
    ModernDefinitions,
    ModernLayout,
    ModernSidebar,
  },
  wrapComponents: {
    ...iconWrappers,
    OperationSummaryPath: OperationSummaryPathWrapper,
    authorizationPopup: AuthorizationPopupWrapper,
  },
  statePlugins: {
    layout: {
      wrapActions: { readyToScroll: markSchemaElement },
    },
  },
})

export default ModernLayoutPlugin
