import { Map, isImmutable } from "immutable"
import win from "core/window"

const MULTIPART_KEY_MARKER = "_**[]"
const DEFAULT_MAX_ARRAY_ITEMS = 5
const DEFAULT_MAX_BODY_CHARS = 15000

const getProp = (obj, key) => {
  if (!obj) {
    return undefined
  }
  return isImmutable(obj) ? obj.get(key) : obj[key]
}

const toPlainObject = (obj) => {
  if (!obj) {
    return {}
  }
  const plain = isImmutable(obj) ? obj.toJS() : obj
  return plain && typeof plain === "object" ? plain : {}
}

const extractMultipartKey = (key) => {
  if (typeof key !== "string" || key.indexOf(MULTIPART_KEY_MARKER) < 0) {
    return key
  }
  return key.split(MULTIPART_KEY_MARKER)[0].trim()
}

const serializeFile = (file) => ({
  name: file.name,
  ...(file.type ? { type: file.type } : {}),
})

const serializeFormMap = (mapValue) => {
  const result = {}
  for (const [rawKey, rawVal] of mapValue.entrySeq()) {
    const key = extractMultipartKey(rawKey)
    let val = rawVal
    if (typeof win.File !== "undefined" && rawVal instanceof win.File) {
      val = serializeFile(rawVal)
    } else if (isImmutable(rawVal)) {
      val = rawVal.toJS()
    }

    if (Object.prototype.hasOwnProperty.call(result, key)) {
      result[key] = Array.isArray(result[key])
        ? [...result[key], val]
        : [result[key], val]
    } else {
      result[key] = val
    }
  }
  return result
}

const sampleJsonValue = (value, maxArrayItems) => {
  if (typeof win.File !== "undefined" && value instanceof win.File) {
    return serializeFile(value)
  }

  if (typeof win.Blob !== "undefined" && value instanceof win.Blob) {
    return `[Binary (${value.type || "unknown"}, ${value.size} bytes)]`
  }

  if (Array.isArray(value)) {
    const shouldCap = Number.isFinite(maxArrayItems) && maxArrayItems >= 0
    const limit = shouldCap ? maxArrayItems : value.length
    const sampled = value
      .slice(0, limit)
      .map((item) => sampleJsonValue(item, maxArrayItems))

    if (shouldCap && value.length > limit) {
      const remaining = value.length - limit
      sampled.push(`... (${remaining} more items, total ${value.length})`)
    }
    return sampled
  }

  if (value && typeof value === "object") {
    const result = {}
    for (const key of Object.keys(value)) {
      result[key] = sampleJsonValue(value[key], maxArrayItems)
    }
    return result
  }

  return value
}

const capText = (text, maxBodyChars) => {
  if (
    !Number.isFinite(maxBodyChars) ||
    maxBodyChars <= 0 ||
    text.length <= maxBodyChars
  ) {
    return text
  }
  const omitted = text.length - maxBodyChars
  return `${text.slice(0, maxBodyChars)}\n... (truncated ${omitted} more chars, total ${text.length} chars)`
}

const formatJsonBody = (value, maxArrayItems, maxBodyChars) => {
  const sampled = sampleJsonValue(value, maxArrayItems)
  return {
    lang: "json",
    text: capText(JSON.stringify(sampled, null, 2), maxBodyChars),
  }
}

const formatBody = (body, maxArrayItems, maxBodyChars) => {
  if (body === null || body === undefined || body === "") {
    return null
  }

  if (typeof win.File !== "undefined" && body instanceof win.File) {
    const typeLabel = body.type ? ` (${body.type})` : ""
    return {
      lang: "",
      text: `[File: ${body.name}${typeLabel}]`,
    }
  }

  if (typeof win.Blob !== "undefined" && body instanceof win.Blob) {
    return {
      lang: "",
      text: `[Binary (${body.type || "unknown"}, ${body.size} bytes)]`,
    }
  }

  if (Map.isMap(body)) {
    return formatJsonBody(serializeFormMap(body), maxArrayItems, maxBodyChars)
  }

  if (isImmutable(body)) {
    return formatJsonBody(body.toJS(), maxArrayItems, maxBodyChars)
  }

  if (typeof body === "string") {
    const trimmed = body.trim()
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return formatJsonBody(JSON.parse(body), maxArrayItems, maxBodyChars)
      } catch {
        return { lang: "", text: capText(body, maxBodyChars) }
      }
    }
    return { lang: "", text: capText(body, maxBodyChars) }
  }

  if (typeof body === "object") {
    return formatJsonBody(body, maxArrayItems, maxBodyChars)
  }

  return { lang: "", text: capText(String(body), maxBodyChars) }
}

const getCodeFence = (content) => {
  const matches = content.match(/`{3,}/g)
  if (!matches) {
    return "```"
  }
  const maxRun = matches.reduce((max, run) => Math.max(max, run.length), 3)
  return "`".repeat(maxRun + 1)
}

const appendCodeSection = (sections, title, lang, content) => {
  const fence = getCodeFence(content)
  sections.push(`#### ${title}\n${fence}${lang}\n${content}\n${fence}`)
}

export default function formatApiContext({
  request,
  response,
  path,
  method,
  maxArrayItems = DEFAULT_MAX_ARRAY_ITEMS,
  maxBodyChars = DEFAULT_MAX_BODY_CHARS,
} = {}) {
  const resolvedMethod = String(
    method || getProp(request, "method") || ""
  ).toUpperCase()
  const url = getProp(request, "url")
  const requestHeaders = toPlainObject(getProp(request, "headers"))
  const requestBody = formatBody(
    getProp(request, "body"),
    maxArrayItems,
    maxBodyChars
  )

  const status = getProp(response, "status")
  const notDocumented = getProp(response, "notDocumented")
  const isError = getProp(response, "error")
  const errorName = getProp(response, "name")
  const errorMessage = getProp(response, "message")
  const duration = getProp(response, "duration")
  const responseHeaders = toPlainObject(getProp(response, "headers"))
  const responseBody = formatBody(
    getProp(response, "text"),
    maxArrayItems,
    maxBodyChars
  )

  const meta = []
  if (resolvedMethod || path) {
    const endpoint = [resolvedMethod, path].filter(Boolean).join(" ")
    meta.push(`- **Endpoint:** \`${endpoint}\``)
  }
  if (url) {
    meta.push(`- **Request URL:** \`${url}\``)
  }
  if (status !== undefined && status !== null && status !== "") {
    const statusSuffix = notDocumented ? " (Undocumented)" : ""
    meta.push(`- **Status:** \`${status}\`${statusSuffix}`)
  }
  if (duration !== undefined && duration !== null) {
    meta.push(`- **Duration:** \`${duration} ms\``)
  }
  if (isError) {
    const errorDetail =
      [errorName, errorMessage].filter(Boolean).join(": ") || "Request failed"
    meta.push(`- **Error:** ${errorDetail}`)
  }

  const sections = ["### API Request & Response"]
  if (meta.length > 0) {
    sections.push(meta.join("\n"))
  }

  if (Object.keys(requestHeaders).length > 0) {
    appendCodeSection(
      sections,
      "Request Headers",
      "json",
      JSON.stringify(requestHeaders, null, 2)
    )
  }

  if (requestBody) {
    appendCodeSection(
      sections,
      "Request Payload",
      requestBody.lang,
      requestBody.text
    )
  }

  if (Object.keys(responseHeaders).length > 0) {
    appendCodeSection(
      sections,
      "Response Headers",
      "json",
      JSON.stringify(responseHeaders, null, 2)
    )
  }

  if (responseBody) {
    appendCodeSection(
      sections,
      "Response Body",
      responseBody.lang,
      responseBody.text
    )
  }

  return sections.join("\n\n")
}
