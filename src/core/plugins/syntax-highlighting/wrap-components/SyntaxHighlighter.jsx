/**
 * @prettier
 */
import React from "react"
import PropTypes from "prop-types"

/**
 * react-syntax-highlighter passes every line as an argument of one function call.
 * Safari allows 65536 arguments and V8 about 120000. With more lines than that,
 * it throws "RangeError: Maximum call stack size exceeded".
 */
const MAX_HIGHLIGHTED_LINES = 65000

const hasTooManyLines = (content) =>
  String(content).split("\n").length > MAX_HIGHLIGHTED_LINES

const SyntaxHighlighterWrapper = (Original, system) => {
  const SyntaxHighlighter = ({ renderPlainText, children, ...rest }) => {
    const canSyntaxHighlight =
      system.getConfigs().syntaxHighlight.activated &&
      !hasTooManyLines(children)
    const PlainTextViewer = system.getComponent("PlainTextViewer")

    if (!canSyntaxHighlight && typeof renderPlainText === "function") {
      return renderPlainText({ children, PlainTextViewer })
    }
    if (!canSyntaxHighlight) {
      return <PlainTextViewer>{children}</PlainTextViewer>
    }

    return <Original {...rest}>{children}</Original>
  }

  SyntaxHighlighter.propTypes = {
    ...Original.propTypes,
    renderPlainText: PropTypes.func,
    children: PropTypes.string.isRequired,
  }

  return SyntaxHighlighter
}

export default SyntaxHighlighterWrapper
