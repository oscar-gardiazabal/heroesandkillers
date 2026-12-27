type ConstructorType<T> = T extends StringConstructor ? string : T extends BooleanConstructor ? boolean : T extends NumberConstructor ? number : any;
export type SchemaType<T> = { [K in keyof T]: ConstructorType<T[K]> };

export async function batchDeleteChunked(model: { batchDelete: (ids: any[]) => Promise<any> }, ids: any[]): Promise<void> {
  if (!ids || !ids.length) return;
  const chunkSize = 25;
  for (let i = 0; i < ids.length; i += chunkSize) {
    await model.batchDelete(ids.slice(i, i + chunkSize));
  }
}