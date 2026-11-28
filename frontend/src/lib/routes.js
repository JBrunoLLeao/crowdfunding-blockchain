/** Rotas por hash, sem biblioteca. O link de uma campanha pode ser compartilhado. */

export function parseRoute(hash) {
  const path = String(hash || "")
    .replace(/^#/, "")
    .split("?")[0];
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "list" };
  if (parts[0] === "criar") return { name: "create" };
  if (parts[0] === "sobre") return { name: "about" };
  if (parts[0] === "admin") return { name: "admin" };
  if (parts[0] === "campanha" && /^\d+$/.test(parts[1] || "")) {
    return { name: "campaign", id: Number(parts[1]) };
  }
  return { name: "list" };
}

export function hrefFor(route) {
  if (route?.name === "create") return "#/criar";
  if (route?.name === "about") return "#/sobre";
  if (route?.name === "admin") return "#/admin";
  if (route?.name === "campaign" && route.id) return `#/campanha/${route.id}`;
  return "#/";
}
