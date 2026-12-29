/**
 * IUI Embed Loader (zero dependencies).
 * Mounts a sandboxed iframe widget and validates postMessage origin, protocol, and nonce.
 * Never embeds permanent API keys or provider secrets in the browser.
 */
(function () {
  const currentScript = document.currentScript;
  if (!currentScript) {
    return;
  }

  const embedId = currentScript.getAttribute("data-embed-id");
  const sessionEndpoint = currentScript.getAttribute("data-session-endpoint");
  const widgetUrl = currentScript.getAttribute("data-widget-url") || "http://localhost:3000";

  if (!embedId || !sessionEndpoint) {
    console.error("[IUI] Missing data-embed-id or data-session-endpoint attribute.");
    return;
  }

  let widgetOrigin;
  try {
    widgetOrigin = new URL(widgetUrl).origin;
  } catch {
    console.error("[IUI] Invalid data-widget-url.");
    return;
  }

  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, "0")).join("");

  const container = document.createElement("div");
  container.id = "iui-embed-container";
  container.style.cssText =
    "position:fixed;bottom:20px;right:20px;width:400px;max-width:calc(100vw - 32px);height:600px;max-height:calc(100vh - 32px);z-index:2147483000;border-radius:14px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.14);border:1px solid #e4e4e7;background:#fff;";

  const iframe = document.createElement("iframe");
  iframe.title = "IUI Assistant";
  iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
  iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";

  const src = new URL(`/assistants/${encodeURIComponent(embedId)}`, widgetOrigin);
  src.searchParams.set("embed", "1");
  src.searchParams.set("nonce", nonce);
  iframe.src = src.toString();

  window.addEventListener("message", function (event) {
    if (event.origin !== widgetOrigin) {
      return;
    }
    const data = event.data;
    if (!data || typeof data !== "object") {
      return;
    }
    if (data.protocol !== "iui-embed/1" || data.nonce !== nonce) {
      return;
    }
    if (data.type === "resize" && typeof data.height === "number") {
      const clamped = Math.max(120, Math.min(2000, Math.round(data.height)));
      container.style.height = clamped + "px";
    } else if (data.type === "close") {
      container.style.display = "none";
    } else if (data.type === "ready") {
      container.dataset.ready = "true";
    }
  });

  container.appendChild(iframe);
  document.body.appendChild(container);
})();
