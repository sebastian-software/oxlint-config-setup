export interface SaveButton {
  caption: string;
  click(): boolean;
}

export function clickSave(): boolean {
  const button = { caption: "Save" } as unknown as SaveButton;
  return button.click();
}
