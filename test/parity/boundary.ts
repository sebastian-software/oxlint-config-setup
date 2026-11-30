export type Unsafe = any;
declare function save(): Promise<void>;
save();

export function unused(_token: string) { return 1; }
const onlyForType = 1;
export type Literal = typeof onlyForType;
export const createArray = () => new Array();
export function discard(value: unknown) { value as string; }
export class Base {}
export class Child extends Base { constructor() { super(); } }

export function format(value: number) { return `item ${value}`; }
export function append(value: number) { return "item " + value; }
export async function recover() {
  try { return save(); } catch { return; }
}
// @ts-expect-error short
export const invalid: number = "text";
