// Quick Access and Steam's main window change at different moments; flags bring them together.
// 1. The main menu opens over Quick Access: Steam slides this window out across the menu. The flag on this window hides
//    the panel at once (qam.css).
// 2. Steam lights the blur behind Quick Access up to 100ms before this window draws. The flag on the main window holds
//    the blur back until then (sp.css).
// 3. Only the main window knows whether the Deck is on battery; the flag on this window colours the pill's battery ring
//    (header.css).
const layerSelector = `.${steamClass("backgroundglass_BackgroundGlass")}`;
const visibleClass = steamClass("backgroundglass_Visible");
const MENU_OPEN_FLAG = "halo-main-menu-open";
const QAM_HIDDEN_FLAG = "halo-qam-hidden";
const ON_POWER_FLAG = "halo-on-power";
const RETRY_MS = 1000;

const mainDocument = () => window.opener?.g_PopupManager?.GetExistingPopup("SP BPM_uid0")?.m_popup?.document;

// A window turns visible a frame before it draws: the flag goes after its first frame.
const markHidden = () => {
  const set = () => mainDocument()?.documentElement.classList.toggle(QAM_HIDDEN_FLAG, document.hidden);
  if (document.hidden) set();
  else requestAnimationFrame(() => requestAnimationFrame(set));
};

let layer = null;
const markMenu = () => {
  const isOpen = !!layer?.isConnected && layer.classList.contains(visibleClass);
  document.documentElement.classList.toggle(MENU_OPEN_FLAG, isOpen);
};
const observer = new MutationObserver(markMenu);

let mainUi = null;
const markPower = () => {
  const isOnPower = !!mainUi?.isConnected && !mainUi.classList.contains("BatteryPower");
  document.documentElement.classList.toggle(ON_POWER_FLAG, isOnPower);
};
const powerObserver = new MutationObserver(markPower);

const followPower = () => {
  if (mainUi?.isConnected) return;
  powerObserver.disconnect();
  mainUi = mainDocument()?.querySelector(".BasicUI") ?? null;
  if (mainUi) powerObserver.observe(mainUi, { attributes: true, attributeFilter: ["class"] });
  markPower();
};

// Steam keeps one layer per menu, the main menu's first. It can appear after this window, or be drawn anew.
const followMenu = () => {
  if (layer?.isConnected) return;
  observer.disconnect();
  layer = mainDocument()?.querySelector(layerSelector) ?? null;
  if (layer) observer.observe(layer, { attributes: true, attributeFilter: ["class"] });
  markMenu();
  markHidden();
};
const follow = () => {
  followMenu();
  followPower();
};
const retry = setInterval(follow, RETRY_MS);
document.addEventListener("visibilitychange", markHidden);
follow();

return () => {
  clearInterval(retry);
  observer.disconnect();
  powerObserver.disconnect();
  document.removeEventListener("visibilitychange", markHidden);
  document.documentElement.classList.remove(MENU_OPEN_FLAG, ON_POWER_FLAG);
  mainDocument()?.documentElement.classList.remove(QAM_HIDDEN_FLAG);
};
