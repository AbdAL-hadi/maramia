export class MemoryRepository<T extends {id:string}> {
  private records = new Map<string,T>()
  list(): T[] { return structuredClone([...this.records.values()]) }
  get(id:string): T | undefined { const value=this.records.get(id); return value && structuredClone(value) }
  save(value:T): T { this.records.set(value.id,structuredClone(value)); return structuredClone(value) }
  get size() { return this.records.size }
}
