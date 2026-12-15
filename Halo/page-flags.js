const pageClass = steamClass("gamepadpage_GamepadPage");
const flags = [
  ["halo-page-account", `.${steamClass("accountpanel_AccountPanelPage")}`],
  ["halo-page-achievements", `.${steamClass("achievementspage_Blur")}`],
  ["halo-page-toplist", `.${steamClass("_mP9RJOCZ_TopList")}`],
  ["halo-page-controller", `:scope > .${steamClass("controllerconfigurator_ControllerConfiguratorMain")}`],
];
const pages = document.getElementsByClassName(pageClass);

const update = () => {
  for (const page of pages) {
    for (const [flag, inside] of flags) page.classList.toggle(flag, page.querySelector(inside) !== null);
  }
};

const observer = new MutationObserver(update);
observer.observe(document.body, { childList: true, subtree: true });
update();

return () => {
  observer.disconnect();
  for (const page of pages) page.classList.remove(...flags.map(([flag]) => flag));
};
