/**
 * @prettier
 */
import React from "react"
import { shallow } from "enzyme"
import { fromJS, List, Map } from "immutable"
import RequestBody from "core/plugins/oas3/components/request-body"
import {
  getSchemaObjectTypeLabel,
  hasSchemaType,
} from "core/plugins/json-schema-5/fn"
import {
  mergeJsonSchema,
  getSchemaObjectType,
} from "core/plugins/json-schema-5-samples/fn/index"
import makeGetSampleSchema from "core/plugins/json-schema-5-samples/fn/get-sample-schema"
import makeGetJsonSampleSchema from "core/plugins/json-schema-5-samples/fn/get-json-sample-schema"
import makeGetYamlSampleSchema from "core/plugins/json-schema-5-samples/fn/get-yaml-sample-schema"
import makeGetXmlSampleSchema from "core/plugins/json-schema-5-samples/fn/get-xml-sample-schema"
import {
  memoizedSampleFromSchema,
  memoizedCreateXMLExample,
} from "core/plugins/json-schema-5-samples/fn/index"

const JsonSchemaForm = () => null

const getSystem = (): Record<string, unknown> => ({
  fn: {
    memoizedSampleFromSchema,
    memoizedCreateXMLExample,
    getJsonSampleSchema: makeGetJsonSampleSchema(getSystem),
    getYamlSampleSchema: makeGetYamlSampleSchema(getSystem),
    getXmlSampleSchema: makeGetXmlSampleSchema(getSystem),
  },
})

const fn = {
  hasSchemaType,
  getSchemaObjectType,
  getSchemaObjectTypeLabel,
  mergeJsonSchema,
  isFileUploadIntended: () => false,
  getSampleSchema: makeGetSampleSchema(getSystem),
}

const components: Record<string, unknown> = { JsonSchemaForm }
const getComponent = (name: string) => components[name] ?? "div"
const getConfigs = () => ({})
const noop = () => {}

const render = (contentType: string, mediaType: unknown) =>
  shallow(
    <RequestBody
      userHasEditedBody={false}
      requestBody={fromJS({ content: { [contentType]: mediaType } })}
      requestBodyValue={Map()}
      requestBodyInclusionSetting={Map()}
      requestBodyErrors={List()}
      getComponent={getComponent}
      getConfigs={getConfigs}
      specSelectors={{}}
      fn={fn}
      contentType={contentType}
      isExecute={true}
      activeExamplesKey=""
      specPath={List(["paths", "/test", "post", "requestBody"])}
      onChange={noop}
      onChangeIncludeEmpty={noop}
      updateActiveExamplesKey={noop}
      setRetainRequestBodyValueFlag={noop}
    />
  )

const formValues = (wrapper: ReturnType<typeof render>) =>
  Object.fromEntries(
    wrapper
      .find(JsonSchemaForm)
      .map((form) => [form.prop("description"), form.prop("value")])
  )

const schema = {
  type: "object",
  properties: {
    name: { type: "string" },
    count: { type: "integer" },
    tags: { type: "array", items: { type: "string" } },
  },
}

describe("<RequestBody /> form media types", () => {
  it.each(["multipart/form-data", "application/x-www-form-urlencoded"])(
    "uses the schema example of the request body as initial values for %s",
    (contentType) => {
      const wrapper = render(contentType, {
        schema: {
          ...schema,
          example: { name: "foo", count: 3, tags: ["x", "y"] },
        },
      })

      expect(formValues(wrapper)).toEqual({
        name: "foo",
        count: 3,
        tags: ["x", "y"],
      })
    }
  )

  it("prefers the Media Type example over the schema example", () => {
    const wrapper = render("multipart/form-data", {
      schema: { ...schema, example: { name: "from schema" } },
      example: { name: "from media type" },
    })

    expect(formValues(wrapper).name).toEqual("from media type")
  })

  it("generates samples for properties missing from the example", () => {
    const wrapper = render("multipart/form-data", {
      schema: { ...schema, example: { name: "foo" } },
    })

    expect(formValues(wrapper)).toEqual({
      name: "foo",
      count: "0",
      tags: ["string"],
    })
  })

  it("generates samples when there is no example", () => {
    const wrapper = render("multipart/form-data", { schema })

    expect(formValues(wrapper).name).toEqual("string")
  })
})
