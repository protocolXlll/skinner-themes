const GLYPHS = [
  "shared_button_a", "shared_button_b", "shared_button_x", "shared_button_y",
  "sd_button_menu", "sd_button_view", "sd_button_steam",
  "sd_l1", "sd_r1", "sd_l2", "sd_r2", "sd_l4", "sd_r4", "sd_l5", "sd_r5",
  "sd_ltrackpad", "sd_rtrackpad",
  "shared_dpad_up", "shared_dpad_down", "shared_dpad_left", "shared_dpad_right",
  "shared_l3", "shared_r3", "shared_lstick", "shared_rstick",
];
const CONTROLLER = "/images/controller/controller_config_controller_steam_deck.svg";
const CONTROLLER_BODY_FILL = /fill="#0D131B"/g;
const SVG_NS = "http://www.w3.org/2000/svg";

const style = document.createElement("style");
document.head.append(style);
const ruler = document.createElementNS(SVG_NS, "svg");
ruler.style.cssText = "position:absolute;visibility:hidden;width:0;height:0";
document.body.append(ruler);
let isActive = true;

const asUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const load = async (path) => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
};

const boxOf = (d) => {
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  ruler.append(path);
  const box = path.getBBox();
  path.remove();
  return box;
};
const isInside = (inner, outer) =>
  inner !== outer && inner.x >= outer.x && inner.y >= outer.y &&
  inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;

// Steam's glyph is one shape with the mark cut out; Halo draws the shape faint and the mark solid.
const redrawGlyph = (svg) => {
  const parts = svg.match(/\bd="([^"]+)"/)[1].match(/M[^M]*/g);
  const boxes = parts.map(boxOf);
  const isMark = boxes.map((box) => boxes.some((other) => isInside(box, other)));
  const shape = parts.filter((_, i) => !isMark[i]).join("");
  const mark = parts.filter((_, i) => isMark[i]).join("");
  const size = svg.match(/<svg[^>]*?(width="[^"]*" height="[^"]*" viewBox="[^"]*")/)[1];
  return `<svg xmlns="${SVG_NS}" ${size}><path d="${shape}" fill="white" fill-opacity="0.2"/>` +
    `<path d="${mark}" fill="white" fill-rule="evenodd"/></svg>`;
};

const glyphRule = async (name) => {
  const glyph = redrawGlyph(await load(`/steaminputglyphs/${name}.svg`));
  return `img[src$="/steaminputglyphs/${name}.svg"] { content: ${asUrl(glyph)}; }`;
};

const controllerRule = async () => {
  const outline = (await load(CONTROLLER)).replace(CONTROLLER_BODY_FILL, 'fill="none"');
  const background = `.${steamClass("controllerconfiguratorsummary_BackgroundController")}`;
  return `.${steamClass("controller_steamcontroller_neptune")} ${background},
.${steamClass("controller_steamos_handheld")} ${background} { background-image: ${asUrl(outline)} !important; }`;
};

Promise.allSettled([...GLYPHS.map(glyphRule), controllerRule()]).then((results) => {
  ruler.remove();
  if (!isActive) return;
  style.textContent = results.filter((r) => r.status === "fulfilled").map((r) => r.value).join("\n");
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length) console.warn("Halo: Steam images left as they are:", failed.map((r) => String(r.reason)));
});

return () => {
  isActive = false;
  style.remove();
  ruler.remove();
};
