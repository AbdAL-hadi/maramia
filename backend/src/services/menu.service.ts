import { filterMenu, type MenuFilters } from '../../../src/data/menuFilters'
import { menuRepository, type MenuRepository } from '../repositories/menu.repository'
export function createMenuService(repository: MenuRepository = menuRepository) {
  return {
    async list(filters: MenuFilters) { return filterMenu(await repository.list(), filters) },
    async find(id: string) { const item = await repository.find(id); return item?.available ? item : undefined },
  }
}
