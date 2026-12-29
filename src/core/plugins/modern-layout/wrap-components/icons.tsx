/**
 * @prettier
 */
import React, { useContext } from "react"

import Icon from "../components/icons"
import { ModernLayoutContext } from "../context"
import type { IconName } from "../components/icons"

type IconComponent = React.ComponentType<{ className?: string }>

const wrapIcon = (name: IconName) => (Original: IconComponent) => {
  const IconWrapper = (props: { className?: string }) =>
    useContext(ModernLayoutContext) ? (
      <Icon name={name} className={props.className} />
    ) : (
      <Original {...props} />
    )

  return IconWrapper
}

export default {
  ArrowDownIcon: wrapIcon("chevronDown"),
  ArrowIcon: wrapIcon("chevronRight"),
  ArrowUpIcon: wrapIcon("chevronUp"),
  CloseIcon: wrapIcon("close"),
  LockIcon: wrapIcon("lock"),
  UnlockIcon: wrapIcon("unlock"),
}
