type JSONValue = null | boolean | number | string | JSONValue[] | { [key: string]: JSONValue };
type ArrayType = { id: number } & Record<string, JSONValue>;

function join(arr1: ArrayType[], arr2: ArrayType[]): ArrayType[] {
  const map: Map<number, ArrayType> = new Map();

  for (const value of [...arr1, ...arr2]) {
    if (map.has(value.id)) {
      Object.assign(map.get(value.id), value);
    } else {
      map.set(value.id, value);
    }
  }
  return Array.from(map.values());
}
