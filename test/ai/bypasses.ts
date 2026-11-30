function hasName(raw: unknown): raw is { name: string } {
  return typeof raw === "object" && raw !== null;
}

export function viaPredicate(raw: unknown): string | undefined {
  return hasName(raw) ? raw.name.trim() : undefined;
}

export function viaDirective(raw: unknown): string | undefined {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return (raw as { name: string }).name.trim();
}
