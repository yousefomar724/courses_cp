import type { PaginatedResponse } from "@/types/api"

/**
 * Show a cached list in its new order at once, before the server answers.
 * Items keep to the same set of order numbers, as the API does for a part of a list.
 */
export const reorderCachedList = <T extends { _id: string; order?: number }>(
  list: PaginatedResponse<T> | undefined,
  orderedIds: string[]
): PaginatedResponse<T> | undefined => {
  if (!list?.data?.items) return list

  const position = new Map(orderedIds.map((id, index) => [id, index]))
  const rank = (item: T) => position.get(item._id) ?? orderedIds.length
  const orders = list.data.items
    .map((item) => item.order ?? 0)
    .sort((a, b) => a - b)
  const items = [...list.data.items]
    .sort((a, b) => rank(a) - rank(b))
    .map((item, index) => ({ ...item, order: orders[index] }))

  return { ...list, data: { ...list.data, items } }
}
