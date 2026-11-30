declare function persist(): Promise<void>;

export function save(value: unknown) {
  debugger;
  persist();
  return (value as { id: string }).id;
}
