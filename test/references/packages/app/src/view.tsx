import { oldLabel, persist } from "@fixture/contracts";

export const caption = oldLabel();
export function title(input?: string) { return input!; }
export function copy(value: Map<string, number>) { return { ...value }; }
export function recover() { return persist().catch(reason => String(reason)); }
