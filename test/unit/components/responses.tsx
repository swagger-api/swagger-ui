/**
 * @prettier
 */
import React from "react"
import { shallow } from "enzyme"
import { fromJS, List } from "immutable"
import Responses from "core/components/responses"

const LiveResponse = () => null
const Response = () => null

const components: Record<string, unknown> = {
  liveResponse: LiveResponse,
  response: Response,
}

const getComponent = (name: string) => components[name] ?? "div"
const getConfigs = () => ({})

const specPath = List(["paths", "/foo", "get", "responses"])
const serverResponse = fromJS({ status: 404, headers: {} })

const render = ({
  tryItOutResponse,
  userChoice,
  show = jest.fn(),
}: {
  tryItOutResponse?: unknown
  userChoice?: boolean
  show?: jest.Mock
} = {}) =>
  shallow(
    <Responses
      path="/foo"
      method="get"
      specPath={specPath}
      responses={fromJS({
        200: { description: "ok" },
        404: { description: "not found" },
      })}
      tryItOutResponse={tryItOutResponse}
      getComponent={getComponent}
      getConfigs={getConfigs}
      specSelectors={{ isOAS3: () => true }}
      specActions={{}}
      oas3Selectors={{ activeExamplesMember: () => null }}
      oas3Actions={{}}
      layoutSelectors={{
        isShown: (_key: string[], defaultValue: boolean) =>
          userChoice ?? defaultValue,
      }}
      layoutActions={{ show }}
      fn={{}}
    />
  )

type Wrapper = ReturnType<typeof render>

const toggle = (wrapper: Wrapper) => wrapper.find("button.responses-control")

const isDocumentationHidden = (wrapper: Wrapper) =>
  wrapper.find(".responses-inner").last().prop("hidden")

describe("<Responses />", () => {
  describe("without a server response", () => {
    it.each([undefined, true, false])(
      "always shows the documented responses (user choice: %s)",
      (userChoice) => {
        const wrapper = render({ userChoice })

        expect(wrapper.find(LiveResponse)).toHaveLength(0)
        expect(wrapper.find(Response)).toHaveLength(2)
        expect(toggle(wrapper)).toHaveLength(0)
        expect(isDocumentationHidden(wrapper)).toBe(false)
      }
    )
  })

  describe("with a server response", () => {
    it("renders the server response before the documented responses", () => {
      const sections = render({ tryItOutResponse: serverResponse })
        .find(".responses-wrapper")
        .children()

      expect(sections.first().find(LiveResponse)).toHaveLength(1)
      expect(sections.last().find(Response)).toHaveLength(2)
    })

    it("collapses the documented responses but keeps them mounted", () => {
      const wrapper = render({ tryItOutResponse: serverResponse })

      expect(toggle(wrapper).prop("aria-expanded")).toBe(false)
      expect(isDocumentationHidden(wrapper)).toBe(true)
      expect(wrapper.find(Response)).toHaveLength(2)
    })

    it("highlights the documented response with the same status", () => {
      const highlighted = render({ tryItOutResponse: serverResponse })
        .find(Response)
        .filter({ className: "response_current" })

      expect(highlighted).toHaveLength(1)
      expect(highlighted.prop("code")).toBe("404")
    })

    it("connects the toggle with the documented responses", () => {
      const wrapper = render({ tryItOutResponse: serverResponse })
      const controlledId = toggle(wrapper).prop("aria-controls")

      expect(wrapper.find(`#${controlledId}`).find(Response)).toHaveLength(2)
    })

    it("keeps the documented responses open if the user opened them", () => {
      const wrapper = render({
        tryItOutResponse: serverResponse,
        userChoice: true,
      })

      expect(isDocumentationHidden(wrapper)).toBe(false)
    })
  })

  it.each([
    ["expands", false],
    ["collapses", true],
  ])("%s the documented responses on click", (_name, isExpanded) => {
    const show = jest.fn()

    toggle(
      render({ tryItOutResponse: serverResponse, userChoice: isExpanded, show })
    ).simulate("click")

    expect(show).toHaveBeenCalledWith(specPath.toJS(), !isExpanded)
  })
})
