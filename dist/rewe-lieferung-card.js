/**
 * REWE Lieferung Card
 * Dashboard-Karte zur Integration "REWE Lieferung" für Home Assistant.
 * https://github.com/Sierra0098/rewe-lieferung-card
 * Inoffizielles Projekt, keine Verbindung zu REWE. Lizenz: MIT
 */
const VERSION = "0.6.1";
const CARD = "rewe-lieferung-card";
const EDITOR = "rewe-lieferung-card-editor";
const PLATFORM = "rewe_lieferung";
const TRACKING_URL = "https://wannkommt.rewe.de/";
const SHOP_URL = "https://www.rewe.de/shop/";
const APP_URL = "rewe://";

const COLORS = {
  red: "#c4282b",
  blue: "#5b6bd6",
  green: "#43a047",
  orange: "#f08a1d",
  purple: "#8e6bbf",
  teal: "#00897b",
};

const DEFAULT_COLOR = [91, 107, 214];

/** Farbe aus dem Editor ([r, g, b]) oder aus YAML ("#5b6bd6"); null, wenn ungültig. */
function parseColor(value) {
  if (Array.isArray(value)) {
    const ok = value.length === 3 && value.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
    return ok ? value : null;
  }
  const hex = /^#([0-9a-f]{6})$/i.exec(value || "");
  return hex ? [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) : null;
}

const TEXTS = {
  de: {
    title: "REWE Lieferung",
    open: "Bestellt",
    fixed: "Bestätigt",
    inPicking: "Wird gepackt",
    pickingCompleted: "Gepackt",
    inDelivery: "Unterwegs",
    delivered: "Geliefert",
    packing: "Packen",
    atHome: "Bei dir",
    planned: "Geplant",
    noDelivery: "Keine Lieferung geplant",
    noDeliveryHint: "Neue Bestellungen erscheinen hier",
    unavailable: "Nicht erreichbar",
    unavailableHint: "Die Integration liefert gerade keine Daten",
    lastDelivery: "Letzte Lieferung",
    expectedArrival: "Erwartete Ankunft",
    arrival: "Ankunft",
    slot: "Lieferfenster",
    date: "Lieferdatum",
    ahead: "Vor dir",
    aheadCount: (n) => `Noch ${n}`,
    aheadShort: (n) => `Noch ${n} vor dir`,
    next: "Du bist dran",
    pending: "Noch offen",
    clock: (t) => `${t} Uhr`,
    since: {
      open: "Bestellt",
      fixed: "Bestätigt",
      inPicking: "Packen seit",
      pickingCompleted: "Gepackt",
      inDelivery: "Losgefahren",
      delivered: "Geliefert",
    },
    today: "Heute",
    tomorrow: "Morgen",
    yesterday: "Gestern",
    daysAgo: (n) => `vor ${n} Tagen`,
    tip: "Trinkgeld",
    cashOnly: "Nur bar",
    shop: "REWE",
    refresh: "Aktualisieren",
    updated: (t) => `Zuletzt aktualisiert: ${t}`,
    track: "Verfolgung bei REWE öffnen",
    close: "Schließen",
    details: "Details öffnen",
    follow: "Live verfolgen",
    openOrder: "Bestellung öffnen",
    orderNew: "Neu bestellen",
    articles: "Artikel",
    articleCount: (n) => `${n} Artikel`,
    showList: "Liste ansehen",
    atLeast: (sum) => `ab ${sum}`,
    missing: "Kein REWE-Sensor gefunden. Bitte die Integration „REWE Lieferung“ einrichten.",
    editor: {
      entity: "Status-Sensor (leer = automatisch)",
      layout: "Darstellung",
      popup: "Klein: Kachel für die Übersicht",
      full: "Groß: alle Details, auch für ein eigenes Popup",
      advanced: "Advanced: mit Bild zum Status und Artikelliste",
      border: "Äußeren Rand anzeigen",
      colors: "Farben",
      multi: "Bunt",
      single: "Einfarbig",
      color: "Farbe",
      tap_action: "Beim Antippen (Standard = eingebautes Popup)",
      hash: "Link zum eingebauten Popup, z. B. #rewe-karte",
    },
  },
  en: {
    title: "REWE delivery",
    open: "Ordered",
    fixed: "Confirmed",
    inPicking: "Being packed",
    pickingCompleted: "Packed",
    inDelivery: "On its way",
    delivered: "Delivered",
    packing: "Packing",
    atHome: "With you",
    planned: "Planned",
    noDelivery: "No delivery planned",
    noDeliveryHint: "New orders will show up here",
    unavailable: "Unavailable",
    unavailableHint: "The integration is not providing data right now",
    lastDelivery: "Last delivery",
    expectedArrival: "Expected arrival",
    arrival: "Arrival",
    slot: "Time slot",
    date: "Delivery date",
    ahead: "Ahead of you",
    aheadCount: (n) => `${n} more`,
    aheadShort: (n) => `${n} ahead of you`,
    next: "You are next",
    pending: "Not yet known",
    clock: (t) => t,
    since: {
      open: "Ordered",
      fixed: "Confirmed",
      inPicking: "Packing since",
      pickingCompleted: "Packed",
      inDelivery: "Departed",
      delivered: "Delivered",
    },
    today: "Today",
    tomorrow: "Tomorrow",
    yesterday: "Yesterday",
    daysAgo: (n) => `${n} days ago`,
    tip: "Tip",
    cashOnly: "Cash only",
    shop: "REWE",
    refresh: "Refresh",
    updated: (t) => `Last updated: ${t}`,
    track: "Open REWE tracking",
    close: "Close",
    details: "Open details",
    follow: "Track live",
    openOrder: "Open order",
    orderNew: "Order again",
    articles: "Items",
    articleCount: (n) => `${n} items`,
    showList: "View list",
    atLeast: (sum) => `from ${sum}`,
    missing: "No REWE sensor found. Please set up the “REWE Lieferung” integration.",
    editor: {
      entity: "Status sensor (empty = automatic)",
      layout: "Layout",
      popup: "Small: tile for the overview",
      full: "Large: all details, also for your own popup",
      advanced: "Advanced: with a picture per status and the item list",
      border: "Show outer border",
      colors: "Colors",
      multi: "Colorful",
      single: "Single color",
      color: "Color",
      tap_action: "When tapped (default = built-in popup)",
      hash: "Link to the built-in popup, e.g. #rewe-card",
    },
  },
};

// Darstellungen, die alles selbst zeigen und kein eingebautes Popup öffnen.
const EMBEDDED = ["full", "advanced"];

const STEP_INDEX = { open: 0, fixed: 1, inPicking: 2, pickingCompleted: 2, inDelivery: 3, delivered: 4 };

const textsFor = (hass) => TEXTS[(hass?.language || "de").startsWith("de") ? "de" : "en"];

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

const icon = (name) => `<ha-icon icon="mdi:${name}"></ha-icon>`;

const parseDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const dayDiff = (date, now = new Date()) =>
  Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);

/** Sucht den Status-Sensor der Integration, unabhängig von seinem Namen. */
function findEntity(hass) {
  const own = Object.values(hass?.entities || {})
    .filter((e) => e.platform === PLATFORM)
    .map((e) => e.entity_id);
  return (
    own.find((id) => hass.states[id]?.attributes.poll_interval_s !== undefined) ||
    own.find((id) => id.endsWith("_status"))
  );
}

/** Artikel der angezeigten Bestellung; null, wenn die Integration sie nicht liefert. */
function findArticles(hass, orderId) {
  const sensor = Object.values(hass.entities || {})
    .filter((e) => e.platform === PLATFORM)
    .map((e) => hass.states[e.entity_id])
    .find((s) => Array.isArray(s?.attributes.articles) && s.attributes.order_id === orderId);
  return orderId && sensor?.attributes.articles.length
    ? { count: sensor.state, list: sensor.attributes.articles }
    : null;
}

/** Übersetzt den Sensor in genau das, was die Karte anzeigt. */
function buildModel(hass, stateObj) {
  const t = textsFor(hass);
  const lang = hass.locale?.language || hass.language || "de";
  const timeZone = hass.locale?.time_zone === "server" ? hass.config?.time_zone : undefined;
  const time = (d) => d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", timeZone });
  const range = (a, b) => (a && b ? `${time(a)}–${time(b)}` : null);
  const shortDate = (d) => d.toLocaleDateString(lang, { day: "numeric", month: "long", timeZone });
  const weekday = (d) => d.toLocaleDateString(lang, { weekday: "long", timeZone });
  const relative = (d) => {
    const diff = dayDiff(d);
    if (diff === 0) return t.today;
    if (diff === 1) return t.tomorrow;
    if (diff === -1) return t.yesterday;
    return diff < 0 ? t.daysAgo(-diff) : weekday(d);
  };

  // Mitten im Satz klein: "Lieferfenster · heute", Wochentage bleiben groß.
  const inline = (d) => (Math.abs(dayDiff(d)) <= 1 ? relative(d).toLowerCase() : relative(d));

  if (["unavailable", "unknown"].includes(stateObj.state)) {
    return { active: false, status: t.unavailable, big: null, sub: t.unavailableHint, tiles: [] };
  }

  const a = stateObj.attributes;
  const status = a.order_status;
  if (!status) {
    return { active: false, status: t.noDelivery, big: null, sub: t.noDeliveryHint, tiles: [] };
  }

  const slotStart = parseDate(a.time_slot_start);
  const since = parseDate(a.status_since);
  const slot = range(slotStart, parseDate(a.time_slot_end));
  const eta = range(parseDate(a.expected_arrival_start), parseDate(a.expected_arrival_end));
  const delivered = status === "delivered";
  const justDelivered = delivered && since && dayDiff(since) === 0;
  const tippable = delivered || status === "inDelivery";
  const cashOnly = String(a.tipping_method || "").startsWith("CASH_ONLY");
  const tracking = a.order_id ? TRACKING_URL + encodeURIComponent(a.order_id) : null;
  const directTip = /^https:\/\//.test(a.tipping_url || "") ? a.tipping_url : null;

  const slotTile = { color: "blue", icon: "calendar-clock", value: slot || t.pending, label: t.slot };
  const model = {
    order: status,
    caption: slot && `${t.slot} ${slot}`,
    tracking,
    tip: tippable && tracking ? { url: cashOnly ? null : directTip || `${tracking}/trinkgeld` } : null,
  };

  // Keine Lieferung geplant: die letzte Bestellung zeigen.
  if (a.upcoming === false && !justDelivered) {
    const day = slotStart || since;
    return {
      ...model,
      active: false,
      status: t.noDelivery,
      caption: day ? `${t.lastDelivery} · ${inline(day)}` : t.lastDelivery,
      big: day ? shortDate(day) : null,
      sub: day ? `${t.lastDelivery} · ${inline(day)}` : t.lastDelivery,
      short: day ? `${t.lastDelivery} · ${shortDate(day)}` : t.lastDelivery,
      tiles: [
        slotTile,
        {
          color: "green",
          icon: "home-import-outline",
          value: since ? t.clock(time(since)) : t.pending,
          label: t.since[status] || t.delivered,
        },
      ],
    };
  }

  // "Gleich da" und "Am Haus angekommen" liefert die Integration als Sensorwert.
  // Einen unbekannten Status reicht sie unübersetzt durch, dann steht hier "Geplant".
  const fallback = stateObj.state === status ? t.planned : stateObj.state;
  const label = status === "inDelivery" ? stateObj.state : t[status] || fallback;
  const known = TEXTS.de.inDelivery === label ? t.inDelivery : label;
  const step = STEP_INDEX[status] ?? 0;
  const ahead = a.customers_before;
  const aheadNumber = Number(ahead);
  const hasAhead = ahead !== undefined && ahead !== null && !Number.isNaN(aheadNumber);

  const sinceDay = since && dayDiff(since) !== 0 ? ` · ${inline(since)}` : "";
  const sinceTile = {
    color: "purple",
    icon: "history",
    value: since ? t.clock(time(since)) : t.pending,
    label: (t.since[status] || "") + sinceDay,
  };
  const dateTile = {
    color: "red",
    icon: "calendar",
    value: slotStart ? relative(slotStart) : t.pending,
    label: slotStart ? shortDate(slotStart) : t.date,
  };

  if (delivered) {
    return {
      ...model,
      active: true,
      status: t.delivered,
      big: since ? t.clock(time(since)) : slot,
      sub: since ? relative(since) : t.slot,
      short: since ? relative(since) : t.slot,
      step,
      tiles: [slotTile, dateTile],
    };
  }

  return {
    ...model,
    active: true,
    status: known,
    caption: eta
      ? [t.expectedArrival, model.caption].filter(Boolean).join(" · ")
      : [t.slot, slotStart && shortDate(slotStart)].filter(Boolean).join(" · "),
    since: sinceTile,
    sinceShort: since && t.since[status] && `${t.since[status]} ${dayDiff(since) === 0 ? time(since) : inline(since)}`,
    big: eta || slot || t.pending,
    sub: eta ? t.expectedArrival : `${t.slot}${slotStart ? ` · ${inline(slotStart)}` : ""}`,
    short: hasAhead
      ? aheadNumber > 0
        ? t.aheadShort(aheadNumber)
        : t.next
      : slotStart
        ? relative(slotStart)
        : t.slot,
    step,
    packing: status === "inPicking",
    tiles: [
      eta ? slotTile : { color: "green", icon: "clock-fast", value: t.pending, label: t.arrival },
      {
        color: "orange",
        icon: "account-multiple",
        value: hasAhead ? (aheadNumber > 0 ? t.aheadCount(aheadNumber) : t.next) : t.pending,
        label: t.ahead,
      },
      dateTile,
      sinceTile,
    ],
  };
}

const STYLE = `
  :host { display: block; --rewe-accent: var(--rewe-status-color, ${COLORS.red}); }
  * { box-sizing: border-box; }
  ha-card, dialog { font-variant-numeric: tabular-nums; color: var(--primary-text-color); }
  button {
    font: inherit; color: inherit; text-align: inherit; border: 0; margin: 0; padding: 0;
    background: none; cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  ha-icon { display: flex; }
  .muted { color: var(--secondary-text-color); }
  .surface {
    background: var(--rewe-tile-background, var(--ha-card-background, var(--card-background-color, #fff)));
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    box-shadow: var(--ha-card-box-shadow, none);
    border-radius: 24px;
  }
  .circle {
    flex: none; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
    background: var(--c); color: var(--on, #fff); --mdc-icon-size: 22px;
  }
  .logo { display: block; width: 34px; fill: currentColor; }
  .off { --c: var(--disabled-color, #8a8d99); --on: #fff; }

  /* Äußerer Rahmen: an- und abschaltbar */
  ha-card.outer { border-radius: 30px; overflow: visible; }
  ha-card.outer.full { padding: 16px 12px 14px; background: color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #fff)) 45%, transparent); }
  ha-card.outer.tile { border-radius: 26px; }
  ha-card.outer.plain {
    background: none; border: none; box-shadow: none; border-radius: 0; padding: 0;
    -webkit-backdrop-filter: none; backdrop-filter: none;
  }

  /* Advanced: Bild auf einem Verlauf, darunter ein Blatt mit den Details */
  ha-card.outer.advanced:not(.plain) {
    overflow: hidden;
    background:
      linear-gradient(color-mix(in srgb, var(--rewe-accent) 30%, transparent), color-mix(in srgb, #a77bd6 20%, transparent) 340px),
      var(--card-background-color, #fff);
  }
  .advanced .title { padding: 20px 16px 0; text-align: center; font-size: 14px; line-height: 1.4; }
  .advanced .title b { display: block; font-size: 20px; font-weight: 650; letter-spacing: -.02em; }
  .plain .title { padding-top: 0; }
  .picture { margin-top: 10px; overflow: clip visible; pointer-events: none; }
  .plain .picture { -webkit-mask-image: linear-gradient(90deg, transparent, #000 12% 88%, transparent); mask-image: linear-gradient(90deg, transparent, #000 12% 88%, transparent); }
  .picture svg { display: block; width: min(480px, 100%); margin: auto; overflow: visible; }
  .buttons { position: relative; display: flex; justify-content: center; gap: 10px; margin: 8px 0 16px; }
  .buttons.driving { margin-top: -14px; }
  .pill {
    min-width: 48px; height: 48px; padding: 0 13px; border-radius: 24px; display: flex; align-items: center; gap: 9px;
    font-size: 15.5px; font-weight: 600; --mdc-icon-size: 22px; color: var(--rewe-accent); background: var(--card-background-color, #fff);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--primary-text-color) 18%, transparent);
  }
  .pill.main { padding: 0 22px; color: var(--on, #fff); background: var(--rewe-accent); }
  .pill[disabled] { cursor: default; color: var(--secondary-text-color); }
  .sheet { display: grid; gap: 12px; padding: 14px 14px 16px; border-radius: 28px 28px 0 0; background: var(--primary-background-color, #f3f4f6); }
  .plain .sheet { padding: 0; background: none; }
  .sheet .surface, .articles .surface { border-radius: 20px; }
  .sheet .grid { gap: 8px; }
  .when { padding: 10px 18px 12px; font-size: 13px; }
  .when b { display: block; font-size: 27px; line-height: 34px; letter-spacing: -.03em; font-variant-numeric: normal; }
  .sheet .steps { margin: 0; padding: 12px 4px 10px; }
  .sheet .info { width: 100%; }
  .advanced .info .circle {
    background: color-mix(in srgb, var(--rewe-accent) 22%, transparent);
    color: color-mix(in srgb, var(--rewe-accent) var(--ink, 100%), var(--primary-text-color));
  }
  .sheet .updated { margin: 2px 0 0; font-size: 13px; }
  .updated button { margin-left: 8px; font-weight: 600; color: var(--rewe-accent); }
  .updated button[disabled] { opacity: .5; }
  .articles { display: grid; gap: 10px; }
  .articles .surface { padding: 2px 16px; }
  .article { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 0; font-size: 14.5px; line-height: 1.3; }
  .article + .article { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .article b { flex: none; min-width: 32px; color: var(--rewe-accent); }
  .article.sum { font-size: 16px; font-weight: 650; }

  /* Jede Bewegung läuft einmal und endet als Standbild, nur der Lieferwagen fährt durch. */
  .move { transform-box: fill-box; transform-origin: center; animation: var(--move) var(--time) var(--wait, 0s) ease-in-out both; }
  .move.foot { transform-origin: 50% 100%; }
  .wheel { transform-box: fill-box; transform-origin: center; animation: spin 1.1s linear infinite; }
  .road { animation: road .9s linear infinite; }
  @keyframes road { to { stroke-dashoffset: 38; } }
  @keyframes fall { from { transform: translateY(-34px); opacity: 0; } 35% { opacity: 1; } }
  @keyframes draw { from { stroke-dashoffset: 1; opacity: 0; } 1% { opacity: 1; } }
  @keyframes sway { from, to { transform: rotate(0); } 25% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } 75% { transform: rotate(-1deg); } }
  @keyframes stamp { from { transform: scale(0); } 70% { transform: scale(1.15); } }
  @keyframes glow { 50% { opacity: .55; } }
  @keyframes arrive { from { transform: translateX(150px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .move, .wheel, .road { animation: none; } }

  /* Home Assistant zeichnet Unschärfe und Glanz der Karte über ::before. */
  ha-card.outer.plain::before { display: none; }

  .compact { display: block; width: 100%; padding: 13px 16px 13px 13px; border-radius: inherit; }
  .plain .compact { padding: 4px 0; }
  .plain .surface { -webkit-backdrop-filter: var(--ha-card-backdrop-filter, none); backdrop-filter: var(--ha-card-backdrop-filter, none); }
  .row { display: flex; align-items: center; gap: 12px; }
  .grow { flex: 1; min-width: 0; }
  .compact .status { font-size: 16px; font-weight: 600; line-height: 1.3; }
  .compact .muted { font-size: 13px; line-height: 1.35; }
  .compact .big { font-size: 19px; font-weight: 600; letter-spacing: -.02em; white-space: nowrap; }
  .bar { display: flex; gap: 5px; margin-top: 12px; }
  .bar i { flex: 1; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--primary-text-color) 13%, transparent); }
  .bar i.done { background: var(--rewe-accent); }

  .head { display: flex; align-items: center; padding: 0 6px 0 8px; margin-bottom: 14px; font-size: 16px; font-weight: 600; }
  .head button { width: 40px; height: 40px; margin: -8px; display: grid; place-items: center; border-radius: 50%; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .hero { grid-column: 1 / -1; display: block; width: 100%; padding: 17px 16px 15px; }
  .hero .top { display: flex; align-items: flex-start; padding: 0 4px; }
  .hero .top > ha-icon { --mdc-icon-size: 20px; }
  .hero .status { font-size: 15px; font-weight: 600; color: color-mix(in srgb, var(--rewe-accent) var(--ink, 78%), var(--primary-text-color)); }
  .hero .status.calm { color: inherit; }
  .hero .big { font-size: 33px; font-weight: 650; letter-spacing: -.025em; line-height: 1.2; font-variant-numeric: normal; }
  .hero .sub { font-size: 14px; line-height: 1.4; }
  .steps { display: flex; margin-top: 16px; }
  .step { flex: 1; min-width: 0; position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; }
  .dot {
    width: 30px; height: 30px; margin: 4px 0; border-radius: 50%; display: grid; place-items: center; --mdc-icon-size: 17px;
    background: color-mix(in srgb, var(--primary-text-color) 11%, transparent); color: var(--secondary-text-color);
  }
  .step.done .dot { background: var(--rewe-accent); color: var(--on, #fff); }
  .step.now .dot {
    width: 38px; height: 38px; margin: 0; --mdc-icon-size: 22px;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--rewe-accent) 22%, transparent);
  }
  .step.now { font-weight: 600; }
  .step:not(.now) { color: var(--secondary-text-color); }
  .step + .step::before {
    content: ""; position: absolute; top: 18px; height: 3px; border-radius: 2px;
    left: calc(-50% + 20px); right: calc(50% + 20px);
    background: color-mix(in srgb, var(--primary-text-color) 13%, transparent);
  }
  .step.now + .step::before { left: calc(-50% + 27px); }
  .step.now::before { right: calc(50% + 27px); }
  .step.done::before { background: var(--rewe-accent) !important; }

  /* Einfarbig: zarte Flächen in der gewählten Farbe, nur der aktuelle Schritt ist kräftig. */
  .single .info .circle, .single .step.done:not(.now) .dot {
    background: color-mix(in srgb, var(--rewe-accent) 16%, transparent);
    color: color-mix(in srgb, var(--rewe-accent) var(--ink, 82%), var(--primary-text-color));
  }
  .single .action ha-icon { color: color-mix(in srgb, var(--rewe-accent) var(--ink, 82%), var(--primary-text-color)); }

  .info { display: flex; align-items: center; gap: 9px; min-height: 66px; padding: 8px 6px 8px 10px; }
  .info .circle { width: 38px; height: 38px; --mdc-icon-size: 20px; }
  .info .value { font-size: 15px; font-weight: 600; line-height: 1.3; letter-spacing: -.015em; }
  .info .label { font-size: 12.5px; line-height: 1.3; }
  .actions { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 10px; margin-top: 10px; }
  .action {
    height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
    font-size: 12.5px; font-weight: 600; --mdc-icon-size: 20px;
  }
  .action ha-icon { color: var(--c); }
  .action[disabled] { opacity: .6; cursor: default; }
  .busy ha-icon { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .busy ha-icon { animation: none; opacity: .5; } }
  .updated { min-height: 16px; margin-top: 12px; text-align: center; font-size: 12px; line-height: 16px; }
  .missing { padding: 16px; }

  dialog {
    width: min(430px, calc(100vw - 16px)); max-width: none; max-height: calc(100dvh - 32px); overflow: auto;
    margin: auto; padding: 18px 14px 14px; border-radius: 32px;
    border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
    background: var(--rewe-popup-background, var(--ha-dialog-surface-background, var(--primary-background-color, #fafafa)));
    -webkit-backdrop-filter: blur(24px) saturate(1.2); backdrop-filter: blur(24px) saturate(1.2);
    box-shadow: 0 12px 48px rgba(0, 0, 0, .3); font-family: inherit;
  }
  dialog::backdrop { background: rgba(0, 0, 0, .22); }
  dialog[open] { animation: rise .18s ease-out; }
  @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
  @media (max-width: 500px) {
    dialog { margin-bottom: calc(8px + env(safe-area-inset-bottom, 0px)); }
  }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
`;

// REWE-Schriftzug aus Simple Icons (CC0), auf den Text zugeschnitten. Marke der REWE Group.
const LOGO_PATH =
  "M16.597 12.45h.025l.579-3.166c.066-.36.214-.488.63-.488h.58c.307 0 .481.118.481.395 0 .064-.009.135-.026.216l-1.278 5.285c-.078.357-.195.512-.635.512h-.696c-.396 0-.51-.138-.598-.495l-.799-3.449h-.015l-.807 3.455c-.081.363-.195.49-.588.49h-.697c-.449 0-.56-.145-.642-.497l-1.269-5.3c-.016-.082-.036-.153-.036-.216 0-.278.18-.396.49-.396h.69c.417 0 .57.126.635.488l.575 3.167h.015l.738-3.167c.085-.362.233-.488.63-.488h.653c.391 0 .543.126.63.488l.735 3.167zM.498 15.205c-.349 0-.498-.144-.498-.496V9.3c0-.355.15-.503.498-.503h1.835c1.984 0 2.736.747 2.736 2.02 0 .776-.42 1.425-1.35 1.75l1.467 2.025c.089.124.125.22.125.306 0 .205-.24.307-.508.307H3.72c-.32 0-.444-.126-.669-.49l-1.206-1.931h-.019v1.926c0 .353-.15.495-.51.495H.498zm19.479 0c-.35 0-.485-.127-.485-.478V9.285c0-.362.136-.49.485-.49h3.251c.356 0 .486.127.486.489v.462c0 .347-.13.478-.486.478h-1.867v1.061h1.583c.358 0 .484.13.484.49v.426c0 .348-.126.477-.485.477H21.36v1.095h2.143c.363 0 .497.133.497.49v.463c0 .351-.134.478-.497.478h-3.526zm-13.411 0c-.351 0-.498-.144-.498-.496V9.3c0-.355.147-.503.498-.503h3.211c.354 0 .504.149.504.503v.429c0 .347-.15.496-.504.496H7.928v1.06H9.49c.36 0 .511.146.511.507v.388c0 .35-.15.499-.51.499H7.927v1.094h2.131c.356 0 .51.146.51.512v.423c0 .352-.154.495-.51.495H6.566zM2.351 11.68c.557 0 .793-.234.793-.743s-.236-.745-.793-.745h-.526v1.488h.526Z";
const LOGO = `<svg class="logo" viewBox="0 8.6 24 6.8" role="img" aria-label="REWE"><path d="${LOGO_PATH}"/></svg>`;

/** Bilder der Darstellung "Advanced", eines je Status. */
const PICTURES = (() => {
  const accent = "var(--rewe-accent)";
  const red = "#cc071e";
  const logo = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" fill="${red}" d="${LOGO_PATH}"/>`;
  const move = (name, time, wait = 0, extra = "") => `class="move ${extra}" style="--move:${name};--time:${time}s;--wait:${wait}s"`;
  const svg = (content, left = -31) => `<svg viewBox="${left} 0 393 206" aria-hidden="true">${content}</svg>`;

  const ground = '<ellipse cx="165" cy="198" rx="126" ry="8" fill="#1a1838" opacity=".22"/>';
  const bread = '<path d="M112 92c-4-40 6-66 16-80l8 78z" fill="#e2b45e"/><path d="M118 88l8-52M124 88l4-44" stroke="#b98a35" stroke-width="2"/>';
  const leek = '<path d="M150 92c-16-26-14-46-2-60 10 14 12 36 8 60z" fill="#4e9b6b"/><path d="M160 92c-6-32 2-54 18-64 6 20 0 44-10 64z" fill="#3f855a"/><path d="M168 92c6-22 16-32 28-36 0 16-8 28-18 36z" fill="#5fb17f"/>';
  const bottle = `<path d="M196 88V34q0-6 4-10V8h16v16q4 4 4 10v54z" fill="#fafafe"/><path d="M196 48h24v24h-24zM199 4h18v8h-18z" fill="${accent}"/>`;
  const apple = '<circle cx="70" cy="178" r="20" fill="#d9483f"/><path d="M70 160q2-9 9-11" stroke="#6e4a2c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M72 156q10-9 17-3-8 8-17 3z" fill="#4e9b6b"/><ellipse cx="63" cy="171" rx="4" ry="6" fill="#fff" opacity=".35"/>';
  const oranges = '<circle cx="293" cy="184" r="14" fill="#f3b355"/><circle cx="262" cy="180" r="18" fill="#f0a03c"/>';
  const bag = `<linearGradient id="paper"><stop stop-color="#d9b48a"/><stop offset=".6" stop-color="#c89f72"/><stop offset="1" stop-color="#a98056"/></linearGradient>
    <path d="M98 80h134l-6 112q0 6-7 6H111q-7 0-7-6z" fill="url(#paper)"/><path d="M98 80l11 10 12-10 12 10 12-10 12 10 12-10 12 10 12-10 12 10 12-10 10 9 5-9-1 16H99z" fill="#e3c39c"/><path d="M212 90h19l-5 102q0 6-7 6h-14z" fill="#8c6540" opacity=".22"/>${logo(124, 101, 3.4)}`;
  const fullBag = bread + leek + bottle + bag;
  const check = (x, y, wait) => `<g transform="translate(${x} ${y})"><g ${move("stamp", 0.5, wait)}><circle r="22" fill="#2f9e5b" stroke="#fff" stroke-width="4"/><path d="M-9 0l6 7 12-13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;

  const list = (animated) => {
    const line = (width, i) => `
      <rect x="126" y="${73 + i * 29}" width="18" height="18" rx="5" fill="${accent}" opacity=".2"/>
      <path pathLength="1" stroke-dasharray="1" d="M130 ${82 + i * 29}l4 5 7-9" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" ${animated ? move("draw", 0.45, 0.7 + i * 0.4) : ""}/>
      <rect x="153" y="${78 + i * 29}" width="${width}" height="8" rx="4" fill="#c9cad8"/>`;
    return `${ground}<g transform="translate(150 68) scale(.66)">${fullBag}</g>
      <g transform="translate(-52 0) rotate(-4 165 110)"><path d="M108 22h118v168l-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8-9-8-9 8z" fill="#fff"/>${logo(131, 28, 2.6)}${[54, 40, 48, 34].map(line).join("")}</g>`;
  };

  const packing = () => {
    const falling = [bread, leek, bottle, `<g transform="translate(95 -100)">${apple}</g>`];
    return ground + falling.map((item, i) => `<g ${move("fall", 0.9, 0.3 + i * 0.5)}>${item}</g>`).join("") + bag + oranges;
  };

  const van = () => {
    const wheel = (x) => `<circle cx="${x}" cy="162" r="21" fill="#1e2027"/><g class="wheel"><circle cx="${x}" cy="162" r="12" fill="#c9ccd6"/><circle cx="${x}" cy="162" r="4" fill="#5b5e6a"/>${[0, 72, 144, 216, 288].map((angle) => `<path d="M${x} 152v7" stroke="#6b6e7b" stroke-width="3" transform="rotate(${angle} ${x} 162)"/>`).join("")}</g>`;
    return `
      <linearGradient id="body" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dcdce8"/></linearGradient>
      <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#7d8aa6"/><stop offset="1" stop-color="#2b2e42"/></linearGradient>
      <path d="M0 92l26-20 26 20v84H0zM60 110h44v66H60zM300 104l24-20 24 20v72h-48zM352 84h41v92h-41z" fill="${accent}" opacity=".16"/>
      <path d="M-400 176h1200v30H-400z" fill="${accent}" opacity=".2"/><path class="road" d="M-410 191h1220" stroke="#fff" stroke-width="3" stroke-dasharray="22 16" opacity=".55"/>
      <ellipse cx="196" cy="182" rx="132" ry="6" fill="#1a1838" opacity=".28"/><path d="M28 88h26M14 112h34M34 136h18" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" opacity=".4"/>
      <rect x="70" y="36" width="168" height="124" rx="9" fill="url(#body)"/><path d="M70 132h168v19q0 9-9 9H79q-9 0-9-9z" fill="${red}"/><path d="M80 44h148" stroke="#c9cad8" stroke-width="2"/>${logo(97, 27, 4.75)}
      <path d="M242 66h42q9 0 14 8l19 32 12 6q6 3 6 10v31q0 7-7 7h-86z" fill="url(#body)"/><path d="M242 132h93v21q0 7-7 7h-86z" fill="${red}"/><path d="M254 76h28q5 0 8 5l15 26h-51z" fill="url(#glass)"/><path d="M262 76h12l-10 31h-10V92z" fill="#fff" opacity=".18"/>
      <rect x="254" y="115" width="14" height="4" rx="2" fill="#8d90a3"/><path d="M324 116l9 4v10h-9z" fill="#ffe9a8"/><rect x="306" y="98" width="7" height="14" rx="3" fill="#2b2d36"/><path d="M238 60h4v100h-4z" fill="#9b9db0"/><rect x="66" y="156" width="274" height="8" rx="4" fill="#33353f"/>${wheel(118)}${wheel(290)}`;
  };

  const door = () => `
    <path d="M-400 186h1200v20H-400z" fill="${accent}" opacity=".2"/><rect x="104" y="6" width="112" height="184" rx="5" fill="#fafafc"/><rect x="112" y="14" width="96" height="174" rx="3" fill="#2b2d3a"/>
    <rect x="124" y="28" width="14" height="118" rx="3" fill="#ffd98a" ${move("glow", 1.6, 0.9)}/><rect x="192" y="92" width="5" height="36" rx="2.5" fill="#c9ccd6"/><rect x="68" y="58" width="12" height="24" rx="4" fill="#2b2d3a"/>
    <g opacity=".4" filter="blur(7px)"><circle cx="74" cy="86" r="24" fill="#ffd98a" ${move("glow", 1.6, 0.9)}/></g><path d="M92 188h176v10H92z" fill="#8d90a3"/>
    <g transform="translate(140 84) scale(.56)"><g ${move("arrive", 0.9)}>${fullBag}</g></g>${check(268, 98, 1)}`;

  return {
    open: svg(list(true)),
    fixed: svg(list(false) + check(170, 44, 0.35)),
    inPicking: svg(packing()),
    pickingCompleted: svg(`${ground}<g ${move("sway", 1.2, 0.1, "foot")}>${fullBag}</g>${apple}${oranges}${check(232, 84, 1.3)}`),
    inDelivery: svg(van(), 0),
    delivered: svg(door()),
    none: svg(`<g opacity=".6">${ground}${fullBag}${apple}${oranges}</g>`),
  };
})();

// Home Assistant meldet eigene Seitenwechsel als location-changed, der Browser die übrigen.
const LINK_EVENTS = ["location-changed", "popstate", "hashchange"];

class ReweLieferungCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement(EDITOR);
  }

  static getStubConfig() {
    return { layout: "popup", border: true };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card></ha-card><dialog></dialog>`;
    this._card = this.shadowRoot.querySelector("ha-card");
    this._dialog = this.shadowRoot.querySelector("dialog");
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this._dialog.addEventListener("close", () => this._onClose());
    this._syncLink = this._syncLink.bind(this);
  }

  setConfig(config) {
    if (config.entity && !String(config.entity).startsWith("sensor.")) {
      throw new Error("entity: sensor.… erwartet");
    }
    if (config.layout && !["popup", ...EMBEDDED].includes(config.layout)) {
      throw new Error('layout: "popup", "full" oder "advanced" erwartet');
    }
    if (config.colors && !["multi", "single"].includes(config.colors)) {
      throw new Error('colors: "multi" oder "single" erwartet');
    }
    if (config.color !== undefined && !parseColor(config.color)) {
      throw new Error('color: "#rrggbb" oder [r, g, b] erwartet');
    }
    if (config.hash && !/^#?[^\s#]+$/.test(config.hash)) {
      throw new Error('hash: "#name" ohne Leerzeichen erwartet');
    }
    this._config = { layout: "popup", border: true, colors: "multi", ...config };
    this._applyColor();
    if (EMBEDDED.includes(this._config.layout) && this._dialog.open) this._dialog.close();
    this._update();
  }

  _applyColor() {
    if (this._config.colors !== "single") {
      // Advanced ist schon bunt und nimmt für Tasten und Schritte die Farbe des Themes.
      if (this._config.layout === "advanced") this.style.setProperty("--rewe-accent", `var(--primary-color, ${COLORS.blue})`);
      else this.style.removeProperty("--rewe-accent");
      this.style.removeProperty("--on");
      this.style.removeProperty("--ink");
      return;
    }
    const [red, green, blue] = parseColor(this._config.color) || DEFAULT_COLOR;
    // Auf hellen Farben sind dunkle Symbole besser zu erkennen als weiße.
    const bright = (red * 299 + green * 587 + blue * 114) / 1000 > 165;
    this.style.setProperty("--rewe-accent", `rgb(${red}, ${green}, ${blue})`);
    this.style.setProperty("--on", bright ? "#1c1c1e" : "#fff");
    this.style.setProperty("--ink", bright ? "55%" : "82%");
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    const id = this._entityId;
    const orderId = hass.states[id]?.attributes.order_id;
    if (
      !old ||
      !id ||
      old.states[id] !== hass.states[id] ||
      (this._config?.layout === "advanced" && findArticles(old, orderId)?.list !== findArticles(hass, orderId)?.list) ||
      old.language !== hass.language ||
      old.locale !== hass.locale ||
      old.connection !== hass.connection
    ) {
      this._update();
    }
  }

  connectedCallback() {
    for (const name of LINK_EVENTS) window.addEventListener(name, this._syncLink);
    this._update();
    // Erst nach dem Zeichnen steht fest, ob die Karte sichtbar ist.
    requestAnimationFrame(this._syncLink);
  }

  disconnectedCallback() {
    for (const name of LINK_EVENTS) window.removeEventListener(name, this._syncLink);
    // Der Link bleibt stehen, damit das Popup nach einem Neuaufbau wieder aufgeht.
    this._byLink = false;
    if (this._dialog.open) this._dialog.close();
    this._unsubscribe();
  }

  getCardSize() {
    return { full: 7, advanced: 10 }[this._config?.layout] || 2;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  _update() {
    if (!this._hass || !this._config) return;
    this._entityId = this._config.entity || findEntity(this._hass);
    if (this.isConnected) this._subscribe();
    this._render();
  }

  /**
   * Zeitpunkt der letzten Abfrage. `last_reported` ändert sich auch ohne neuen
   * Status, kommt im Frontend aber nicht an; ein Template liefert es minütlich.
   */
  async _subscribe(force = false) {
    const key = this._entityId;
    const connection = this._hass.connection;
    if (!key || !connection) return;
    if (!force && this._subKey === key && this._subConnection === connection) return;
    this._unsubscribe();
    this._subKey = key;
    this._subConnection = connection;
    const token = (this._subToken = {});
    try {
      const unsubscribe = await connection.subscribeMessage(
        (msg) => {
          if (this._subToken !== token || msg.result === undefined) return;
          this._reported = parseDate(Number(msg.result) * 1000);
          this._render();
        },
        {
          type: "render_template",
          template:
            "{% set s = states[entity] %}{% set tick = now() %}" +
            "{{ s.last_reported.timestamp() if s else 0 }}",
          variables: { entity: key },
        }
      );
      if (this._subToken === token) this._unsub = unsubscribe;
      else unsubscribe();
    } catch (err) {
      if (this._subToken === token) this._reported = null;
    }
  }

  _unsubscribe() {
    this._subToken = null;
    this._subKey = null;
    const unsubscribe = this._unsub;
    this._unsub = null;
    if (unsubscribe) Promise.resolve(unsubscribe()).catch(() => {});
  }

  _render() {
    if (!this._hass || !this._config) return;
    const t = textsFor(this._hass);
    const stateObj = this._hass.states[this._entityId];
    const { layout } = this._config;
    const single = this._config.colors === "single" && layout !== "advanced";
    const classes = `outer ${layout === "popup" ? "tile" : layout}${this._config.border === false ? " plain" : ""}${single ? " single" : ""}`;
    this._dialog.className = single ? "single" : "";
    if (this._card.className !== classes) this._card.className = classes;

    if (!stateObj) {
      this._set(this._card, `<div class="missing">${escapeHtml(t.missing)}</div>`);
      return;
    }
    const model = buildModel(this._hass, stateObj);
    if (layout === "advanced") {
      this._renderAdvanced(model, t, stateObj.attributes.order_id);
      return;
    }
    this._set(this._card, layout === "full" ? this._details(model, t) : this._compact(model, t));
    if (layout === "popup" && this._dialog.open) this._set(this._dialog, this._popup(model, t));
  }

  /** Jeder Teil wird für sich erneuert, sonst begännen die Bewegungen im Bild jede Minute neu. */
  _renderAdvanced(m, t, orderId) {
    const articles = findArticles(this._hass, orderId);
    this._set(this._card, '<div class="title"></div><div class="picture"></div><div class="buttons"></div><div class="sheet"></div>');
    // Nicht über children: Erweiterungen wie card-mod hängen eigene Elemente in die Karte.
    const [title, picture, buttons, sheet] = ["title", "picture", "buttons", "sheet"].map((name) => this._card.querySelector(`:scope > .${name}`));
    buttons.classList.toggle("driving", m.active && m.order === "inDelivery");
    this._set(title, this._advancedTitle(m));
    this._set(picture, m.active ? PICTURES[m.order] || PICTURES.open : PICTURES.none);
    this._set(buttons, this._advancedButtons(m, t));
    this._set(sheet, this._advancedSheet(m, t, articles));
    if (!this._dialog.open) return;
    if (articles) this._set(this._dialog, this._articles(articles, t));
    else this._dialog.close();
  }

  /** Nur bei echter Änderung neu zeichnen, damit Fokus und Tippen erhalten bleiben. */
  _set(target, html) {
    if (target._html === html) return;
    const focused = target.contains(this.shadowRoot.activeElement)
      ? this.shadowRoot.activeElement.dataset.do
      : null;
    target._html = html;
    target.innerHTML = html;
    if (focused) target.querySelector(`[data-do="${focused}"]`)?.focus({ preventScroll: true });
  }

  _compact(m, t) {
    return `
      <button class="compact" data-do="open" aria-haspopup="dialog" title="${escapeHtml(t.details)}">
        <div class="row">
          <div class="circle ${m.active ? "" : "off"}" ${m.active ? 'style="--c:var(--rewe-accent)"' : ""}>${LOGO}</div>
          <div class="grow">
            <div class="status">${escapeHtml(m.status)}</div>
            <div class="muted">${escapeHtml(m.short || m.sub)}</div>
          </div>
          ${m.active && m.big ? `<div class="big">${escapeHtml(m.big)}</div>` : ""}
        </div>
        ${m.active ? `<div class="bar">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= m.step ? "done" : ""}"></i>`).join("")}</div>` : ""}
      </button>`;
  }

  _popup(m, t) {
    return `
      <div class="head"><div class="grow">${escapeHtml(t.title)}</div>
        <button data-do="close" aria-label="${escapeHtml(t.close)}">${icon("close")}</button></div>
      ${this._details(m, t)}`;
  }

  _details(m, t) {
    const tag = m.tracking ? "button" : "div";
    const actions = [
      m.tip &&
        `<button class="surface action" data-do="tip" style="--c:${COLORS.teal}" ${m.tip.url ? "" : "disabled"}>${icon("hand-coin")}${escapeHtml(m.tip.url ? t.tip : t.cashOnly)}</button>`,
      `<button class="surface action" data-do="shop" style="--c:var(--rewe-accent)">${icon("cart")}${escapeHtml(t.shop)}</button>`,
      `<button class="surface action ${this._busy ? "busy" : ""}" data-do="refresh" style="--c:${COLORS.blue}">${icon("refresh")}${escapeHtml(t.refresh)}</button>`,
    ].filter(Boolean);
    return `
      <div class="grid">
        <${tag} class="surface hero" ${m.tracking ? `data-do="track" title="${escapeHtml(t.track)}"` : ""}>
          <div class="top">
            <div class="grow">
              <div class="status ${m.active ? "" : "calm"}">${escapeHtml(m.status)}</div>
              ${m.big ? `<div class="big">${escapeHtml(m.big)}</div>` : ""}
              <div class="sub muted">${escapeHtml(m.sub)}</div>
            </div>
            ${m.tracking ? `<ha-icon class="muted" icon="mdi:open-in-new"></ha-icon>` : ""}
          </div>
          ${m.active ? `<div class="steps">${this._steps(m, t)}</div>` : ""}
        </${tag}>
        ${m.tiles.map((x) => `<div class="surface info">${this._info(x)}</div>`).join("")}
      </div>
      <div class="actions">${actions.join("")}</div>
      <div class="updated muted" aria-live="polite">${escapeHtml(this._updatedText(t))}</div>`;
  }

  _steps(m, t) {
    return [
      ["cart-check", t.open],
      ["check-decagram", t.fixed],
      m.packing ? ["basket", t.packing] : ["package-variant-closed", t.pickingCompleted],
      ["truck-delivery", t.inDelivery],
      ["home-import-outline", t.atHome],
    ]
      .map(
        ([name, label], i) =>
          `<div class="step ${i <= m.step ? "done" : ""} ${i === m.step ? "now" : ""}"><div class="dot">${icon(name)}</div>${escapeHtml(label)}</div>`
      )
      .join("");
  }

  _info(x) {
    return `<div class="circle" style="--c:${COLORS[x.color]}">${icon(x.icon)}</div>
      <div class="grow"><div class="value">${escapeHtml(x.value)}</div><div class="label muted">${escapeHtml(x.label)}</div></div>`;
  }

  _advancedTitle(m) {
    const line = m.active ? m.short : m.big ? "" : m.sub;
    return `<b>${escapeHtml(m.status)}</b>${line ? `<span class="muted">${escapeHtml(line)}</span>` : ""}`;
  }

  _advancedButtons(m, t) {
    const driving = m.active && m.order === "inDelivery";
    const [action, name, label] = !m.tracking
      ? ["shop", "cart", t.orderNew]
      : driving
        ? ["track", "map-marker", t.follow]
        : ["track", "open-in-new", t.openOrder];
    const tip = !m.tip
      ? ""
      : m.tip.url
        ? `<button class="pill" data-do="tip" aria-label="${escapeHtml(t.tip)}" title="${escapeHtml(t.tip)}">${icon("hand-coin")}</button>`
        : `<button class="pill" title="${escapeHtml(t.tip)}" disabled>${icon("hand-coin")}${escapeHtml(t.cashOnly)}</button>`;
    return `<button class="pill main" data-do="${action}">${icon(name)}${escapeHtml(label)}</button>${tip}`;
  }

  _advancedSheet(m, t, articles) {
    const since = m.since || m.tiles.at(-1);
    const shop = { icon: "cart", value: t.shop, label: t.orderNew };
    const list = articles && {
      icon: "basket",
      value: t.articleCount(articles.count),
      label: (m.order !== "open" && m.sinceShort) || t.showList,
    };
    return `
      ${m.big ? `<div class="surface when"><span class="muted">${escapeHtml(m.caption || m.sub)}</span><b>${escapeHtml(m.big)}</b></div>` : ""}
      ${m.active ? `<div class="surface steps">${this._steps(m, t)}</div>` : ""}
      ${
        m.tracking
          ? `<div class="grid">
              ${list ? `<button class="surface info" data-do="articles" aria-haspopup="dialog">${this._info(list)}</button>` : `<div class="surface info">${this._info(since)}</div>`}
              <button class="surface info" data-do="shop">${this._info(shop)}</button>
            </div>`
          : ""
      }
      <div class="updated muted"><span aria-live="polite">${escapeHtml(this._updatedText(t))}</span><button data-do="refresh" ${this._busy ? "disabled" : ""}>${escapeHtml(t.refresh)}</button></div>`;
  }

  _articles({ count, list }, t) {
    const lang = this._hass.locale?.language || this._hass.language;
    const euro = (value) => value.toLocaleString(lang, { style: "currency", currency: "EUR" });
    const known = list.filter((a) => typeof a.total === "number");
    const sum = euro(known.reduce((total, a) => total + a.total, 0));
    return `
      <div class="head"><div class="grow">${escapeHtml(t.articles)}</div>
        <button data-do="close" aria-label="${escapeHtml(t.close)}">${icon("close")}</button></div>
      <div class="articles">
        <div class="surface">${list
          .map(
            (a) =>
              `<div class="article"><b>${escapeHtml(a.quantity)} ×</b><span class="grow">${escapeHtml(a.name)}</span><span class="muted">${typeof a.total === "number" ? euro(a.total) : "–"}</span></div>`
          )
          .join("")}</div>
        <div class="surface"><div class="article sum"><span class="grow">${escapeHtml(t.articleCount(count))}</span>${escapeHtml(known.length < list.length ? t.atLeast(sum) : sum)}</div></div>
      </div>`;
  }

  _updatedText(t) {
    if (!this._reported || !this._reported.getTime()) return "";
    const lang = this._hass.locale?.language || this._hass.language;
    const time = this._reported.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
    const day =
      dayDiff(this._reported) === 0
        ? ""
        : `${this._reported.toLocaleDateString(lang, { day: "2-digit", month: "2-digit" })} `;
    return t.updated(day + t.clock(time));
  }

  _onClick(ev) {
    if (ev.target === this._dialog) {
      // Nur ein Tipp neben das Popup schließt es, nicht einer auf den Rand darin.
      const box = this._dialog.getBoundingClientRect();
      const inside =
        ev.clientX >= box.left && ev.clientX <= box.right &&
        ev.clientY >= box.top && ev.clientY <= box.bottom;
      if (!inside) this._dialog.close();
      return;
    }
    const action = ev.target.closest?.("[data-do]")?.dataset.do;
    if (!action) return;
    ev.stopPropagation();
    const stateObj = this._hass.states[this._entityId];
    const model = stateObj && buildModel(this._hass, stateObj);
    if (action === "open") this._open();
    else if (action === "articles") this._show();
    else if (action === "close") this._dialog.close();
    else if (action === "track" && model?.tracking) this._openUrl(model.tracking);
    else if (action === "tip" && model?.tip?.url) this._openUrl(model.tip.url);
    else if (action === "shop") this._openShop();
    else if (action === "refresh") this._refresh();
  }

  /** Eingebautes Popup, oder die eingestellte Aktion, z. B. ein eigenes Popup (#…). */
  _open() {
    const action = this._config.tap_action?.action;
    if (action && action !== "default") {
      this.dispatchEvent(
        new CustomEvent("hass-action", {
          bubbles: true,
          composed: true,
          detail: {
            config: { entity: this._entityId, tap_action: this._config.tap_action },
            action: "tap",
          },
        })
      );
      return;
    }
    this._show();
  }

  _show() {
    this._dialog.showModal();
    this._render();
  }

  get _linkActive() {
    const hash = this._config?.hash;
    return Boolean(hash) && location.hash === `#${hash.replace(/^#/, "")}`;
  }

  /** Öffnet das eingebaute Popup, sobald sein Link in der Adresse steht, und schließt es danach. */
  _syncLink() {
    if (!this.isConnected || !this._hass || EMBEDDED.includes(this._config?.layout)) return;
    if (this._linkActive) {
      // Ein unsichtbares Popup würde die ganze Seite sperren.
      if (this._dialog.open || !this.getClientRects().length) return;
      this._byLink = true;
      this._show();
    } else if (this._byLink) {
      this._byLink = false;
      this._dialog.close();
    }
  }

  _onClose() {
    // Das Ereignis kommt verzögert: Nach einem Neuaufbau kann das Popup schon wieder offen sein.
    if (this._dialog.open) return;
    if (this._byLink && this._linkActive) {
      this._byLink = false;
      history.replaceState(history.state, "", location.pathname + location.search);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
    }
    this._render();
  }

  _openUrl(url) {
    window.open(url, "_blank", "noreferrer");
  }

  _openShop() {
    // rewe:// öffnet die App, gibt es aber nur auf iPhone und iPad.
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    this._openUrl(ios ? APP_URL : SHOP_URL);
  }

  async _refresh() {
    if (this._busy) return;
    this._busy = true;
    this._render();
    try {
      await this._hass.callService("homeassistant", "update_entity", { entity_id: this._entityId });
    } catch (err) {
      // Home Assistant zeigt die Fehlermeldung selbst an.
    } finally {
      this._busy = false;
      this._subscribe(true);
      this._render();
    }
  }
}

class ReweLieferungCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    const t = textsFor(this._hass).editor;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => textsFor(this._hass).editor[s.name];
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...ev.detail.value };
        if (!config.entity) delete config.entity;
        if (!config.tap_action) delete config.tap_action;
        if (!config.hash) delete config.hash;
        if (config.colors !== "single") delete config.color;
        this.dispatchEvent(
          new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })
        );
      });
      this.append(this._form);
    }
    this._form.schema = [
      {
        name: "layout",
        required: true,
        selector: {
          select: {
            mode: "list",
            options: [
              { value: "popup", label: t.popup },
              { value: "full", label: t.full },
              { value: "advanced", label: t.advanced },
            ],
          },
        },
      },
      { name: "border", selector: { boolean: {} } },
      {
        name: "colors",
        required: true,
        selector: {
          select: {
            mode: "list",
            options: [
              { value: "multi", label: t.multi },
              { value: "single", label: t.single },
            ],
          },
        },
      },
      ...(this._config.colors === "single" ? [{ name: "color", selector: { color_rgb: {} } }] : []),
      { name: "entity", selector: { entity: { integration: PLATFORM, domain: "sensor" } } },
      ...(EMBEDDED.includes(this._config.layout)
        ? []
        : [
            { name: "tap_action", selector: { ui_action: {} } },
            { name: "hash", selector: { text: {} } },
          ]),
    ];
    this._form.hass = this._hass;
    this._form.data = {
      layout: "popup",
      border: true,
      colors: "multi",
      ...this._config,
      color: parseColor(this._config.color) || DEFAULT_COLOR,
    };
  }
}

if (!customElements.get(CARD)) {
  customElements.define(CARD, ReweLieferungCard);
  customElements.define(EDITOR, ReweLieferungCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD,
    name: "REWE Lieferung",
    description: "Status, Ankunftszeit und Verfolgung deiner REWE-Lieferung",
    preview: true,
    documentationURL: "https://github.com/Sierra0098/rewe-lieferung-card",
  });
  console.info(`%c REWE-LIEFERUNG-CARD %c ${VERSION} `, "background:#c4282b;color:#fff", "");
}
