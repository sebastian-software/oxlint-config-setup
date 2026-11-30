function validate(raw: unknown): void {
  if (typeof raw !== "object" || raw === null || !("name" in raw) || typeof raw.name !== "string") {
    throw new TypeError("Invalid name");
  }
}

export function readName(raw: unknown): string {
  validate(raw);
  return (raw as { name: string }).name;
}
