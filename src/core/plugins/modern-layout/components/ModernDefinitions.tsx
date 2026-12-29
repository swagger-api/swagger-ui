/**
 * @prettier
 */
import React, { useCallback } from "react"

import { useDefinitions } from "../definitions"
import type { System } from "../types"

/**
 * Chooses between the definitions of the option `urls`. The field is not disabled
 * while a definition loads, because it would lose the keyboard focus.
 */
const ModernDefinitions = (system: System) => {
  const { definitions, isLoading, select } = useDefinitions(system)
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => select(event.target.value),
    [select]
  )

  if (definitions.length < 2) return null

  return (
    <label className="modern-definitions swagger-ui">
      <span>API definition</span>
      <select
        value={system.specSelectors.url()}
        aria-disabled={isLoading}
        onChange={handleChange}
      >
        {definitions.map(({ name, url }) => (
          <option key={url} value={url}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

export default ModernDefinitions
