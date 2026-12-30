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

async function open(browser, name, { config = {}, theme = "hell", language = "de", width = 393 } = {}) {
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
  await page.evaluate(([id, [state, attributes], config, language]) => {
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
    card.hass = window.hass;
    document.getElementById("root").append(card);
  }, [ID, STATES[name], config, language]);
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

  await Promise.all(Object.keys(THEMES).map(async (theme) => {
    for (const name of Object.keys(STATES)) {
      const page = await open(browser, name, { theme, config: { layout: "full" } });
      await page.shot(`${theme}-${name}`);
      const wide = await page.evaluate(() => [...window.card.shadowRoot.querySelectorAll("*")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.className));
      assert.deepEqual(wide, [], `${name}: Text läuft über`);
      await done(page);
    }
  }));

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

  // Umschalter: Ohne Angabe gilt Simple, Unbekanntes wird abgelehnt.
  page = await open(browser, "unterwegs", { config: { layout: "full" } });
  assert.deepEqual(await page.evaluate(() => {
    const c = window.card;
    const seen = [c._config.design];
    for (const design of ["advanced", "bunt"]) {
      try { c.setConfig({ layout: "full", design }); seen.push(c._config.design); } catch { seen.push("abgelehnt"); }
    }
    return seen;
  }), ["simple", "advanced", "abgelehnt"]);
  await done(page);

  // Artikel-Sensor: gehört zum selben Gerät und zur angezeigten Bestellung, auch wenn nur er sich ändert.
  page = await open(browser, "unterwegs", { config: { layout: "full" } });
  assert.deepEqual(await page.evaluate((id) => {
    const card = window.card;
    const articlesId = "sensor.test_artikel";
    const entities = { [id]: { entity_id: id, platform: "rewe_lieferung", device_id: "d" }, [articlesId]: { entity_id: articlesId, platform: "rewe_lieferung", device_id: "d" } };
    const push = (attributes) => {
      card.hass = { ...window.hass, entities, states: { [id]: window.hass.states[id], [articlesId]: { state: "3", attributes } } };
      return card._articles && [card._articles.items.length, card._articles.count, card._articles.total];
    };
    const articles = [{ name: "Apfel", quantity: 2, price: 0.35, total: 0.7 }, { name: "Brot", quantity: 1, price: 2.49, total: 2.49 }];
    return [
      card._articles,
      push({ order_id: "TEST-1", articles }),
      push({ order_id: "TEST-1", articles: [articles[0], { name: "Brot", quantity: 1, price: null, total: null }] }),
      push({ order_id: "ANDERE", articles }),
      push({}),
    ];
  }, ID), [null, [2, 3, 3.19], [2, 3, null], null, null]);
  await done(page);

  // Der Editor bietet den Umschalter an und zeigt ohne Angabe Simple.
  page = await open(browser, "unterwegs", {});
  assert.deepEqual(await page.evaluate(() => {
    const editor = document.createElement("rewe-lieferung-card-editor");
    editor.setConfig({ layout: "full" });
    editor.hass = window.hass;
    const form = editor.querySelector("ha-form");
    return [form.data.design, form.schema.find((x) => x.name === "design").selector.select.options.map((o) => o.value), form.computeLabel({ name: "design" })];
  }), ["simple", ["simple", "advanced"], "Design der großen Karte"]);
  await done(page);

  // Ohne äußeren Rand
  for (const layout of ["popup", "full"]) {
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
