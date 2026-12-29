import React from "react"
import Immutable, { List } from "immutable"
import { Select, Input, TextArea, Button } from "core/components/layout-utils"
import { mount, render } from "enzyme"
import { getSchemaObjectType } from "core/plugins/json-schema-5-samples/fn/index"
import * as JsonSchemaComponents from "core/plugins/json-schema-5/components/json-schema-components"
import { makeIsFileUploadIntended } from "core/plugins/oas3/fn"

const components = {...JsonSchemaComponents, Select, Input, TextArea, Button}

const getComponentStub = (name) => {
  if(components[name]) return components[name]

  return null
}

const getSystemStub = () => ({
  getConfigs: () => ({
    fileUploadMediaTypes: [],
  }),
  fn: {
    hasSchemaType: () => {},
    isFileUploadIntendedOAS30: () => {},
  },
})

describe("<JsonSchemaComponents.JsonSchemaForm/>", function(){
  describe("strings", function() {
    it("should render the correct options for a string enum parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "string",
          enum: ["one", "two"]
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("option").length).toEqual(3)
      expect(wrapper.find("option").eq(0).text()).toEqual("--")
      expect(wrapper.find("option").eq(1).text()).toEqual("one")
      expect(wrapper.find("option").eq(2).text()).toEqual("two")
    })

    it("should render a string enum as disabled when JsonSchemaForm is disabled", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "string",
          enum: ["one", "two"]
        }),
        disabled: true
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.attr("disabled")).toEqual("disabled")
    })


    it("should render the correct options for a required string enum parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        required: true,
        schema: Immutable.fromJS({
          type: "string",
          enum: ["one", "two"]
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("select option").length).toEqual(2)
      expect(wrapper.find("select option").eq(0).text()).toEqual("one")
      expect(wrapper.find("select option").eq(1).text()).toEqual("two")
    })
  })
  describe("booleans", function() {
    it("should render the correct options for a boolean parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "boolean"
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("select option").length).toEqual(3)
      expect(wrapper.find("select option").eq(0).text()).toEqual("--")
      expect(wrapper.find("select option").eq(1).text()).toEqual("true")
      expect(wrapper.find("select option").eq(2).text()).toEqual("false")
    })


    it("should render the correct options for an enum boolean parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "boolean",
          enum: ["true"]
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("select option").length).toEqual(2)
      expect(wrapper.find("select option").eq(0).text()).toEqual("--")
      expect(wrapper.find("select option").eq(1).text()).toEqual("true")
      expect(wrapper.find("select option:checked").first().text()).toEqual("--")
    })

    it("should render the correct options for a required boolean parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "boolean",
          required: true
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("select option").length).toEqual(3)
      expect(wrapper.find("select option").eq(0).text()).toEqual("--")
      expect(wrapper.find("select option").eq(1).text()).toEqual("true")
      expect(wrapper.find("select option").eq(2).text()).toEqual("false")
      expect(wrapper.find("select option:checked").first().text()).toEqual("--")
    })

    it("should render the correct options for a required enum boolean parameter", function(){

      let props = {
        getComponent: getComponentStub,
        value: "",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        required: true,
        schema: Immutable.fromJS({
          type: "boolean",
          enum: ["true"]
        })
      }

      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.get(0).name).toEqual("select")
      expect(wrapper.find("select option").length).toEqual(1)
      expect(wrapper.find("select option").eq(0).text()).toEqual("true")
      expect(wrapper.find("select option:checked").first().text()).toEqual("true")
    })
  })
  describe("objects", function() {
    it("should render the correct editor for an OAS3 object parameter", function(){
      let updateQueue = []

      let props = {
        getComponent: getComponentStub,
        value: `{\n  "id": "abc123"\n}`,
        onChange: (value) => {
          updateQueue.push({ value })
        },
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        errors: List(),
        schema: Immutable.fromJS({
          type: "object",
          properties: {
            id: {
              type: "string",
              example: "abc123"
            }
          }
        })
      }

      let wrapper = mount(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      updateQueue.forEach(newProps => wrapper.setProps(newProps))

      expect(wrapper.find("textarea").length).toEqual(1)
      expect(wrapper.find("textarea").text()).toEqual(`{\n  "id": "abc123"\n}`)
    })
  })
  describe("unknown types", function() {
    it("should render unknown types as strings", function(){

      let props = {
        getComponent: getComponentStub,
        value: "yo",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "NotARealType"
        })
      }


      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.length).toEqual(1)
      expect(wrapper.get(0).name).toEqual("input")
      // expect(wrapper.find("select input").length).toEqual(1)
      // expect(wrapper.find("select option").first().text()).toEqual("true")
    })

    it("should render unknown types as strings when a format is passed", function(){

      let props = {
        getComponent: getComponentStub,
        value: "yo",
        onChange: () => {},
        keyName: "",
        fn: {
          getSchemaObjectType,
          isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
        },
        schema: Immutable.fromJS({
          type: "NotARealType",
          format: "NotARealFormat"
        })
      }


      let wrapper = render(<JsonSchemaComponents.JsonSchemaForm {...props}/>)

      expect(wrapper.length).toEqual(1)
      expect(wrapper.get(0).name).toEqual("input")
      // expect(wrapper.find("select input").length).toEqual(1)
      // expect(wrapper.find("select option").first().text()).toEqual("true")
    })
  })

  describe("accessible names", function() {
    const renderForm = (schema, props) => {
      return render(
        <div>
          <JsonSchemaComponents.JsonSchemaForm
            getComponent={getComponentStub}
            description="status"
            fn={{
              getSchemaObjectType,
              getSchemaObjectTypeLabel: getSchemaObjectType,
              isFileUploadIntended: makeIsFileUploadIntended(getSystemStub)
            }}
            schema={Immutable.fromJS(schema)}
            {...props}
          />
        </div>
      )
    }

    it.each([
      ["string", { type: "string" }, "input"],
      ["string enum", { type: "string", enum: ["one"] }, "select"],
      ["file", { type: "file" }, "input[type=file]"],
      ["boolean", { type: "boolean" }, "select"],
      ["object", { type: "object" }, "textarea"],
      ["array of enum values", { type: "array", items: { type: "string", enum: ["one"] } }, "select"],
    ])("should name the %s field and mark it as required", function(_, schema, selector) {
      const optional = renderForm(schema).find(selector)
      expect(optional.attr("aria-label")).toEqual("status")
      expect(optional.attr("aria-required")).toBeUndefined()

      const required = renderForm(schema, { required: true }).find(selector)
      expect(required.attr("aria-label")).toEqual("status")
      expect(required.attr("aria-required")).toEqual("true")
    })

    it.each([
      ["string", { type: "string" }, "input"],
      ["file", { type: "string", format: "binary" }, "input[type=file]"],
      ["boolean", { type: "boolean" }, "select"],
    ])("should number the %s items of an array", function(_, items, selector) {
      const wrapper = renderForm({ type: "array", items }, { required: true, value: List(["", ""]) })
      const fields = wrapper.find(selector)

      expect(wrapper.find("[role=group]").attr("aria-label")).toEqual("status (required)")
      expect(fields.length).toEqual(2)
      expect(fields.eq(0).attr("aria-label")).toEqual("status item 1")
      expect(fields.eq(1).attr("aria-label")).toEqual("status item 2")
      expect(fields.eq(1).attr("aria-required")).toBeUndefined()
    })

    it("should render an array as a group only when it holds something", function() {
      const schema = { type: "array", items: { type: "string" } }
      const group = (props) => renderForm(schema, props).find("[role=group][aria-label=status]").length

      expect(group({ disabled: false })).toEqual(1)
      expect(group({ disabled: true, value: List(["one"]) })).toEqual(1)
      expect(group({ disabled: true })).toEqual(0)
      expect(renderForm(schema, { disabled: true }).find("[aria-label]").length).toEqual(0)
    })

    it("should prefer the ariaLabel prop over the description", function() {
      const input = renderForm({ type: "string" }, { ariaLabel: "Order status" }).find("input")

      expect(input.attr("aria-label")).toEqual("Order status")
      expect(input.attr("placeholder")).toEqual("status")
    })
  })
})
