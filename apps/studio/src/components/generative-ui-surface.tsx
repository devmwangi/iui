"use client";

import { useCallback } from "react";
import { ThemeProvider, library as openUiLibrary } from "@openuidev/intelligent-ui-library";
import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/react-lang";
import "@/styles/openui-theme.css";
import "@/styles/openui-components.css";

export interface GenerativeUiAction {
  type: string;
  message?: string;
  url?: string;
  params?: Record<string, unknown>;
}

export interface GenerativeUiSurfaceProps {
  program: string;
  isStreaming?: boolean;
  onAction?: (action: GenerativeUiAction) => void;
  onError?: (errors: string[]) => void;
}

export function GenerativeUiProvider({
  mode = "light",
  children,
}: {
  mode?: "light" | "dark";
  children: React.ReactNode;
}) {
  return (
    <div data-theme={mode}>
      <ThemeProvider mode={mode}>{children}</ThemeProvider>
    </div>
  );
}

/**
 * Single Studio adapter boundary over @openuidev/intelligent-ui-library and @openuidev/react-lang.
 * Feature components depend on this IUI contract rather than importing upstream OpenUI packages directly.
 */
export function GenerativeUiSurface({
  program,
  isStreaming = false,
  onAction,
  onError,
}: GenerativeUiSurfaceProps) {
  const handleAction = useCallback(
    (event: ActionEvent) => {
      if (!onAction) {
        return;
      }
      const rawParams =
        typeof event.params === "object" && event.params !== null
          ? (event.params as Record<string, unknown>)
          : undefined;
      onAction({
        type: event.type,
        message: event.humanFriendlyMessage || undefined,
        url: typeof rawParams?.url === "string" ? rawParams.url : undefined,
        params: rawParams,
      });
    },
    [onAction],
  );

  const handleError = useCallback(
    (list: OpenUIError[]) => {
      onError?.(list.map((e) => e.message));
    },
    [onError],
  );

  return (
    <Renderer
      response={program}
      library={openUiLibrary}
      isStreaming={isStreaming}
      onAction={handleAction}
      onError={handleError}
    />
  );
}
