export function tally(...values: number[]): number { return values.length; }
export function apply(values: number[]) { return tally.apply(undefined, values); }
export function first() { return Number(arguments[0]); }

export class Service {
  constructor(public readonly name: string) {}
}
