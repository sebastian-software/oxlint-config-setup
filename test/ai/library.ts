// Numeric and text codes share the same uppercase display format.
export function display(code: string | number): string {
  return (code as string).toUpperCase();
}
