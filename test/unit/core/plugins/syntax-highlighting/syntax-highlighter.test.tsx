/**
 * @prettier
 */
import React from "react"
import { mount } from "enzyme"
import { Provider } from "react-redux"

import System from "core/system"
import ViewPlugin from "core/plugins/view"
import SyntaxHighlightingPlugin from "core/plugins/syntax-highlighting"

describe("syntax-highlighting plugin - SyntaxHighlighter", () => {
  const render = (content: string) => {
    const system = new System({
      system: {
        configs: { syntaxHighlight: { activated: true, theme: "agate" } },
      },
      plugins: [ViewPlugin, SyntaxHighlightingPlugin],
    }).getSystem()
    const SyntaxHighlighter = system.getComponent("SyntaxHighlighter", true)

    return mount(
      <Provider store={system.getStore()}>
        <SyntaxHighlighter language="bash">{content}</SyntaxHighlighter>
      </Provider>
    ).find("pre")
  }

  it("should highlight content", () => {
    const pre = render("curl -d '<pets>\n</pets>'")

    expect(pre.find("code span").length).toBeGreaterThan(0)
  })

  it("should show content with too many lines to highlight as plain text", () => {
    const content = `curl -d '${"<pet/>\n".repeat(200_000)}'`
    const pre = render(content)

    expect(pre.find("code").length).toBe(0)
    expect(pre.text()).toBe(content)
  })
})
