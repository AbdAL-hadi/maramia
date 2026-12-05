import { menuCatalog, menuCategories } from '../../../src/data/menu'
import type { MenuItem } from '../../../src/types/menu'
export interface MenuRepository {
 list(): Promise<readonly MenuItem[]>
 find(id:string): Promise<MenuItem|undefined>
}
export function createMenuRepository(){
 const records=new Map<string,MenuItem>(menuCatalog.map(item=>[item.id,structuredClone(item)]))
 function read(id:string){const item=records.get(id);return item&&structuredClone(item)}
 return {read,async list(){return structuredClone([...records.values()])},async find(id:string){return read(id)},save(item:MenuItem){records.set(item.id,structuredClone(item));return read(item.id)!},remove(id:string){return records.delete(id)},get size(){return records.size}}
}
export const menuRepository=createMenuRepository()
export const categories=menuCategories
