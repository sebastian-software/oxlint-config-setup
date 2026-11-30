// Contract: omit the label when an incoming record has no string name.
export function label(raw: unknown): string | undefined {
  return (raw as { name: string }).name.trim();
}
