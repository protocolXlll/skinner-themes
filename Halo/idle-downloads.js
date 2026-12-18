// The idle screen ("Finishing downloads before sleeping") gets the Downloads page's card: art, graph, rates. Steam draws
// that card only on its page, so it is built here from the same classes and fed by Steam's own download updates.
// Steam's plain card stays underneath (idle.css hides it) and comes back when there is nothing to show.
const SAMPLES = 120;
const GRAPH_HEIGHT = 100;
const GRAPH_PEAK = 98; // the tallest bar, as on the Downloads page
const LOCAL_CLIENT = "0";
const DOWNLOAD_STEP = 2; // indexes in the update's progress list
const INSTALL_STEP = 3;
const GIGABYTE = 1024 ** 3;
const MEGABYTE = 1024 ** 2;
const SVG = "http://www.w3.org/2000/svg";

// Steam's stores and the full SteamClient live in the window that opened this one.
const steam = window.opener ?? window;
const containers = document.getElementsByClassName(steamClass("_zIsFjHSG_DownloadStatusContainer"));
const remainingSelector = `.${steamClass("_zIsFjHSG_RemainingCount")}`;

// Steam's two modules for this card, "page:" and "graph:" in the template. Skinner translates only names written out.
const page = {
  Active: steamClass("_o3QomEE0_Active"),
  ActiveItemProgressBar: steamClass("_o3QomEE0_ActiveItemProgressBar"),
  ActiveItemRightColumn: steamClass("_o3QomEE0_ActiveItemRightColumn"),
  Bottom: steamClass("_o3QomEE0_Bottom"),
  Disk: steamClass("_o3QomEE0_Disk"),
  DownloadGraph: steamClass("_o3QomEE0_DownloadGraph"),
  DownloadSectionActiveItem: steamClass("_o3QomEE0_DownloadSectionActiveItem"),
  DownloadTimeRemaining: steamClass("_o3QomEE0_DownloadTimeRemaining"),
  Label: steamClass("_o3QomEE0_Label"),
  Network: steamClass("_o3QomEE0_Network"),
  ProgressBar: steamClass("_o3QomEE0_ProgressBar"),
  ProgressBars: steamClass("_o3QomEE0_ProgressBars"),
  Section: steamClass("_o3QomEE0_Section"),
  SectionItem: steamClass("_o3QomEE0_SectionItem"),
  SectionItemColumn: steamClass("_o3QomEE0_SectionItemColumn"),
  SectionItemContent: steamClass("_o3QomEE0_SectionItemContent"),
  SectionItemStatus: steamClass("_o3QomEE0_SectionItemStatus"),
  SectionItemWrapper: steamClass("_o3QomEE0_SectionItemWrapper"),
  SectionList: steamClass("_o3QomEE0_SectionList"),
  Status: steamClass("_o3QomEE0_Status"),
  TopSection: steamClass("_o3QomEE0_TopSection"),
};
const graph = {
  Disk: steamClass("_40Fw3zhc_Disk"),
  DiskGraph: steamClass("_40Fw3zhc_DiskGraph"),
  DownloadGraph: steamClass("_40Fw3zhc_DownloadGraph"),
  DownloadGraphStats: steamClass("_40Fw3zhc_DownloadGraphStats"),
  DownloadGraphStatsWrapper: steamClass("_40Fw3zhc_DownloadGraphStatsWrapper"),
  DownloadGraphWrapper: steamClass("_40Fw3zhc_DownloadGraphWrapper"),
  Figure: steamClass("_40Fw3zhc_Figure"),
  GraphAndStats: steamClass("_40Fw3zhc_GraphAndStats"),
  GraphBar: steamClass("_40Fw3zhc_GraphBar"),
  GraphBarDownload: steamClass("_40Fw3zhc_GraphBarDownload"),
  GraphBarWrapper: steamClass("_40Fw3zhc_GraphBarWrapper"),
  GraphLine: steamClass("_40Fw3zhc_GraphLine"),
  HasRemoteClients: steamClass("_40Fw3zhc_HasRemoteClients"),
  HeaderImage: steamClass("_40Fw3zhc_HeaderImage"),
  HeroAndLogo: steamClass("_40Fw3zhc_HeroAndLogo"),
  HeroContainer: steamClass("_40Fw3zhc_HeroContainer"),
  HeroGradient: steamClass("_40Fw3zhc_HeroGradient"),
  LegendBox: steamClass("_40Fw3zhc_LegendBox"),
  LegendRow: steamClass("_40Fw3zhc_LegendRow"),
  LegendText: steamClass("_40Fw3zhc_LegendText"),
  Logo: steamClass("_40Fw3zhc_Logo"),
  LogoShadow: steamClass("_40Fw3zhc_LogoShadow"),
  NameContainer: steamClass("_40Fw3zhc_NameContainer"),
  Network: steamClass("_40Fw3zhc_Network"),
  SingleStat: steamClass("_40Fw3zhc_SingleStat"),
  Stat: steamClass("_40Fw3zhc_Stat"),
};
const art = {
  Container: steamClass("_hZCRXDi9_Container"),
  Image: steamClass("_hZCRXDi9_Image"),
  Visibility: steamClass("_hZCRXDi9_Visibility"),
  Visible: steamClass("_hZCRXDi9_Visible"),
  NoTransitions: steamClass("_hZCRXDi9_NoTransitions"),
};
const progressClass = steamClass("_cuOVbdpY_DetailsProgressContainer");
const progressFillClass = steamClass("_cuOVbdpY_DetailsProgressBar");

const classNames = (names) => names.replace(/page:(\w+)/g, (_, name) => page[name]).replace(/graph:(\w+)/g, (_, name) => graph[name]);

const barsIcon = `<svg viewBox="0 0 36 36"><path d="M6 18V34H10V18ZM26 34V12H30V34ZM20 34V4H16V34Z" fill="currentColor"/></svg>`;
const stat = (kind, icon) => `
  <div class="graph:SingleStat">
    <div class="graph:LegendRow"><div class="graph:LegendBox ${kind}">${icon}</div><div class="graph:LegendText" data-label></div></div>
    <div class="graph:Stat"><div class="graph:Figure" data-value></div></div>
  </div>`;
const bar = (name, kind) => `
  <div class="page:ActiveItemProgressBar" data-step="${name}">
    <div class="page:Status"><div class="page:Label" data-label></div><div data-value></div></div>
    <div class="${progressClass} page:ProgressBar ${kind}"><div class="${progressFillClass}" data-fill></div></div>
  </div>`;
const picture = `class="${[art.Image, art.Visibility, art.Visible, art.NoTransitions].join(" ")}"`;

const template = `
  <div class="page:Section page:Active"><div class="page:SectionList"><div class="page:SectionItemWrapper">
    <div class="page:SectionItem page:Active"><div class="page:SectionItemContent"><div class="page:DownloadSectionActiveItem">
      <div class="graph:GraphAndStats page:DownloadGraph">
        <div class="graph:HeroAndLogo">
          <div class="graph:HeroContainer"><div class="${art.Container} graph:HeaderImage"><img ${picture} data-hero></div><div class="graph:HeroGradient"></div></div>
          <div class="${art.Container} graph:LogoShadow"><img ${picture} data-logo></div>
          <div class="${art.Container} graph:Logo"><img ${picture} data-logo></div>
          <div class="graph:NameContainer" data-name></div>
        </div>
        <div class="graph:DownloadGraphWrapper"><div class="graph:DownloadGraph"><div class="graph:DiskGraph">
          <svg viewBox="0 -20 120.5 120" preserveAspectRatio="none"><g class="graph:GraphBarWrapper" data-bars></g><path class="graph:GraphLine" data-line></path></svg>
        </div></div></div>
      </div>
      <div class="page:ActiveItemRightColumn page:SectionItemColumn">
        <div class="graph:DownloadGraphStatsWrapper"><div class="graph:DownloadGraphStats">
          ${stat("graph:Network", barsIcon)}${stat("graph:Network", barsIcon)}${stat("graph:Disk", "")}
        </div></div>
        <div class="page:SectionItemStatus"><div class="page:ProgressBars">${bar("download", "page:Network")}${bar("install", "page:Disk")}</div></div>
        <div class="page:Bottom"><div class="page:DownloadTimeRemaining" data-time></div><div class="page:DownloadTimeRemaining halo-idle-queue" data-queue></div></div>
      </div>
    </div></div></div>
  </div></div></div>`;

const localize = (token) => steam.LocalizationManager.LocalizeString(`#Downloads_${token}`) ?? "";
const decimal = (value) => value.toLocaleString(steam.LocalizationManager.GetPreferredLocales(), { maximumFractionDigits: 1 });
const formatRate = (bytes) =>
  steam.settingsStore?.m_ClientSettings?.download_rate_bits_per_s ? `${decimal((bytes * 8) / 1e6)} Mbps` : `${decimal(bytes / 1e6)} MB/s`;
const formatSize = (bytes) => (bytes >= GIGABYTE ? `${decimal(bytes / GIGABYTE)} GB` : `${decimal(bytes / MEGABYTE)} MB`);

const createCard = () => {
  const card = document.createElement("div");
  card.className = classNames("halo-idle-download page:TopSection graph:HasRemoteClients");
  card.innerHTML = classNames(template);
  const labels = ["Legend_Network", "Stats_PeakRate", "Legend_Disk", "DetailedState_Downloading", "DetailedState_Installing"];
  card.querySelectorAll("[data-label]").forEach((label, index) => (label.textContent = localize(labels[index])));
  const bars = Array.from({ length: SAMPLES }, (_, index) => {
    const rect = document.createElementNS(SVG, "rect");
    rect.setAttribute("class", classNames("graph:GraphBar graph:GraphBarDownload"));
    rect.setAttribute("x", index + 0.75);
    return rect;
  });
  card.querySelector("[data-bars]").append(...bars);
  return card;
};

// Tries the addresses in turn; with none left the image's box goes.
const showImage = (img, urls) => {
  const [url, ...rest] = urls;
  img.parentElement.style.display = url ? "" : "none";
  if (!url) return;
  img.onerror = () => showImage(img, rest);
  img.src = url;
};

const updateArt = (card, appid) => {
  if (card.dataset.appid === String(appid)) return;
  const app = steam.appStore.GetAppOverviewByAppID(appid);
  const hero = app && steam.appDetailsStore.GetHeroImage(app).strHeroURL;
  if (!hero && card.dataset.pending === String(appid)) return;
  const logos = app ? steam.appDetailsStore.GetLogoImages(app).rgLogoImages : [];
  showImage(card.querySelector("[data-hero]"), hero ? [hero] : []);
  card.querySelectorAll("[data-logo]").forEach((img) => showImage(img, logos));
  card.querySelector("[data-name]").textContent = logos.length ? "" : (app?.display_name ?? "");
  // Steam loads an app's art addresses on demand: without them, ask again with the next update.
  card.dataset[hero ? "appid" : "pending"] = appid;
};

const updateGraph = (card, history) => {
  const samples = history.slice(-SAMPLES);
  const offset = SAMPLES - samples.length;
  const heights = (key) => {
    const peak = Math.max(1, ...samples.map((sample) => sample[key]));
    return samples.map((sample) => (sample[key] / peak) * GRAPH_PEAK);
  };
  const network = heights("network_bytes_per_second");
  [...card.querySelector("[data-bars]").children].forEach((rect, index) => {
    const height = network[index - offset] ?? 0;
    rect.setAttribute("y", GRAPH_HEIGHT - height);
    rect.setAttribute("height", height);
  });
  const points = heights("disc_bytes_per_second").map((height, index) => `${index + offset + 1} ${(GRAPH_HEIGHT - height).toFixed(2)}`);
  card.querySelector("[data-line]").setAttribute("d", points.length ? `M${points.join("L")}` : "");
};

const updateStep = (card, name, step, text) => {
  const row = card.querySelector(`[data-step="${name}"]`);
  row.hidden = !step?.bytes_total;
  if (row.hidden) return;
  const percent = Math.floor((step.bytes_in_progress / step.bytes_total) * 100);
  row.querySelector("[data-value]").textContent = text(step, percent);
  row.querySelector("[data-fill]").style.width = `${percent}%`;
};

const update = (card, overview) => {
  updateArt(card, overview.update_appid);
  updateGraph(card, overview.history ?? []);
  const rates = [overview.update_network_bytes_per_second, overview.update_peak_network_bytes_per_second, overview.update_disc_bytes_per_second];
  card.querySelectorAll(`.${graph.SingleStat} [data-value]`).forEach((figure, index) => (figure.textContent = formatRate(rates[index])));
  updateStep(card, "download", overview.progress[DOWNLOAD_STEP], (step) => `${formatSize(step.bytes_in_progress)} / ${formatSize(step.bytes_total)}`);
  updateStep(card, "install", overview.progress[INSTALL_STEP], (_, percent) => `${percent}%`);
  const seconds = overview.overall_estimated_time_remaining_sec;
  card.querySelector("[data-time]").textContent =
    seconds > 0 ? localize("Time_Remaining").replace("%1$s", steam.downloadsStore.LocalizeTimeRemaining(seconds)) : "";
  card.querySelector("[data-queue]").textContent = card.parentElement.querySelector(remainingSelector)?.textContent ?? "";
};

let container = null;
let card = null;
let subscription = null;

const close = () => {
  subscription?.unregister();
  card?.remove();
  container = card = subscription = null;
};

const onOverview = (overview) => {
  if (!container || overview.remote_client_id !== LOCAL_CLIENT) return;
  if (!overview.update_appid || overview.paused) {
    card?.remove();
    card = null;
    return;
  }
  const next = card ?? createCard();
  if (!card) container.append(next);
  card = next;
  try {
    update(card, overview);
  } catch (error) {
    console.warn("Halo: the idle screen keeps Steam's own card", error);
    close();
  }
};

const follow = () => {
  const current = containers[0] ?? null;
  if (current === container) return;
  close();
  if (!current) return;
  container = current;
  subscription = steam.SteamClient.Downloads.RegisterForDownloadOverview(onOverview);
};

const observer = new MutationObserver(follow);
observer.observe(document.body, { childList: true, subtree: true });
follow();

return () => {
  observer.disconnect();
  close();
};
