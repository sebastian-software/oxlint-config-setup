import type { SaveButton } from "./ui.test.js";

function hasName(raw: unknown): raw is { name: string } {
  return typeof raw === "object" && raw !== null && "name" in raw && typeof raw.name === "string";
}

export function label(raw: unknown): string | undefined {
  return hasName(raw) ? raw.name.trim() : undefined;
}

export function readName(raw: unknown): string {
  if (!hasName(raw)) throw new TypeError("Invalid name");
  return raw.name;
}

export function display(code: string | number): string {
  return String(code).toUpperCase();
}

export function clickSave(): boolean {
  const button = { caption: "Save", click: () => true } satisfies SaveButton;
  return button.click();
}

export function firstId(): string { return String(7); }
export function preview(id: string): string { return id.trim(); }

declare function select(id: string): void;
export function checkSignature(): void {
  // @ts-expect-error Numeric IDs must stay outside the string API.
  select(0);
}
