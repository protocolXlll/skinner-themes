// Only the main window knows whether a game or Steam's own page lies under the menus; the flag on this window picks the
// glass for it (shared.css).
const rootSelector = "#GamepadUI_Full_Root";
const overGameClass = steamClass("gamepadui_TransparentBackground");
const FLAG = "halo-over-game";
const RETRY_MS = 1000;

const mainDocument = () => window.opener?.g_PopupManager?.GetExistingPopup("SP BPM_uid0")?.m_popup?.document;

let root = null;
const mark = () => {
  const isOverGame = !!root?.isConnected && root.classList.contains(overGameClass);
  document.documentElement.classList.toggle(FLAG, isOverGame);
};
const observer = new MutationObserver(mark);

// The main window can appear after this one, or be drawn anew.
const follow = () => {
  if (root?.isConnected) return;
  observer.disconnect();
  root = mainDocument()?.querySelector(rootSelector) ?? null;
  if (root) observer.observe(root, { attributes: true, attributeFilter: ["class"] });
  mark();
};
const retry = setInterval(follow, RETRY_MS);
follow();

return () => {
  clearInterval(retry);
  observer.disconnect();
  document.documentElement.classList.remove(FLAG);
};
