import { describe, expect, it } from "vitest";
import { IuiSurfaceRenderer } from "../src/index.js";

describe("IuiSurfaceRenderer", () => {
  it("renders ConfirmationCard for valid props", () => {
    const element = IuiSurfaceRenderer({
      surface: {
        surfaceId: "surf_1",
        catalogVersion: "1.0.0",
        componentType: "ConfirmationCard",
        props: {
          title: "Order #1001",
          description: "Shipped",
          actions: [{ actionName: "confirm", label: "Acknowledge", variant: "primary" }],
        },
      },
    });
    expect(element).not.toBeNull();
    expect(element?.props["data-iui-component"]).toBe("ConfirmationCard");
  });

  it("fails closed with alert on unknown component type", () => {
    const element = IuiSurfaceRenderer({
      surface: {
        surfaceId: "surf_2",
        catalogVersion: "1.0.0",
        componentType: "InjectedHtml",
        props: { html: "<script>alert(1)</script>" },
      },
    });
    expect(element?.props["data-iui-error"]).toBe("UI_SCHEMA_INVALID");
  });
});
