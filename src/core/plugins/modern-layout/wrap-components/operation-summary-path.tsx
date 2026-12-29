/**
 * @prettier
 */
import React, { useContext } from "react"

import { ModernLayoutContext } from "../context"
import type { GetComponent } from "../types"

export interface OperationSummaryPathProps {
  getComponent: GetComponent
}

const PathText = ({ text }: { text: React.ReactNode }) => <span>{text}</span>

const withoutLink =
  (getComponent: GetComponent): GetComponent =>
  (name, ...options) =>
    name === "DeepLink" ? PathText : getComponent(name, ...options)

/**
 * The path is a link inside the button that expands the operation. Assistive
 * technology can't reach it there, and the sidebar offers the same link.
 */
const OperationSummaryPathWrapper = (
  Original: React.ComponentType<OperationSummaryPathProps>
) => {
  const OperationSummaryPath = (props: OperationSummaryPathProps) => {
    const isModern = useContext(ModernLayoutContext)
    const getComponent = isModern
      ? withoutLink(props.getComponent)
      : props.getComponent

    return <Original {...props} getComponent={getComponent} />
  }

  return OperationSummaryPath
}

export default OperationSummaryPathWrapper
