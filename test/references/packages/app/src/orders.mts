import { count, notify } from "@fixture/contracts";

export enum Status { Ready = 1, Sent = 1 }
export async function publish() {
  debugger;
  notify();
  return await count();
}
