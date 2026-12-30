/**
 * REWE Lieferung Card
 * Dashboard-Karte zur Integration "REWE Lieferung" für Home Assistant.
 * https://github.com/Sierra0098/rewe-lieferung-card
 * Inoffizielles Projekt, keine Verbindung zu REWE. Lizenz: MIT
 */
const VERSION = "0.5.0";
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
    missing: "Kein REWE-Sensor gefunden. Bitte die Integration „REWE Lieferung“ einrichten.",
    editor: {
      entity: "Status-Sensor (leer = automatisch)",
      layout: "Darstellung",
      popup: "Klein: Kachel für die Übersicht",
      full: "Groß: alle Details, auch für ein eigenes Popup",
      design: "Design der großen Karte",
      simple: "Simple: schlicht und ruhig",
      advanced: "Advanced: mit Animationen und mehr Funktionen",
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
    missing: "No REWE sensor found. Please set up the “REWE Lieferung” integration.",
    editor: {
      entity: "Status sensor (empty = automatic)",
      layout: "Layout",
      popup: "Small: tile for the overview",
      full: "Large: all details, also for your own popup",
      design: "Design of the large card",
      simple: "Simple: plain and calm",
      advanced: "Advanced: with animations and more features",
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

/** Sucht den Artikel-Sensor (Integration ab 0.1.10), der zum Status-Sensor gehört. */
function findArticlesEntity(hass, statusId) {
  const device = hass?.entities?.[statusId]?.device_id;
  return Object.values(hass?.entities || {})
    .filter((e) => e.platform === PLATFORM && e.device_id === device)
    .map((e) => e.entity_id)
    .find((id) => Array.isArray(hass.states[id]?.attributes.articles));
}

/** Artikel der angezeigten Bestellung; null, wenn sie fehlen oder zu einer anderen gehören. */
function readArticles(hass, statusId) {
  const own = hass.states[findArticlesEntity(hass, statusId)]?.attributes;
  if (!own || own.order_id !== hass.states[statusId]?.attributes.order_id) return null;
  const items = own.articles.map((a) => ({
    name: String(a.name ?? ""),
    quantity: Number(a.quantity) || 1,
    price: typeof a.price === "number" ? a.price : null,
    total: typeof a.total === "number" ? a.total : null,
  }));
  const complete = items.length > 0 && items.every((a) => a.total !== null);
  return {
    items,
    count: items.reduce((sum, a) => sum + a.quantity, 0),
    // Warenwert ohne Gebühren, nur wenn jeder Artikel einen Preis hat.
    total: complete ? Math.round(items.reduce((sum, a) => sum + a.total * 100, 0)) / 100 : null,
  };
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
const LOGO =
  '<svg class="logo" viewBox="0 8.6 24 6.8" role="img" aria-label="REWE"><path d="M16.597 12.45h.025l.579-3.166c.066-.36.214-.488.63-.488h.58c.307 0 .481.118.481.395 0 .064-.009.135-.026.216l-1.278 5.285c-.078.357-.195.512-.635.512h-.696c-.396 0-.51-.138-.598-.495l-.799-3.449h-.015l-.807 3.455c-.081.363-.195.49-.588.49h-.697c-.449 0-.56-.145-.642-.497l-1.269-5.3c-.016-.082-.036-.153-.036-.216 0-.278.18-.396.49-.396h.69c.417 0 .57.126.635.488l.575 3.167h.015l.738-3.167c.085-.362.233-.488.63-.488h.653c.391 0 .543.126.63.488l.735 3.167zM.498 15.205c-.349 0-.498-.144-.498-.496V9.3c0-.355.15-.503.498-.503h1.835c1.984 0 2.736.747 2.736 2.02 0 .776-.42 1.425-1.35 1.75l1.467 2.025c.089.124.125.22.125.306 0 .205-.24.307-.508.307H3.72c-.32 0-.444-.126-.669-.49l-1.206-1.931h-.019v1.926c0 .353-.15.495-.51.495H.498zm19.479 0c-.35 0-.485-.127-.485-.478V9.285c0-.362.136-.49.485-.49h3.251c.356 0 .486.127.486.489v.462c0 .347-.13.478-.486.478h-1.867v1.061h1.583c.358 0 .484.13.484.49v.426c0 .348-.126.477-.485.477H21.36v1.095h2.143c.363 0 .497.133.497.49v.463c0 .351-.134.478-.497.478h-3.526zm-13.411 0c-.351 0-.498-.144-.498-.496V9.3c0-.355.147-.503.498-.503h3.211c.354 0 .504.149.504.503v.429c0 .347-.15.496-.504.496H7.928v1.06H9.49c.36 0 .511.146.511.507v.388c0 .35-.15.499-.51.499H7.927v1.094h2.131c.356 0 .51.146.51.512v.423c0 .352-.154.495-.51.495H6.566zM2.351 11.68c.557 0 .793-.234.793-.743s-.236-.745-.793-.745h-.526v1.488h.526Z"/></svg>';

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
    if (config.layout && !["popup", "full"].includes(config.layout)) {
      throw new Error('layout: "popup" oder "full" erwartet');
    }
    if (config.design && !["simple", "advanced"].includes(config.design)) {
      throw new Error('design: "simple" oder "advanced" erwartet');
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
    this._config = { layout: "popup", design: "simple", border: true, colors: "multi", ...config };
    this._applyColor();
    if (this._config.layout === "full" && this._dialog.open) this._dialog.close();
    this._update();
  }

  _applyColor() {
    if (this._config.colors !== "single") {
      this.style.removeProperty("--rewe-accent");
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
    if (
      !old ||
      !id ||
      old.states[id] !== hass.states[id] ||
      old.states[this._articlesId] !== hass.states[findArticlesEntity(hass, id)] ||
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
    return this._config?.layout === "full" ? 7 : 2;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  _update() {
    if (!this._hass || !this._config) return;
    this._entityId = this._config.entity || findEntity(this._hass);
    this._articlesId = findArticlesEntity(this._hass, this._entityId);
    this._articles = readArticles(this._hass, this._entityId);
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
    const full = this._config.layout === "full";
    const single = this._config.colors === "single";
    const classes = `outer ${full ? "full" : "tile"}${this._config.border === false ? " plain" : ""}${single ? " single" : ""}`;
    this._dialog.className = single ? "single" : "";
    if (this._card.className !== classes) this._card.className = classes;

    if (!stateObj) {
      this._set(this._card, `<div class="missing">${escapeHtml(t.missing)}</div>`);
      return;
    }
    const model = buildModel(this._hass, stateObj);
    this._set(this._card, full ? this._details(model, t) : this._compact(model, t));
    if (!full && this._dialog.open) this._set(this._dialog, this._popup(model, t));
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
    const steps = [
      ["cart-check", t.open],
      ["check-decagram", t.fixed],
      m.packing ? ["basket", t.packing] : ["package-variant-closed", t.pickingCompleted],
      ["truck-delivery", t.inDelivery],
      ["home-import-outline", t.atHome],
    ];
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
          ${
            m.active
              ? `<div class="steps">${steps
                  .map(
                    ([name, label], i) =>
                      `<div class="step ${i <= m.step ? "done" : ""} ${i === m.step ? "now" : ""}"><div class="dot">${icon(name)}</div>${escapeHtml(label)}</div>`
                  )
                  .join("")}</div>`
              : ""
          }
        </${tag}>
        ${m.tiles
          .map(
            (x) =>
              `<div class="surface info"><div class="circle" style="--c:${COLORS[x.color]}">${icon(x.icon)}</div>
               <div class="grow"><div class="value">${escapeHtml(x.value)}</div><div class="label muted">${escapeHtml(x.label)}</div></div></div>`
          )
          .join("")}
      </div>
      <div class="actions">${actions.join("")}</div>
      <div class="updated muted" aria-live="polite">${escapeHtml(this._updatedText(t))}</div>`;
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
    if (!this.isConnected || !this._hass || this._config?.layout === "full") return;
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
            ],
          },
        },
      },
      {
        name: "design",
        required: true,
        selector: {
          select: {
            mode: "list",
            options: [
              { value: "simple", label: t.simple },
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
      ...(this._config.layout === "full"
        ? []
        : [
            { name: "tap_action", selector: { ui_action: {} } },
            { name: "hash", selector: { text: {} } },
          ]),
    ];
    this._form.hass = this._hass;
    this._form.data = {
      layout: "popup",
      design: "simple",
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
