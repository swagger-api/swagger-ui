import Im from "immutable"
import formatApiContext from "core/utils/format-api-context"
import win from "core/window"

describe("formatApiContext", () => {
  it("formats endpoint, url, request payload, headers, status, and JSON response body", () => {
    const request = Im.fromJS({
      method: "POST",
      url: "https://api.example.com/v1/users",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer token123",
      },
      body: JSON.stringify({ name: "Ada", role: "admin" }),
    })

    const response = Im.fromJS({
      status: 201,
      duration: 42,
      headers: {
        "content-type": "application/json",
      },
      text: JSON.stringify({ id: 101, name: "Ada", role: "admin" }),
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/users",
      method: "post",
    })

    expect(output).toContain("### API Request & Response")
    expect(output).toContain("- **Endpoint:** `POST /v1/users`")
    expect(output).toContain("- **Request URL:** `https://api.example.com/v1/users`")
    expect(output).toContain("- **Status:** `201`")
    expect(output).toContain("- **Duration:** `42 ms`")
    expect(output).toContain("#### Request Headers")
    expect(output).toContain('"authorization": "Bearer token123"')
    expect(output).toContain("#### Request Payload")
    expect(output).toContain('"name": "Ada"')
    expect(output).toContain("#### Response Headers")
    expect(output).toContain("#### Response Body")
    expect(output).toContain('"id": 101')
  })

  it("omits request payload when absent and marks undocumented status", () => {
    const request = Im.fromJS({
      method: "GET",
      url: "https://api.example.com/v1/health",
    })

    const response = Im.fromJS({
      status: 418,
      notDocumented: true,
      headers: {},
      text: "I am a teapot",
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/health",
      method: "get",
    })

    expect(output).toContain("- **Status:** `418` (Undocumented)")
    expect(output).not.toContain("#### Request Payload")
    expect(output).not.toContain("#### Response Headers")
    expect(output).toContain("#### Response Body\n```\nI am a teapot\n```")
  })

  it("formats multipart form-data map and File entries safely", () => {
    const originalFile = win.File
    class MockFile {
      constructor(name, type) {
        this.name = name
        this.type = type
      }
    }
    win.File = MockFile

    try {
      const request = Im.fromJS({
        method: "POST",
        url: "https://api.example.com/v1/upload",
        headers: {
          "content-type": "multipart/form-data",
        },
        body: Im.OrderedMap([
          ["title", "Avatar"],
          ["file_**[]1", new MockFile("avatar.png", "image/png")],
        ]),
      })

      const response = Im.fromJS({
        status: 200,
        headers: {},
        text: '{"ok":true}',
      })

      const output = formatApiContext({
        request,
        response,
        path: "/v1/upload",
        method: "post",
      })

      expect(output).toContain('"title": "Avatar"')
      expect(output).toContain('"name": "avatar.png"')
      expect(output).toContain('"type": "image/png"')
    } finally {
      win.File = originalFile
    }
  })

  it("includes error details when response has an error", () => {
    const request = Im.fromJS({
      method: "GET",
      url: "https://api.example.com/v1/fail",
    })

    const response = Im.fromJS({
      error: true,
      name: "TypeError",
      message: "Failed to fetch",
      headers: {},
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/fail",
      method: "get",
    })

    expect(output).toContain("- **Error:** TypeError: Failed to fetch")
  })

  it("samples large top-level and nested JSON arrays to 5 items by default", () => {
    const records = Array.from({ length: 10000 }, (_, i) => ({
      id: i + 1,
      name: `Record ${i + 1}`,
    }))

    const request = Im.fromJS({
      method: "GET",
      url: "https://api.example.com/v1/records",
    })

    const response = Im.fromJS({
      status: 200,
      headers: { "content-type": "application/json" },
      text: JSON.stringify({ total: 10000, items: records }),
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/records",
      method: "get",
    })

    expect(output).toContain('"total": 10000')
    expect(output).toContain('"id": 1')
    expect(output).toContain('"id": 5')
    expect(output).not.toContain('"id": 6')
    expect(output).toContain("... (9995 more items, total 10000)")
  })

  it("caps oversized text bodies at maxBodyChars", () => {
    const request = Im.fromJS({
      method: "GET",
      url: "https://api.example.com/v1/logs",
    })

    const longText = "A".repeat(200)
    const response = Im.fromJS({
      status: 200,
      headers: { "content-type": "text/plain" },
      text: longText,
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/logs",
      method: "get",
      maxBodyChars: 50,
    })

    expect(output).toContain(`${"A".repeat(50)}\n... (truncated 150 more chars, total 200 chars)`)
  })

  it("uses a longer markdown fence when body contains triple backticks", () => {
    const request = Im.fromJS({
      method: "GET",
      url: "https://api.example.com/v1/markdown",
    })

    const response = Im.fromJS({
      status: 200,
      headers: { "content-type": "text/plain" },
      text: "Example:\n```js\nconsole.log(1)\n```",
    })

    const output = formatApiContext({
      request,
      response,
      path: "/v1/markdown",
      method: "get",
    })

    expect(output).toContain("#### Response Body\n````\nExample:\n```js\nconsole.log(1)\n```\n````")
  })
})
