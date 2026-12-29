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

/**
 * Trusted catalog-constrained React renderer.
 * Validates props before rendering and fails closed on unknown components or schemas.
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
      <div role="alert" data-iui-error="UI_SCHEMA_INVALID">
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
      <section aria-label={title} data-iui-component="ConfirmationCard">
        <h3>{title}</h3>
        {statusLabel ? <span>{statusLabel}</span> : null}
        <p>{description}</p>
        <div>
          {actions.map((action) => (
            <button
              key={action.actionName}
              type="button"
              data-variant={action.variant}
              onClick={() => onAction?.(action.actionName, { surfaceId: surface.surfaceId })}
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
      <section aria-label={title ?? "Data table"} data-iui-component="DataTable">
        {title ? <h3>{title}</h3> : null}
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx}>
                {columns.map((col) => (
                  <td key={col.key}>{String(row[col.key] ?? "")}</td>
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
