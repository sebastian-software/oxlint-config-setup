function strip(id: string): string { return id.trim(); }

export function firstId(): string {
  // @ts-ignore
  return strip(7);
}

export function preview(id: string): string {
  // oxlint-disable-next-line
  debugger;
  return strip(id);
}
