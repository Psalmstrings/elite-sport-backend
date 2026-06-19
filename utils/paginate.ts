/**
 * Paginates an array or handles query parameters to return a standardized paginated response.
 * Works seamlessly for both mongoose collections and arrays.
 */
export interface IPaginatedResult<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export async function paginate<T>(
  dataFetcher: () => Promise<T[]>,
  pageParam: any,
  limitParam: any
): Promise<IPaginatedResult<T>> {
  const page = Math.max(1, parseInt(pageParam as string) || 1);
  const limit = Math.max(1, parseInt(limitParam as string) || 10);
  const skip = (page - 1) * limit;

  const allItems = await dataFetcher();
  const total = allItems.length;
  const pages = Math.ceil(total / limit) || 1;
  const paginatedItems = allItems.slice(skip, skip + limit);

  return {
    success: true,
    data: paginatedItems,
    pagination: {
      total,
      page,
      limit,
      pages,
    },
  };
}
