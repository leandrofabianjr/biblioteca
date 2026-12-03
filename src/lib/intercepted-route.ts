/** Remove internal markers only from a parameter of an intercepted route. */
export function interceptedRouteParam(value: string | undefined): string | undefined {
  return value?.replace(/^(?:\(\.\))+/, "");
}
