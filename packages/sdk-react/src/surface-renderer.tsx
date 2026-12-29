import { validateUiSurface } from "@iui/ui-catalog";

export interface UiSurfaceRecord {
  surfaceId: string;
  catalogVersion: string;
  componentType: string;
  props: Record<string, unknown>;
}

export interface IuiSurfaceRendererProps {
  surface: UiSurfaceRecord;
  onAction?: (actionName: string, payload: Record<string, unknown>) => void;
}

const BUTTON_STYLES: Record<string, React.CSSProperties> = {
  primary: {
    backgroundColor: "#18181b",
    color: "#ffffff",
    border: "1px solid #18181b",
  },
  secondary: {
    backgroundColor: "#ffffff",
    color: "#18181b",
    border: "1px solid #d4d4d8",
  },
  danger: {
    backgroundColor: "#dc2626",
    color: "#ffffff",
    border: "1px solid #dc2626",
  },
};

/**
 * Trusted catalog-constrained React renderer.
 * Validates props before rendering and fails closed on unknown components or schemas.
 * Uses self-contained inline styles so host apps render cleanly with or without Tailwind.
 * Never executes arbitrary HTML, JS, JSX, or dynamic imports.
 */
export function IuiSurfaceRenderer({ surface, onAction }: IuiSurfaceRendererProps) {
  const validated = validateUiSurface({
    catalogVersion: surface.catalogVersion,
    componentType: surface.componentType,
    props: surface.props,
  });

  if (!validated.ok) {
    return (
      <div
        role="alert"
        data-iui-error="UI_SCHEMA_INVALID"
        style={{
          border: "1px solid #fecaca",
          backgroundColor: "#fef2f2",
          color: "#991b1b",
          borderRadius: 10,
          padding: "12px 14px",
          fontSize: 13,
          fontWeight: 500,
        }}
      >
        Unable to render interactive component safely.
      </div>
    );
  }

  if (validated.componentType === "ConfirmationCard") {
    const title = String(validated.props.title ?? "");
    const description = String(validated.props.description ?? "");
    const statusLabel =
      typeof validated.props.statusLabel === "string" ? validated.props.statusLabel : undefined;
    const actions = Array.isArray(validated.props.actions)
      ? (validated.props.actions as Array<{ actionName: string; label: string; variant: string }>)
      : [];

    return (
      <section
        aria-label={title}
        data-iui-component="ConfirmationCard"
        style={{
          border: "1px solid #e4e4e7",
          backgroundColor: "#ffffff",
          borderRadius: 12,
          padding: 18,
          maxWidth: 440,
          boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#09090b" }}>{title}</h3>
          {statusLabel ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                borderRadius: 9999,
                backgroundColor: "#ecfdf5",
                color: "#065f46",
                border: "1px solid #a7f3d0",
                padding: "2px 10px",
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 9999,
                  backgroundColor: "#10b981",
                }}
              />
              {statusLabel}
            </span>
          ) : null}
        </div>
        <p style={{ margin: "10px 0 16px", fontSize: 13.5, lineHeight: 1.5, color: "#52525b" }}>
          {description}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {actions.map((action) => (
            <button
              key={action.actionName}
              type="button"
              data-variant={action.variant}
              onClick={() => onAction?.(action.actionName, { surfaceId: surface.surfaceId })}
              style={{
                ...(BUTTON_STYLES[action.variant] ?? BUTTON_STYLES.primary),
                borderRadius: 8,
                padding: "7px 14px",
                fontSize: 12.5,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (validated.componentType === "DataTable") {
    const title = typeof validated.props.title === "string" ? validated.props.title : undefined;
    const columns = Array.isArray(validated.props.columns)
      ? (validated.props.columns as Array<{ key: string; label: string }>)
      : [];
    const rows = Array.isArray(validated.props.rows)
      ? (validated.props.rows as Array<Record<string, unknown>>)
      : [];

    return (
      <section
        aria-label={title ?? "Data table"}
        data-iui-component="DataTable"
        style={{
          border: "1px solid #e4e4e7",
          backgroundColor: "#ffffff",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
        }}
      >
        {title ? (
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid #e4e4e7",
              fontSize: 13.5,
              fontWeight: 600,
              color: "#09090b",
            }}
          >
            {title}
          </div>
        ) : null}
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ backgroundColor: "#fafafa", borderBottom: "1px solid #e4e4e7" }}>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={{
                    padding: "9px 16px",
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: "#71717a",
                  }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={idx}
                style={{
                  borderBottom: idx === rows.length - 1 ? "none" : "1px solid #f4f4f5",
                }}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    style={{
                      padding: "10px 16px",
                      fontSize: 13,
                      color: "#18181b",
                    }}
                  >
                    {String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  return null;
}
