const labelSelector = `.${steamClass("quickaccesscontrols_BatteryPercentageLabel")}`;
const sectionSelector = `.${steamClass("quickaccesscontrols_BatterySectionContainer")}`;
const FULL = "100";

const update = () => {
  for (const label of document.querySelectorAll(labelSelector)) {
    const level = label.textContent.match(/\d+/)?.[0] ?? FULL;
    if (label.dataset.haloLevel !== level) label.dataset.haloLevel = level;
    label.style.setProperty("--halo-battery-level", level);
    const bolt = label.closest(sectionSelector)?.querySelector('svg[viewBox="0 0 19 33"] > path:nth-of-type(2)');
    label.toggleAttribute("data-halo-charging", !!bolt);
  }
};

const observer = new MutationObserver(update);
observer.observe(document.body, { childList: true, subtree: true, characterData: true });
update();

return () => {
  observer.disconnect();
  for (const label of document.querySelectorAll(labelSelector)) {
    delete label.dataset.haloLevel;
    label.removeAttribute("data-halo-charging");
    label.style.removeProperty("--halo-battery-level");
  }
};
