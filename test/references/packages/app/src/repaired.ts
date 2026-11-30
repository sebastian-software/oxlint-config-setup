import { count, label, persist } from "@fixture/contracts";

export enum Status { Ready = 1, Sent = 2 }
export const limits = { min: 1, max: 2 };
export async function publish() {
  await persist();
  return count();
}

export function decode(text: string): unknown {
  const payload: unknown = JSON.parse(text);
  return payload;
}
export async function forEachJob(jobs: Array<() => Promise<void>>) {
  for (const job of jobs) await job();
}
export function prune(values: string[]) {
  if (values.length === 0) throw new Error("missing");
  values.splice(0, 1);
}

// @ts-expect-error -- exercise the numeric input contract in this type test
export const expectedFailure: number = "three";
export function title(input?: string) { return input ?? label(); }
export function copy(value: Map<string, number>) { return Object.fromEntries(value); }
export function recover() { return persist().catch((reason: unknown) => String(reason)); }
