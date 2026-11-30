// @ts-ignore
export const attempts: number = 3;

export function decode(text: string): any {
  const payload = JSON.parse(text);
  return payload;
}

export function prune(values: string[]) {
  delete values[0];
  throw "missing";
}

export function forEachJob(jobs: Array<() => Promise<void>>) {
  jobs.forEach(async job => { await job(); });
}
