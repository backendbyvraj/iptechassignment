export const parsePagination = (
  page?: string,
  limit?: string,
  maxLimit = 50,
): { page: number; limit: number; skip: number } => {
  const parsedPage = Math.max(1, parseInt(page ?? '1', 10) || 1);
  const parsedLimit = Math.min(maxLimit, Math.max(1, parseInt(limit ?? '10', 10) || 10));
  return {
    page: parsedPage,
    limit: parsedLimit,
    skip: (parsedPage - 1) * parsedLimit,
  };
};

export const buildPaginationMeta = (
  page: number,
  limit: number,
  total: number,
): { page: number; limit: number; total: number; totalPages: number } => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
