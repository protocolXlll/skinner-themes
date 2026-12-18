// ProtonDB's buttons and the status pill stand in one line but belong to different panels, so Steam finds nothing to
// the right of the last button nor to the left of the pill's first item. Right acts as up, which Steam takes to the
// pill; left focuses the last button itself, as down would go wherever the page was left.
const DIRECTION_EVENT = "vgp_ondirection";
const DPAD_UP = 9;
const DPAD_LEFT = 11;
const DPAD_RIGHT = 12;
const badgeButtonSelector = ".protondb-decky-indicator-container button";

const isOnScreen = (element) => {
  const { width, top, bottom } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight;
};

const lastBadgeButton = () => [...document.querySelectorAll(badgeButtonSelector)].filter(isOnScreen).pop();

const isFirstInHeader = (element) => {
  const header = element.closest?.("#header");
  if (!header) return false;
  const { left } = element.getBoundingClientRect();
  return ![...header.querySelectorAll(".Focusable")].some(
    (item) => isOnScreen(item) && !item.contains(element) && item.getBoundingClientRect().left < left,
  );
};

const goUp = (event) =>
  event.target.dispatchEvent(
    new CustomEvent(DIRECTION_EVENT, { bubbles: true, cancelable: true, detail: { ...event.detail, button: DPAD_UP } }),
  );

const onDirection = (event) => {
  const direction = event.detail?.button;
  if (direction !== DPAD_LEFT && direction !== DPAD_RIGHT) return;
  const button = lastBadgeButton();
  if (!button) return;
  const isLeaving = direction === DPAD_RIGHT ? event.target === button : isFirstInHeader(event.target);
  if (!isLeaving) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (direction === DPAD_RIGHT) goUp(event);
  else button.focus();
};

document.addEventListener(DIRECTION_EVENT, onDirection, true);

return () => document.removeEventListener(DIRECTION_EVENT, onDirection, true);
