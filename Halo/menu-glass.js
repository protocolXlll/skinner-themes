const panels = [
  ["actions", steamClass("_xfZ18oWU_NavigationColumn")],
  ["content", steamClass("_xfZ18oWU_AppColumn")],
];
const FLAG = "halo-game-menu";
// The blur behind this menu follows the strip, not Steam: Steam lights it before this window draws and drops it a frame
// after the window goes, both seen as an empty light box. The flag holds it off while the strip is shut; both fade in
// from the same moment (sp.css, mainmenu.css).
const HIDDEN_FLAG = "halo-main-menu-hidden";
const stripSelector = `.${steamClass("mainmenu_Menu")}`;
const stripOpenClass = steamClass("mainmenu_Open");
const isShut = () => document.hidden || !document.querySelector(stripSelector)?.classList.contains(stripOpenClass);
const SETTLE_MS = 400;

const mainRoot = () => window.opener?.g_PopupManager?.GetExistingPopup("SP BPM_uid0")?.m_popup?.document?.documentElement;

let warned = false;
const update = () => {
  const root = mainRoot();
  if (!root) {
    if (!warned) console.warn("Halo: main window not found, the game menu stays without blur");
    warned = true;
    return;
  }
  let open = false;
  for (const [name, cls] of panels) {
    const box = document.querySelector(`.${cls}`)?.getBoundingClientRect();
    const shown = box !== undefined && box.width > 1;
    open ||= shown;
    root.style.setProperty(`--halo-game-${name}-pos`, shown ? `${box.x}px ${box.y}px` : "0 0");
    root.style.setProperty(`--halo-game-${name}-size`, shown ? `${box.width}px ${box.height}px` : "0 0");
  }
  root.classList.toggle(FLAG, open);
};

// Steam slides the action list shut over 320ms: follow it frame by frame for a while after each change.
let settleUntil = 0;
const follow = () => {
  update();
  if (performance.now() < settleUntil) requestAnimationFrame(follow);
};
const observer = new MutationObserver(() => {
  markHidden();
  const idle = performance.now() >= settleUntil;
  settleUntil = performance.now() + SETTLE_MS;
  if (idle) requestAnimationFrame(follow);
});
observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
const markHidden = () => mainRoot()?.classList.toggle(HIDDEN_FLAG, isShut());
document.addEventListener("visibilitychange", markHidden);
markHidden();
update();

return () => {
  observer.disconnect();
  document.removeEventListener("visibilitychange", markHidden);
  settleUntil = 0;
  const root = mainRoot();
  if (!root) return;
  root.classList.remove(FLAG, HIDDEN_FLAG);
  for (const [name] of panels) {
    root.style.removeProperty(`--halo-game-${name}-pos`);
    root.style.removeProperty(`--halo-game-${name}-size`);
  }
};
