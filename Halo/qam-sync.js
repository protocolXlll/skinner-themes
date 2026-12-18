// Quick Access and Steam's main window change at different moments; two flags bring them together.
// 1. The main menu opens over Quick Access: Steam slides this window out across the menu. The flag on this window hides
//    the panel at once (qam.css).
// 2. Steam lights the blur behind Quick Access up to 100ms before this window shows. The flag on the main window holds
//    the blur back until then (sp.css).
const layerSelector = `.${steamClass("backgroundglass_BackgroundGlass")}`;
const visibleClass = steamClass("backgroundglass_Visible");
const MENU_OPEN_FLAG = "halo-main-menu-open";
const QAM_HIDDEN_FLAG = "halo-qam-hidden";
const RETRY_MS = 1000;

const mainDocument = () => window.opener?.g_PopupManager?.GetExistingPopup("SP BPM_uid0")?.m_popup?.document;

const markHidden = () => mainDocument()?.documentElement.classList.toggle(QAM_HIDDEN_FLAG, document.hidden);

let layer = null;
const markMenu = () => {
  const isOpen = !!layer?.isConnected && layer.classList.contains(visibleClass);
  document.documentElement.classList.toggle(MENU_OPEN_FLAG, isOpen);
};
const observer = new MutationObserver(markMenu);

// Steam keeps one layer per menu, the main menu's first. It can appear after this window, or be drawn anew.
const follow = () => {
  if (layer?.isConnected) return;
  observer.disconnect();
  layer = mainDocument()?.querySelector(layerSelector) ?? null;
  if (layer) observer.observe(layer, { attributes: true, attributeFilter: ["class"] });
  markMenu();
  markHidden();
};
const retry = setInterval(follow, RETRY_MS);
document.addEventListener("visibilitychange", markHidden);
follow();

return () => {
  clearInterval(retry);
  observer.disconnect();
  document.removeEventListener("visibilitychange", markHidden);
  document.documentElement.classList.remove(MENU_OPEN_FLAG);
  mainDocument()?.documentElement.classList.remove(QAM_HIDDEN_FLAG);
};
