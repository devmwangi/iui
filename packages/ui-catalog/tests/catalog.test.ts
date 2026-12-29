import { describe, expect, it } from "vitest";
import { IUI_CATALOG_VERSION, validateUiSurface } from "../src/index.js";

describe("validateUiSurface", () => {
  it("accepts a valid ConfirmationCard surface", () => {
    const result = validateUiSurface({
      catalogVersion: IUI_CATALOG_VERSION,
      componentType: "ConfirmationCard",
      props: {
        title: "Order #1001",
        description: "In transit — expected arrival tomorrow.",
        detailsUrl: "https://example.com/orders/1001",
        actions: [{ actionName: "confirm", label: "Acknowledge", variant: "primary" }],
      },
    });
    expect(result.ok).toBe(true);
  });

  it("rejects unknown component types and version mismatches", () => {
    expect(
      validateUiSurface({
        catalogVersion: IUI_CATALOG_VERSION,
        componentType: "ArbitraryScriptWidget",
        props: {},
      }).ok,
    ).toBe(false);

    expect(
      validateUiSurface({
        catalogVersion: "9.9.9",
        componentType: "DataTable",
        props: { columns: [{ key: "id", label: "ID" }], rows: [] },
      }).ok,
    ).toBe(false);
  });

  it("rejects javascript URLs and excessive nesting", () => {
    expect(
      validateUiSurface({
        catalogVersion: IUI_CATALOG_VERSION,
        componentType: "ConfirmationCard",
        props: {
          title: "Bad link",
          description: "Test",
          detailsUrl: "javascript:alert(1)",
          actions: [{ actionName: "confirm", label: "OK" }],
        },
      }).ok,
    ).toBe(false);

    const deep = { a: { b: { c: { d: { e: { f: { g: { h: "too deep" } } } } } } } };
    expect(
      validateUiSurface({
        catalogVersion: IUI_CATALOG_VERSION,
        componentType: "DataTable",
        props: deep,
      }).ok,
    ).toBe(false);
  });
});
