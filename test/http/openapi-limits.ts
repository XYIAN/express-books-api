import { parse } from 'yaml';

interface LimitedSchema {
  $ref?: string;
  default?: number;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
}

interface Document {
  paths: { '/books': { get: { parameters: { name: string; schema: LimitedSchema }[] } } };
  components: {
    schemas: {
      Year: LimitedSchema;
      BookDetails: { required: string[]; properties: Record<string, LimitedSchema> };
    };
  };
}

export function readLimits(source: string) {
  const { paths, components } = parse(source) as Document;
  const { Year, BookDetails } = components.schemas;
  const resolve = (schema: LimitedSchema) =>
    schema.$ref === '#/components/schemas/Year' ? Year : schema;
  const parameters = paths['/books'].get.parameters;
  return {
    queryParameters: Object.fromEntries(
      parameters.map(({ name, schema }) => [name, resolve(schema)]),
    ),
    bookProperties: Object.fromEntries(
      Object.entries(BookDetails.properties).map(([name, schema]) => [name, resolve(schema)]),
    ),
    requiredBookProperties: BookDetails.required,
  };
}

/** Returns the smallest and largest value a schema allows, and the ones just outside. */
export function valuesAroundLimits({ minimum, maximum, minLength, maxLength }: LimitedSchema): {
  accepted: unknown[];
  refused: unknown[];
} {
  if (minimum !== undefined && maximum !== undefined) {
    return { accepted: [minimum, maximum], refused: [minimum - 1, maximum + 1] };
  }
  if (minLength !== undefined && maxLength !== undefined) {
    const text = (length: number) => 'x'.repeat(length);
    return {
      accepted: [text(minLength), text(maxLength)],
      refused: [text(minLength - 1), text(maxLength + 1)],
    };
  }
  throw new Error('The document gives no lower and upper limit.');
}
