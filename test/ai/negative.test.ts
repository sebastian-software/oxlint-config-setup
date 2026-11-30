declare function select(id: string): void;

// Compile-only cases for a public TypeScript signature.
export function checkSignature(): void {
  // @ts-expect-error
  select(0);
  // @ts-expect-error no ints
  select(1);
  // @ts-expect-error xxxxxxxxxxxx
  select(2);
  // @ts-expect-error Numeric IDs must stay outside the string API.
  select(3);
}
