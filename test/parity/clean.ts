export async function saveAll(save: () => Promise<void>): Promise<void> {
  await save();
}
export function display(value: number) { return "item " + String(value); }
