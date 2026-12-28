// PROTOTYPE, throwaway. Question: how should clock and weather look on the slideshow?
// Round 1: A, B, C. C won. Round 2: D, E, F explore the framed picture further, next to C.
// Round 3: A2 and C2 repeat A and C with smaller text and a larger photo.
// Switchable via ?variant=A|A2|C|C2 (B, D, E and F still open by URL). Run: bun run prototype
const VARIANTS = { A: "Uret på billedet", B: "Radiopanel ved siden af", C: "Billede i ramme", D: "Vægur ved siden af", E: "Hele skærmen er rammen", F: "Hylde med vejrstation", A2: "Lille ur på billedet", C2: "Stort billede i ramme" };
const ROUND = ["A", "A2", "C", "C2"];
const params = new URLSearchParams(location.search);
let variant = VARIANTS[params.get("variant")] ? params.get("variant") : "A2";
let evening = params.get("aften") === "1";

// Sample photos go into this origin's own photo store, so the real app can show them.
async function seedPhotos() {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open("stueradio-photos", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const run = (mode, work) => new Promise((resolve) => { const t = database.transaction("photos", mode), r = work(t.objectStore("photos")); t.oncomplete = () => resolve(r?.result); });
  if (!await run("readonly", (store) => store.count())) {
    const blobs = await Promise.all([1, 2, 3, 4, 5, 6].map(async (n) => (await fetch(`/src/prototype-photos/${n}.jpg`)).blob()));
    await run("readwrite", (store) => { blobs.forEach((blob, i) => store.add({ blob, name: `PROTOTYPE ${i + 1}` })); });
  }
  database.close();
}
await seedPhotos();
await import("./app.js");

const $ = (selector) => document.querySelector(selector);
const screen = $("#photoScreensaver"), image = $("#screensaverImage");
const backdrop = Object.assign(document.createElement("div"), { className: "proto-backdrop" });
const overlay = Object.assign(document.createElement("div"), { className: "proto-overlay" });
screen.prepend(backdrop);
screen.append(overlay);

// Real data: read from the weather panel the app already keeps up to date.
function readWeather() {
  const cards = [...document.querySelectorAll(".weather-card")].map((card) => ({
    time: card.querySelector("time").textContent,
    icon: card.querySelector(".weather-icon").textContent,
    text: card.querySelector(".weather-icon").getAttribute("aria-label"),
    temp: card.querySelector(".weather-temp").textContent,
    rain: card.querySelector("small").textContent
  }));
  const tomorrow = $(".weather-tomorrow");
  return cards.length ? { now: cards[0], next: cards.slice(1), tomorrow: tomorrow && { icon: tomorrow.querySelector(".weather-icon").textContent, text: tomorrow.querySelector("p").textContent.split(" · ")[0], temp: tomorrow.querySelector(".tomorrow-temp").textContent } } : null;
}
const format = (options) => new Intl.DateTimeFormat("da-DK", options).format(new Date());
const time = () => format({ hour: "2-digit", minute: "2-digit" });
const longDate = () => format({ weekday: "long", day: "numeric", month: "long" });

// A: the photo fills the screen; clock and current weather sit directly on it.
function VariantA(weather) {
  return `<div class="a-left"><time class="a-clock">${time()}</time><span class="a-date">${longDate()}</span></div>
    ${weather ? `<div class="a-weather"><span class="a-now"><span>${weather.now.icon}</span>${weather.now.temp}</span><span class="a-text">${weather.now.text}</span></div>` : ""}`;
}
// B: the photo is never covered; the radio's green display stands beside it with a fuller forecast.
function VariantB(weather) {
  return `<div class="b-panel"><div class="b-head"><time class="b-clock">${time()}</time><span class="b-date">${longDate()}</span></div>
    ${weather ? `<div class="b-now"><span class="b-icon">${weather.now.icon}</span><span class="b-temp">${weather.now.temp}</span><span class="b-text">${weather.now.text} i Aakirkeby</span></div>
    <ol class="b-next">${weather.next.slice(0, 4).map((hour) => `<li><span>kl. ${hour.time}</span><span>${hour.icon}</span><strong>${hour.temp}</strong><span>${hour.rain}</span></li>`).join("")}</ol>
    ${weather.tomorrow ? `<p class="b-tomorrow"><span>I morgen</span><span>${weather.tomorrow.icon}</span><strong>${weather.tomorrow.temp}</strong></p>` : ""}` : ""}</div>`;
}
// C: a framed print on a light wall, with the time and weather as its caption.
function VariantC(weather) {
  return `<div class="c-caption"><span class="c-date">${format({ weekday: "long" })}<br>${format({ day: "numeric", month: "long" })}</span><time class="c-clock">${time()}</time>
    ${weather ? `<span class="c-weather"><span class="c-now"><span>${weather.now.icon}</span>${weather.now.temp}</span><span>${weather.now.text}</span></span>` : "<span></span>"}</div>`;
}

// D: a living-room wall; the framed photo hangs beside a real round clock.
function VariantD(weather) {
  const now = new Date(), minutes = now.getMinutes(), hours = now.getHours() % 12 + minutes / 60;
  const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="100" y1="${i % 5 ? 13 : 12}" x2="100" y2="${i % 5 ? 16 : 21}" stroke-width="${i % 5 ? .8 : 2.4}" transform="rotate(${i * 6} 100 100)"/>`).join("");
  const numbers = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${100 + 66 * Math.sin(a)}" y="${100 - 66 * Math.cos(a)}">${i + 1}</text>`; }).join("");
  return `<div class="d-side"><svg class="d-clock" viewBox="0 0 200 200" role="img" aria-label="Klokken er ${time()}"><circle class="d-rim" cx="100" cy="100" r="98"/><circle class="d-face" cx="100" cy="100" r="89"/><g class="d-ticks">${ticks}</g><g class="d-numbers">${numbers}</g>
    <line class="d-hand" x1="100" y1="110" x2="100" y2="55" stroke-width="6.5" transform="rotate(${hours * 30} 100 100)"/><line class="d-hand" x1="100" y1="114" x2="100" y2="28" stroke-width="4" transform="rotate(${minutes * 6} 100 100)"/><circle class="d-pin" cx="100" cy="100" r="5.5"/></svg>
    <div class="d-text"><span class="d-date">${longDate()}</span>${weather ? `<span class="d-now"><span>${weather.now.icon}</span>${weather.now.temp}</span><span>${weather.now.text}</span>` : ""}</div></div>`;
}
// E: the tablet itself is the picture frame; time and weather are printed on the mat.
function VariantE(weather) {
  return `<div class="e-line"><time class="e-clock">${time()}</time><span class="e-date">${longDate()}</span>
    ${weather ? `<span class="e-weather"><span>${weather.now.icon}</span><strong>${weather.now.temp}</strong><span class="e-text">${weather.now.text}</span></span>` : ""}</div>`;
}
// F: an evening wall with a shelf; the frame stands next to a small walnut weather station.
function VariantF(weather) {
  return `<div class="f-station"><div class="f-window"><time class="f-clock">${time()}</time><span class="f-date">${longDate()}</span></div>
    ${weather ? `<div class="f-window f-weather"><span class="f-icon">${weather.now.icon}</span><span class="f-temp">${weather.now.temp}</span><span class="f-text">${weather.now.text}</span></div>
    ${weather.tomorrow ? `<div class="f-tomorrow"><span>I morgen</span><span>${weather.tomorrow.icon}</span><span>${weather.tomorrow.temp}</span></div>` : ""}` : ""}</div>`;
}

// A2: one small line on the photo. Photos close to the screen's shape fill it completely.
function VariantA2(weather) {
  return `<div class="a2-line"><time class="a2-clock">${time()}</time><span class="a2-date">${longDate()}</span>${weather ? `<span class="a2-weather"><span>${weather.now.icon}</span><strong>${weather.now.temp}</strong><span class="a2-text">${weather.now.text}</span></span>` : ""}</div>`;
}
// C2: a slimmer frame around a larger print, with a one-line caption.
function VariantC2(weather) {
  return `<div class="c2-line"><span class="c2-date">${longDate()}</span><time class="c2-clock">${time()}</time>${weather ? `<span class="c2-weather"><span>${weather.now.icon}</span><strong>${weather.now.temp}</strong><span class="c2-text">${weather.now.text}</span></span>` : "<span></span>"}</div>`;
}
// Cropping up to 12% is hardly visible; beyond that the whole photo must stay in view.
function updateFit() {
  if (!image.naturalWidth) return;
  const photo = image.naturalWidth / image.naturalHeight, view = innerWidth / innerHeight;
  screen.classList.toggle("proto-fill", Math.min(photo / view, view / photo) >= .88);
}
image.addEventListener("load", updateFit);
window.addEventListener("resize", updateFit);

const switcher = Object.assign(document.createElement("div"), { className: "proto-switcher" });
document.body.append(switcher);
let lastHtml = "";
function render() {
  const html = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE, F: VariantF, A2: VariantA2, C2: VariantC2 }[variant](readWeather());
  screen.dataset.variant = variant;
  screen.classList.toggle("proto-evening", evening);
  if (html !== lastHtml) overlay.innerHTML = lastHtml = html;
  backdrop.style.backgroundImage = image.getAttribute("src") ? `url("${image.getAttribute("src")}")` : "";
  const bar = `<button data-step="-1" aria-label="Forrige variant">←</button><span><b>${variant}</b> ${VARIANTS[variant]}</span><button data-step="1" aria-label="Næste variant">→</button><button data-show>${screen.hidden ? "Vis diasshow" : "Næste billede"}</button><button data-evening>${evening ? "Dag" : "Aften"}</button>`;
  if (switcher.innerHTML !== bar) switcher.innerHTML = bar;
}
function step(direction) {
  variant = ROUND[(ROUND.indexOf(variant) + direction + ROUND.length) % ROUND.length] ?? "C";
  params.set("variant", variant);
  history.replaceState(null, "", `?${params}`);
  render();
}
// The slideshow captures every tap on document, so the switcher listens one level above it.
for (const type of ["pointerdown", "pointerup", "click"]) window.addEventListener(type, (event) => {
  const inside = event.target instanceof Element && event.target.closest(".proto-switcher");
  if (!inside) return;
  event.stopImmediatePropagation();
  event.preventDefault();
  if (type !== "click") return;
  const button = event.target.closest("button");
  if (button?.dataset.step) step(Number(button.dataset.step));
  else if (button && "evening" in button.dataset) { evening = !evening; evening ? params.set("aften", "1") : params.delete("aften"); history.replaceState(null, "", `?${params}`); render(); }
  else if (button && screen.hidden) $("#showSlideshow").click();
  else if (button) document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
}, true);
window.addEventListener("keydown", (event) => {
  if (!event.isTrusted || !["ArrowLeft", "ArrowRight"].includes(event.key) || event.target.closest?.("input, select, textarea, [contenteditable]")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  step(event.key === "ArrowRight" ? 1 : -1);
}, true);

new MutationObserver(render).observe($("#weather"), { childList: true });
new MutationObserver(render).observe(image, { attributes: true, attributeFilter: ["src"] });
new MutationObserver(() => {
  render();
  // The swipe hint is only needed for a moment.
  screen.classList.remove("proto-quiet");
  if (!screen.hidden) setTimeout(() => screen.classList.add("proto-quiet"), 5000);
}).observe(screen, { attributes: true, attributeFilter: ["hidden"] });
setInterval(render, 1000);
render();
// Open the slideshow as soon as the app has loaded the photos.
const opening = setInterval(() => { if ($("#photoCount").textContent.includes("/")) { clearInterval(opening); $("#showSlideshow").click(); } }, 50);
