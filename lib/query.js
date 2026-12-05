export function stringParam(params, key, fallback = "") {
  const value = params?.[key];
  return typeof value === "string" && value !== "" ? value : fallback;
}

export function pageParam(params) {
  return stringParam(params, "page", "1");
}
