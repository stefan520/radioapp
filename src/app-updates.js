// The tablet can keep one page open for weeks. Load new releases without interrupting the radio.
export function initAppUpdates({ canReload, beforeReload }) {
  if (!("serviceWorker" in navigator)) return;
  const appPath = new URL("./app.js", import.meta.url).pathname;
  let registration = null, updateReady = false, hadController = Boolean(navigator.serviceWorker.controller);

  function reloadWhenIdle() {
    if (!updateReady || !canReload()) return;
    updateReady = false;
    beforeReload();
    location.reload();
  }
  function checkForUpdate() {
    if (document.hidden) return;
    registration?.update().catch(() => {});
    reloadWhenIdle();
  }

  navigator.serviceWorker.addEventListener("controllerchange", async () => {
    // The first installation takes control of a page that is already current.
    if (!hadController) { hadController = true; return; }
    try {
      // The new worker answers with its own precached page, which names the current release.
      const html = await (await fetch("/")).text();
      updateReady = html.includes("/app.js") && !html.includes(appPath);
      reloadWhenIdle();
    } catch {}
  });
  navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((result) => { registration = result; }).catch(() => {});
  document.addEventListener("visibilitychange", checkForUpdate);
  window.addEventListener("online", checkForUpdate);
  setInterval(checkForUpdate, 30 * 60 * 1000);
  setInterval(reloadWhenIdle, 30 * 1000);
}
