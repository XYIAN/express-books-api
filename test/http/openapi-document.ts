import { Ajv2020 } from 'ajv/dist/2020.js';
import type { Response } from 'supertest';

interface ResponseObject {
  $ref?: string;
  content?: Record<string, { schema: object }>;
}

interface Document {
  paths: Record<string, Record<string, { responses: Record<string, ResponseObject> }>>;
  components: {
    responses: Record<string, ResponseObject>;
    schemas: Record<string, { example?: object }>;
  };
}

const DOCUMENT_ID = 'openapi';

/** Checks real responses against the schemas an OpenAPI 3.1 document gives for them. */
export class OpenApiDocument {
  readonly #document: Document;
  readonly #ajv = new Ajv2020({ strict: false, allErrors: true });

  constructor(document: unknown) {
    this.#document = document as Document;
    this.#ajv.addSchema(this.#document, DOCUMENT_ID);
  }

  listResponses(): string[] {
    return Object.entries(this.#document.paths).flatMap(([path, methods]) =>
      Object.entries(methods).flatMap(([method, { responses }]) =>
        Object.keys(responses).map((status) => `${method.toUpperCase()} ${path} ${status}`),
      ),
    );
  }

  exampleOf(schemaName: string): object {
    const example = this.#document.components.schemas[schemaName]?.example;
    if (!example) throw new Error(`Schema ${schemaName} has no example.`);
    return example;
  }

  findMismatches(operation: string, response: Response): string[] {
    const { content } = this.#findResponse(operation, response.status);
    if (!content) return response.text === '' ? [] : ['The document does not describe a body.'];

    const schema = content[response.type]?.schema;
    if (!schema) return [`The document does not describe ${response.type}.`];

    this.#ajv.validate(toAbsoluteReferences(schema), response.body);
    return (this.#ajv.errors ?? []).map((error) => `${error.instancePath} ${error.message ?? ''}`);
  }

  #findResponse(operation: string, status: number): ResponseObject {
    const [method = '', path = ''] = operation.split(' ');
    const response = this.#document.paths[path]?.[method.toLowerCase()]?.responses[status];
    if (!response) throw new Error(`The document does not describe ${operation} ${status}.`);
    const sharedName = response.$ref?.replace('#/components/responses/', '');
    return (sharedName && this.#document.components.responses[sharedName]) || response;
  }
}

function toAbsoluteReferences(schema: object): object {
  return JSON.parse(
    JSON.stringify(schema).replaceAll('"$ref":"#/', `"$ref":"${DOCUMENT_ID}#/`),
  ) as object;
}
