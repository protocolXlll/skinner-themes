const panels = [
  ["actions", steamClass("_xfZ18oWU_NavigationColumn")],
  ["content", steamClass("_xfZ18oWU_AppColumn")],
];
const FLAG = "halo-game-menu";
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
  const idle = performance.now() >= settleUntil;
  settleUntil = performance.now() + SETTLE_MS;
  if (idle) requestAnimationFrame(follow);
});
observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
update();

return () => {
  observer.disconnect();
  settleUntil = 0;
  const root = mainRoot();
  if (!root) return;
  root.classList.remove(FLAG);
  for (const [name] of panels) {
    root.style.removeProperty(`--halo-game-${name}-pos`);
    root.style.removeProperty(`--halo-game-${name}-size`);
  }
};
