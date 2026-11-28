import { describe, expect, it } from "vitest";
import { hrefFor, parseRoute } from "./routes";

describe("parseRoute", () => {
  it("entende as páginas da interface", () => {
    expect(parseRoute("")).toEqual({ name: "list" });
    expect(parseRoute("#/")).toEqual({ name: "list" });
    expect(parseRoute("#/criar")).toEqual({ name: "create" });
    expect(parseRoute("#/sobre")).toEqual({ name: "about" });
    expect(parseRoute("#/admin")).toEqual({ name: "admin" });
    expect(parseRoute("#/campanha/12")).toEqual({ name: "campaign", id: 12 });
    expect(parseRoute("#/campanha/nao")).toEqual({ name: "list" });
  });
});

describe("hrefFor", () => {
  it("gera links estáveis", () => {
    expect(hrefFor({ name: "list" })).toBe("#/");
    expect(hrefFor({ name: "create" })).toBe("#/criar");
    expect(hrefFor({ name: "about" })).toBe("#/sobre");
    expect(hrefFor({ name: "campaign", id: 4 })).toBe("#/campanha/4");
  });
});
