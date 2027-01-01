// Prüft die Karte in Chromium mit erfundenen Daten: `npm test`.
// Mit SHOTS=<Ordner> werden zusätzlich Bilder gespeichert.
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const code = fs.readFileSync(path.join(__dirname, "../dist/rewe-lieferung-card.js"), "utf8");
let mdi = {};
try {
  mdi = require("@mdi/js");
} catch {
  // Ohne @mdi/js bleiben nur die Symbole leer.
}
const ID = "sensor.test_rewe_lieferung_status";
const ARTICLES_ID = "sensor.test_rewe_lieferung_artikel";
const ARTICLES = [
  { name: "Bio Bananen", quantity: 6, price: 0.29, total: 1.74 },
  { name: "Hafermilch 1 l", quantity: 4, price: 1.89, total: 7.56 },
  { name: "Roggenmischbrot geschnitten 500 g", quantity: 1, price: 2.49, total: 2.49 },
  { name: "Eier Freiland 10 Stück", quantity: 1, price: 3.29, total: 3.29 },
  { name: "Tomaten <Rispe>", quantity: 2, price: 1.99, total: 3.98 },
];
const NOW = new Date("2026-03-14T14:42:00+01:00");

const base = {
  order_id: "TEST-1",
  upcoming: true,
  open_orders: 1,
  poll_interval_s: 120,
  time_slot_start: "2026-03-14T14:00:00+01:00",
  time_slot_end: "2026-03-14T16:00:00+01:00",
};
const STATES = {
  unterwegs: ["Unterwegs", { ...base, order_status: "inDelivery", status_since: "2026-03-14T14:21:00+01:00", customers_before: 3, expected_arrival_start: "2026-03-14T15:10:00+01:00", expected_arrival_end: "2026-03-14T15:25:00+01:00", tipping_method: "PARTNER", tipping_url: "https://example.com/pay/1" }],
  gleichda: ["Gleich da", { ...base, order_status: "inDelivery", status_since: "2026-03-14T14:21:00+01:00", customers_before: 0, tipping_method: "CASH_ONLY" }],
  bestellt: ["Bestellt", { ...base, order_status: "open", status_since: "2026-03-13T18:04:00+01:00", time_slot_start: "2026-03-18T14:00:00+01:00", time_slot_end: "2026-03-18T16:00:00+01:00" }],
  bestaetigt: ["fixed", { ...base, order_status: "fixed", status_since: "2026-03-13T18:04:00+01:00", time_slot_start: "2026-03-15T14:00:00+01:00", time_slot_end: "2026-03-15T16:00:00+01:00" }],
  unbekannt: ["somethingNew", { ...base, order_status: "somethingNew" }],
  packen: ["Wird gepackt", { ...base, order_status: "inPicking", status_since: "2026-03-14T11:04:00+01:00" }],
  geliefert: ["Geliefert", { ...base, upcoming: false, order_status: "delivered", status_since: "2026-03-14T14:38:00+01:00" }],
  letzte: ["Geliefert", { ...base, upcoming: false, order_status: "delivered", status_since: "2026-03-09T16:08:00+01:00", time_slot_start: "2026-03-09T14:00:00+01:00", time_slot_end: "2026-03-09T18:00:00+01:00" }],
  leer: ["Keine Lieferung", { upcoming: false, poll_interval_s: 1800 }],
  weg: ["unavailable", {}],
};
const THEMES = {
  hell: "--primary-text-color:#212121;--secondary-text-color:#5f6368;--primary-background-color:#f3f4f6;--card-background-color:#fff;--divider-color:rgba(0,0,0,.12)",
  dunkel: "--primary-text-color:#e6e7ea;--secondary-text-color:#a3a6ae;--primary-background-color:#111318;--card-background-color:#1d2026;--divider-color:rgba(255,255,255,.12)",
};

async function open(browser, name, { config = {}, theme = "hell", language = "de", width = 393, articles = ARTICLES } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 852 }, deviceScaleFactor: 2, timezoneId: "Europe/Berlin", locale: "de-DE" });
  page.setDefaultTimeout(5000);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(String(e)));
  await page.clock.setFixedTime(NOW);
  // Eine echte Adresse, weil about:blank kein history.replaceState mit Pfad erlaubt.
  await page.route("http://ha.test/**", (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto("http://ha.test/dashboard/start");
  await page.setContent(`<meta charset="utf-8"><style>:root{${THEMES[theme]}}body{margin:0;padding:14px;font-family:Inter,Roboto,sans-serif;background:var(--primary-background-color)}</style><div id="root"></div>`);
  await page.evaluate((mdi) => {
    // Nachbau der Regeln, die ha-card in Home Assistant mitbringt.
    customElements.define("ha-card", class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block;box-sizing:border-box;background:var(--ha-card-background,var(--card-background-color));border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--divider-color));box-shadow:var(--ha-card-box-shadow,none);border-radius:12px;position:relative}:host::before{content:"";position:absolute;inset:0;pointer-events:none}</style><slot></slot>`;
      }
    });
    customElements.define("ha-icon", class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return;
        const key = "mdi" + this.getAttribute("icon").slice(4).split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
        this.attachShadow({ mode: "open" }).innerHTML = `<svg viewBox="0 0 24 24" style="display:block;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)"><path fill="currentColor" d="${mdi[key] || ""}"/></svg>`;
        if (!mdi[key]) window.missingIcon = key;
      }
    });
  }, mdi);
  await page.addScriptTag({ content: code, type: "module" });
  await page.waitForFunction(() => customElements.get("rewe-lieferung-card"));
  await page.evaluate(([id, [state, attributes], config, language, articlesId, articles]) => {
    window.calls = [];
    window.opened = [];
    window.open = (u) => window.opened.push(u);
    const card = document.createElement("rewe-lieferung-card");
    window.card = card;
    card.setConfig({ type: "custom:rewe-lieferung-card", ...config });
    window.hass = {
      language,
      locale: { language },
      states: { [id]: { entity_id: id, state, attributes } },
      entities: { [id]: { entity_id: id, platform: "rewe_lieferung" } },
      callService: async (...a) => void window.calls.push(a),
      connection: { subscribeMessage: async (cb) => { cb({ result: Date.now() / 1000 }); return () => {}; } },
    };
    if (articles) {
      const count = String(articles.reduce((n, a) => n + a.quantity, 0));
      window.hass.states[articlesId] = { entity_id: articlesId, state: count, attributes: { order_id: "TEST-1", articles } };
      window.hass.entities[articlesId] = { entity_id: articlesId, platform: "rewe_lieferung" };
    }
    card.hass = window.hass;
    document.getElementById("root").append(card);
  }, [ID, STATES[name], config, language, ARTICLES_ID, articles]);
  await page.waitForTimeout(80);
  page.text = () => page.evaluate(() => window.card.shadowRoot.querySelector("dialog[open], ha-card").innerText);
  page.shot = async (file) => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, file + ".png") });
  return page;
}

(async () => {
  const browser = await chromium.launch();
  const done = async (page) => {
    assert.deepEqual(page.errors, []);
    assert.equal(await page.evaluate(() => window.missingIcon || null), null, "Symbol fehlt");
    await page.close();
  };

  for (const theme of Object.keys(THEMES)) {
    for (const name of Object.keys(STATES)) {
      const page = await open(browser, name, { theme, config: { layout: "full" } });
      await page.shot(`${theme}-${name}`);
      const wide = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("*")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.className));
      assert.deepEqual(wide, [], `${name}: Text läuft über`);
      await done(page);
    }
  }

  const expected = {
    unterwegs: ["15:10–15:25", "Erwartete Ankunft", "Noch 3", "Losgefahren", "Trinkgeld", "Zuletzt aktualisiert: 14:42 Uhr"],
    gleichda: ["Gleich da", "Du bist dran", "Nur bar"],
    bestellt: ["14:00–16:00", "Lieferfenster · Mittwoch", "18. März", "Bestellt · gestern"],
    bestaetigt: ["Bestätigt", "Lieferfenster · morgen", "Bestätigt · gestern"],
    unbekannt: ["Geplant"],
    packen: ["Wird gepackt", "Packen", "Packen seit"],
    geliefert: ["Geliefert", "14:38 Uhr", "Heute"],
    letzte: ["Keine Lieferung geplant", "9. März", "Letzte Lieferung · vor 5 Tagen", "16:08 Uhr"],
    leer: ["Keine Lieferung geplant", "Neue Bestellungen erscheinen hier"],
    weg: ["Nicht erreichbar"],
  };
  for (const [name, parts] of Object.entries(expected)) {
    const page = await open(browser, name, { config: { layout: "full" } });
    const text = await page.text();
    for (const part of parts) assert.ok(text.includes(part), `${name}: "${part}" fehlt in\n${text}`);
    if (["bestellt", "bestaetigt", "unbekannt", "packen", "leer", "weg"].includes(name)) assert.ok(!text.includes("Trinkgeld"), name);
    await done(page);
  }

  // Jeder Status färbt in Balken und Zeitstrahl gleich viele der fünf Schritte.
  const steps = { bestellt: 1, bestaetigt: 2, unbekannt: 1, packen: 3, unterwegs: 4, geliefert: 5 };
  for (const [name, count] of Object.entries(steps)) {
    const page = await open(browser, name, {});
    await page.shot(`kachel-${name}`);
    const tile = await page.text();
    await page.click("button.compact");
    const seen = await page.evaluate(() => [".bar i", ".bar i.done", ".step", ".step.done"].map((q) => window.card.shadowRoot.querySelectorAll(q).length));
    assert.deepEqual(seen, [5, count, 5, count], name);
    assert.ok(!/fixed|somethingNew/.test(tile + (await page.text())), name);
    await done(page);
  }

  // Kachel, eingebautes Popup, Links und Aktualisieren
  let page = await open(browser, "unterwegs", {});
  await page.shot("kachel");
  const logo = await page.evaluate(() => { const r = (q) => window.card.shadowRoot.querySelector(q).getBoundingClientRect(); const [l, c] = [r(".compact .logo"), r(".compact .circle")]; return l.width > 25 && l.left > c.left && l.right < c.right && l.height < c.height; });
  assert.ok(logo, "REWE-Logo fehlt oder ragt aus dem Kreis");
  await page.click("button.compact");
  await page.waitForTimeout(250);
  await page.shot("popup");
  for (const what of ["track", "tip", "shop", "refresh"]) await page.click(`dialog [data-do=${what}]`);
  assert.deepEqual(await page.evaluate(() => window.opened), ["https://wannkommt.rewe.de/TEST-1", "https://example.com/pay/1", "https://www.rewe.de/shop/"]);
  assert.deepEqual(await page.evaluate(() => window.calls), [["homeassistant", "update_entity", { entity_id: ID }]]);
  // Ein neuer Status lässt das Popup offen und aktualisiert es.
  await page.evaluate(([id, [state, attributes]]) => {
    window.card.hass = { ...window.hass, states: { [id]: { entity_id: id, state, attributes } } };
  }, [ID, STATES.gleichda]);
  assert.ok((await page.text()).includes("Gleich da"));
  await page.click("dialog [data-do=close]");
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").open), false);
  await done(page);

  // Ein Tipp auf den Innenrand lässt das Popup offen, einer daneben schließt es.
  page = await open(browser, "unterwegs", { width: 375 });
  await page.click("button.compact");
  await page.waitForTimeout(250);
  const lines = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("dialog .info .value")].map((e) => e.offsetHeight));
  assert.ok(lines.every((h) => h < 25), `Kachelwert bricht um: ${lines}`);
  const box = await page.evaluate(() => { const b = window.card.shadowRoot.querySelector("dialog").getBoundingClientRect(); return { x: b.left + 5, y: b.top + 150 }; });
  await page.mouse.click(box.x, box.y);
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").open), true);
  await page.mouse.click(180, 120);
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").open), false);
  await done(page);

  // Eigene Aktion statt des eingebauten Popups
  page = await open(browser, "unterwegs", { config: { tap_action: { action: "navigate", navigation_path: "#rewe" } } });
  await page.evaluate(() => document.addEventListener("hass-action", (e) => (window.action = e.detail)));
  await page.click("button.compact");
  assert.equal(await page.evaluate(() => window.action.config.tap_action.navigation_path), "#rewe");
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").open), false);
  await done(page);

  // Link öffnet das eingebaute Popup, auch wenn die Kachel selbst etwas anderes öffnet.
  page = await open(browser, "unterwegs", { config: { hash: "#rewe-karte", tap_action: { action: "navigate", navigation_path: "#rewe" } } });
  const isOpen = () => page.evaluate(() => window.card.shadowRoot.querySelector("dialog").open);
  const go = async (hash) => {
    await page.evaluate((hash) => { location.hash = hash; }, hash);
    await page.waitForTimeout(80);
  };
  await go("#anderes");
  assert.equal(await isOpen(), false);
  await go("#rewe-karte");
  assert.equal(await isOpen(), true);
  assert.ok((await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").innerText)).includes("Erwartete Ankunft"));
  await page.click("dialog [data-do=close]");
  await page.waitForTimeout(80);
  assert.deepEqual([await isOpen(), await page.evaluate(() => location.hash)], [false, ""]);
  await go("#rewe-karte");
  assert.equal(await isOpen(), true);
  // Neuaufbau der Karte durch Home Assistant
  await page.evaluate(() => { const root = window.card.parentNode; window.card.remove(); root.append(window.card); window.card._syncLink(); });
  await page.waitForTimeout(80);
  assert.equal(await isOpen(), true);
  await go("#anderes");
  assert.equal(await isOpen(), false);
  // In einem verborgenen Bereich bleibt es zu, sonst wäre die Seite gesperrt.
  await page.evaluate(() => { document.getElementById("root").style.display = "none"; });
  await go("#rewe-karte");
  assert.equal(await isOpen(), false);
  await done(page);

  // Einfarbig: überall dieselbe Farbe, auch im Popup; helle Farben bekommen dunkle Symbole.
  for (const [file, theme, color, on] of [["einfarbig", "hell", undefined, "#fff"], ["einfarbig-dunkel", "dunkel", "#00897b", "#fff"], ["einfarbig-gelb", "hell", [250, 210, 60], "#1c1c1e"]]) {
    page = await open(browser, "unterwegs", { theme, config: { layout: "full", colors: "single", ...(color ? { color } : {}) } });
    await page.shot(file);
    const seen = await page.evaluate(() => {
      const all = (q, prop) => [...new Set([...window.card.shadowRoot.querySelectorAll(q)].map((e) => getComputedStyle(e)[prop]))];
      return { circles: all(".info .circle", "backgroundColor"), icons: all(".action ha-icon", "color"), on: window.card.style.getPropertyValue("--on") };
    });
    assert.equal(seen.circles.length, 1);
    assert.equal(seen.icons.length, 1);
    assert.equal(seen.on, on);
    await done(page);
  }
  page = await open(browser, "unterwegs", { config: { colors: "single", color: "#00897b" } });
  assert.equal(await page.evaluate(() => { try { window.card.setConfig({ color: "red;}" }); return "ok"; } catch { return "abgelehnt"; } }), "abgelehnt");
  await page.click("button.compact");
  await page.waitForTimeout(250);
  await page.shot("einfarbig-popup");
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("dialog").className), "single");
  await done(page);

  // Advanced: Bild je Status, nichts läuft über
  const advanced = {
    bestellt: ["Bestellt", "Mittwoch", "Lieferfenster · 18. März", "Bestellung öffnen", "14 Artikel", "Liste ansehen"],
    bestaetigt: ["Bestätigt", "Morgen", "Bestätigt gestern"],
    unbekannt: ["Geplant"],
    packen: ["Wird gepackt", "Packen seit 11:04"],
    gepackt: ["Gepackt"],
    unterwegs: ["Noch 3 vor dir", "Live verfolgen", "15:10–15:25", "Erwartete Ankunft · Lieferfenster 14:00–16:00"],
    gleichda: ["Gleich da", "Du bist dran", "Nur bar"],
    geliefert: ["Geliefert", "Heute", "14:38 Uhr", "Lieferfenster 14:00–16:00"],
    letzte: ["Keine Lieferung geplant", "9. März", "Letzte Lieferung · vor 5 Tagen"],
    leer: ["Keine Lieferung geplant", "Neue Bestellungen erscheinen hier", "Neu bestellen"],
    weg: ["Nicht erreichbar"],
  };
  STATES.gepackt = ["Gepackt", { ...STATES.packen[1], order_status: "pickingCompleted" }];
  const pictures = new Set();
  for (const theme of Object.keys(THEMES)) {
    for (const [name, parts] of Object.entries(advanced)) {
      page = await open(browser, name, { theme, config: { layout: "advanced" } });
      if (process.env.SHOTS) await page.waitForTimeout(3000);
      await page.shot(`advanced-${theme}-${name}`);
      const text = await page.text();
      for (const part of parts) assert.ok(text.includes(part), `${name}: "${part}" fehlt in\n${text}`);
      assert.ok(!/fixed|somethingNew/.test(text), name);
      const wide = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll(".title, .buttons, .sheet, .sheet *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.className));
      assert.deepEqual(wide, [], `${name}: Text läuft über`);
      pictures.add(await page.evaluate(() => window.card.shadowRoot.querySelector(".picture").innerHTML));
      await done(page);
    }
  }
  assert.equal(pictures.size, 7, "Jeder Status hat ein eigenes Bild");

  // Advanced: Artikelliste, und das Bild bleibt beim Aktualisieren stehen
  page = await open(browser, "unterwegs", { config: { layout: "advanced" } });
  // Erweiterungen wie card-mod setzen eigene Elemente in die Karte; der Aufbau darf nicht verrutschen.
  await page.evaluate(() => window.card.shadowRoot.querySelector("ha-card").prepend(document.createElement("card-mod")));
  await page.evaluate(() => { window.svg = window.card.shadowRoot.querySelector(".picture svg"); });
  for (const what of ["track", "tip", "shop", "refresh"]) await page.click(`[data-do=${what}]`);
  assert.deepEqual(await page.evaluate(() => window.opened), ["https://wannkommt.rewe.de/TEST-1", "https://example.com/pay/1", "https://www.rewe.de/shop/"]);
  await page.evaluate(([id, [state, attributes]]) => {
    window.card.hass = { ...window.hass, states: { ...window.hass.states, [id]: { entity_id: id, state, attributes } } };
  }, [ID, STATES.gleichda]);
  assert.ok((await page.text()).includes("Du bist dran"));
  assert.equal(await page.evaluate(() => window.svg.isConnected), true, "Bild wurde neu gezeichnet");
  assert.deepEqual(await page.evaluate(() => [".title b", ".picture svg", ".buttons .main", ".sheet .when"].map((q) => window.card.shadowRoot.querySelectorAll(q).length)), [1, 1, 1, 1]);
  await page.click("[data-do=articles]");
  await page.waitForTimeout(250);
  await page.shot("advanced-artikel");
  const list = await page.evaluate(() => window.card.shadowRoot.querySelector("dialog[open]").innerText);
  for (const part of ["6 ×", "Tomaten <Rispe>", "14 Artikel", "19,06"]) assert.ok(list.includes(part), part);
  await page.click("dialog [data-do=close]");
  await done(page);

  // Advanced ohne Artikel-Sensor (ältere Integration): stattdessen die Uhrzeit des Status
  page = await open(browser, "unterwegs", { config: { layout: "advanced", colors: "single", color: "#00897b" }, articles: null });
  await page.shot("advanced-ohne-artikel");
  assert.ok((await page.text()).includes("Losgefahren"));
  assert.equal(await page.evaluate(() => window.card.shadowRoot.querySelector("[data-do=articles]")), null);
  await done(page);
  page = await open(browser, "unterwegs", { width: 900, config: { layout: "advanced" }, language: "en" });
  await page.shot("advanced-breit");
  assert.ok((await page.text()).includes("Track live"));
  await done(page);

  // Ohne äußeren Rand
  for (const layout of ["popup", "full", "advanced"]) {
    page = await open(browser, "unterwegs", { config: { layout, border: false } });
    await page.shot(`ohne-rand-${layout}`);
    const css = await page.evaluate(() => { const c = getComputedStyle(window.card.shadowRoot.querySelector("ha-card")); return [c.borderTopWidth, c.backgroundColor, getComputedStyle(window.card.shadowRoot.querySelector("ha-card"), "::before").display]; });
    assert.deepEqual(css, ["0px", "rgba(0, 0, 0, 0)", "none"]);
    await done(page);
  }

  // Fremde Texte und unsichere Links
  STATES.boese = ['<img src=x onerror="window.pwned=1">', { ...STATES.unterwegs[1], tipping_url: "javascript:alert(1)" }];
  page = await open(browser, "boese", { config: { layout: "full" }, language: "en" });
  await page.click("[data-do=tip]");
  assert.deepEqual(await page.evaluate(() => window.opened), ["https://wannkommt.rewe.de/TEST-1/trinkgeld"]);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.ok((await page.text()).includes("Expected arrival"));
  await done(page);

  await browser.close();
  console.log("Alle Prüfungen bestanden");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
