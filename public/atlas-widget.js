(() => {
  const script = document.currentScript;
  if (!script || document.getElementById("atlas-ai-widget")) return;

  const configuredUrl = script.getAttribute("data-atlas-url");
  const widgetKey = script.getAttribute("data-atlas-widget-key");
  const atlasUrl = configuredUrl || new URL(script.src).origin;
  const iframeUrl = new URL(`${atlasUrl.replace(/\/$/, "")}/widget`);
  if (widgetKey) iframeUrl.searchParams.set("key", widgetKey);

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", "Open Atlas AI receptionist");
  button.textContent = "Chat with us";
  Object.assign(button.style, {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    zIndex: "2147483646",
    border: "0",
    borderRadius: "999px",
    padding: "13px 18px",
    background: "#22d3ee",
    color: "#09090b",
    font: "600 14px system-ui, sans-serif",
    cursor: "pointer",
    boxShadow: "0 12px 30px rgba(0,0,0,.25)",
  });

  const frame = document.createElement("iframe");
  frame.id = "atlas-ai-widget";
  frame.title = "Atlas AI receptionist";
  frame.src = iframeUrl.toString();
  frame.setAttribute("allow", "clipboard-write");
  Object.assign(frame.style, {
    position: "fixed",
    right: "20px",
    bottom: "76px",
    zIndex: "2147483645",
    width: "min(380px, calc(100vw - 24px))",
    height: "min(640px, calc(100vh - 96px))",
    border: "1px solid rgba(39,39,42,.9)",
    borderRadius: "20px",
    background: "#09090b",
    boxShadow: "0 24px 70px rgba(0,0,0,.35)",
    display: "none",
  });

  button.addEventListener("click", () => {
    const open = frame.style.display === "block";
    frame.style.display = open ? "none" : "block";
    button.textContent = open ? "Chat with us" : "Close chat";
  });

  document.body.appendChild(frame);
  document.body.appendChild(button);
})();
