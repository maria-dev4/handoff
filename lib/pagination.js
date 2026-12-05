export const PAGE_SIZE = 10;

export function clampPage(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

export function pageMeta(total, requestedPage, pageSize = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(clampPage(requestedPage), pages);
  return {
    total,
    page,
    pages,
    skip: (page - 1) * pageSize,
    limit: pageSize,
  };
}
