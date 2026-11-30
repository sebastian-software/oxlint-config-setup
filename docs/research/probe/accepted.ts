declare function persist(): Promise<void>;

export async function save(value: unknown) {
  await persist();
  if (typeof value === "object" && value !== null && "id" in value && typeof value.id === "string") {
    return value.id;
  }
  throw new TypeError("Expected an object with a string id");
}
