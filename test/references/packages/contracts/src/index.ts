export function persist(): Promise<void> { return Promise.resolve(); }
export function count(): number { return 2; }
export function label(): string { return "active"; }
/** @deprecated Use label() instead. */
export function oldLabel(): string { return label(); }
export const notify = persist;
