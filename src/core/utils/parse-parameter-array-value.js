/**
 * @prettier
 */

import { List } from "immutable"
import { parseJSON } from "core/utils/lossless-number"

export const parseParameterArrayValue = (value) => {
  if (List.isList(value)) {
    return value
  }

  if (typeof value !== "string") {
    return null
  }

  try {
    const parsed = parseJSON(value)

    return Array.isArray(parsed) ? List(parsed) : null
  } catch {
    return null
  }
}
