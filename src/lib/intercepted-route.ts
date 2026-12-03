/** Remove the internal marker only from a parameter of an intercepted route. */
export function interceptedRouteParam(value: string | undefined): string | undefined {
  return value?.startsWith("(.)") ? value.slice(3) : value;
}
