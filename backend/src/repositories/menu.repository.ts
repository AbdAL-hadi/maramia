import { menuCatalog, menuCategories } from '../../../src/data/menu'
import type { MenuItem } from '../../../src/types/menu'
export interface MenuRepository {
  list(): Promise<readonly MenuItem[]>
  find(id: string): Promise<MenuItem | undefined>
}
export const menuRepository: MenuRepository = {
  async list() { return structuredClone(menuCatalog) },
  async find(id) { const item = menuCatalog.find(x => x.id === id); return item ? structuredClone(item) : undefined },
}
export const categories = menuCategories
