import { initAppUpdates } from "./app-updates.js";
import { getFreeCoverArt } from "./cover-art.js";
import { initMediaSession } from "./media-session.js";
import { initPhotoAlbums } from "./photo-albums.js";
import { initPhotoExperience } from "./photo-experience.js";
import { initSleepTimer } from "./sleep-timer.js";

const allStations = [
  { id:"retro", name:"Retro-Radio", short:"RETRO", subtitle:"Danmarks Retro-Radio", stream:"https://streammp3.retro-radio.dk/retro-mp3", meta:"retro" },
  { id:"retrojul", name:"Retro-Radio JUL", short:"JUL", subtitle:"Julemusik i november og december", stream:"https://tx-1.retro-radio.dk/TX-1", meta:"retrojul", months:[11, 12] },
  { id:"p1", name:"DR P1", short:"P1", subtitle:"Nyheder, debat og aktualitet", stream:"https://live-icy.dr.dk/A/A03H.mp3" },
  { id:"p2", name:"DR P2", short:"P2", subtitle:"Klassisk musik og kultur", stream:"https://live-icy.dr.dk/A/A04H.mp3" },
  { id:"p3", name:"DR P3", short:"P3", subtitle:"Pop, hits og nye lyde", stream:"https://live-icy.dr.dk/A/A05H.mp3" },
  { id:"p4", name:"DR P4 Bornholm", short:"P4", subtitle:"Lokalt fra Bornholm", stream:"https://live-icy.dr.dk/A/A06H.mp3" },
  { id:"p5", name:"DR P5", short:"P5", subtitle:"Musikken du kender", stream:"https://live-icy.dr.dk/A/A25H.mp3" },
  { id:"soft", name:"Radio Soft", short:"SOFT", subtitle:"Blødere pop og klassikere", stream:"https://live-bauerdk.sharp-stream.com/radiosoft_dk_mp3" },
  { id:"popfm", name:"POP FM", short:"POP", subtitle:"Klassikere og store hits", stream:"https://live-bauerdk.sharp-stream.com/popfm_dk_mp3" },
  { id:"nova", name:"NOVA", short:"NOVA", subtitle:"De største hits", stream:"https://live-bauerdk.sharp-stream.com/nova128.mp3" },
  { id:"abc", name:"Radio ABC", short:"ABC", subtitle:"Vi gi'r dig hits · Randers", stream:"https://radioserver.dk/abc", meta:"abc" },
  { id:"norea", name:"Norea Radio", short:"NOREA", subtitle:"Norea Webradio", stream:"https://netradio.norea.dk/stream" }
];

function stationsInSeason() {
  const month = new Date().getMonth() + 1;
  return allStations.filter((station) => !station.months || station.months.includes(month));
}

const $ = (selector) => document.querySelector(selector);
const audio = $("#audio"), rail = $("#stationRail"), playBtn = $("#playBtn");
let stations = stationsInSeason(), current = 0, playback = "ready", playRequest = 0, metadataRequest = 0;
let volume = .72, lastVolume = .72, fade = 1, deferredInstall = null, photoUrls = [], photoIndex = 0;
let albumPhotoUrls = [], photoSource = "local";
let photoExperience = null;

function readPreference(key, fallback) {
  try { return localStorage.getItem(`stueradio:${key}`) ?? fallback; } catch { return fallback; }
}
function savePreference(key, value) {
  try { localStorage.setItem(`stueradio:${key}`, String(value)); } catch {}
}

function renderStations() {
  rail.replaceChildren(...stations.map((station, index) => {
    const button = document.createElement("button");
    button.className = "station-btn";
    button.type = "button";
    button.setAttribute("aria-label", station.name);
    button.title = station.name;
    button.innerHTML = `<span class="station-logo" data-brand="${station.short}" aria-hidden="true">${station.short}</span>`;
    button.addEventListener("click", () => selectStation(index, true));
    return button;
  }));
}
function markStation() {
  [...rail.children].forEach((button, i) => {
    button.classList.toggle("active", i === current);
    button.setAttribute("aria-pressed", String(i === current));
  });
  $("#stationNumber").textContent = `KANAL ${String(current + 1).padStart(2, "0")}`;
  $("#needle").style.left = `${2 + (current / (stations.length - 1)) * 96}%`;
}
// The page can stay open across a season change. Never remove a station that is playing.
function updateSeason() {
  const next = stationsInSeason(), selected = stations[current];
  if (next.length === stations.length && next.every((station, i) => station === stations[i])) return;
  const index = next.indexOf(selected);
  if (index < 0 && wantsPlay) return;
  stations = next;
  renderStations();
  if (index < 0) selectStation(0);
  else { current = index; markStation(); }
}

const mediaSession = initMediaSession({
  onPlay: () => { if (!wantsPlay) play(); },
  onPause: () => pause(),
  onPrevious: () => selectStation(current - 1, true),
  onNext: () => selectStation(current + 1, true)
});
let mediaTrack = "", mediaCover = "";
function showOnLockScreen(title, artist, cover) {
  const station = stations[current].name, track = `${station}\n${title}\n${artist}`;
  // Keep the cover while the same song is looked up again.
  if (track !== mediaTrack) { mediaTrack = track; mediaCover = ""; }
  if (cover !== undefined) mediaCover = cover;
  mediaSession.setTrack({ title, artist: artist ? `${artist} · ${station}` : station, station, cover: mediaCover });
}
function setPlayback(state, message) {
  playback = state;
  document.body.dataset.playback = state;
  const active = state === "playing" || state === "connecting";
  playBtn.textContent = active ? "Ⅱ" : "▶";
  playBtn.setAttribute("aria-label", active ? "Pause" : "Afspil");
  mediaSession.setPlaying(active);
  $("#playbackStatus").textContent = message || ({
    ready: "Klar til at spille", playing: "Du lytter live", connecting: "Forbinder…",
    paused: "En lille pause", error: "Ingen forbindelse · prøv afspil igen"
  })[state];
}
function stationFallbackData() {
  const station = stations[current];
  $("#cover").hidden = true;
  $("#stationMark").hidden = false;
  $("#stationMark").textContent = station.short;
  $("#trackLabel").textContent = "LIVE RADIO";
  $("#trackTitle").textContent = station.name;
  $("#trackArtist").textContent = "Din kanal, direkte fra studiet.";
  mediaSession.setTrack({ title: station.name, artist: station.subtitle, station: station.name, cover: "" });
}
async function loadNowPlaying() {
  const station = stations[current], request = ++metadataRequest;
  if (!station.meta) return;
  try {
    const response = await fetch(`/api/now-playing?station=${encodeURIComponent(station.meta)}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!response.ok) return;
    const data = await response.json();
    if (request !== metadataRequest || !data?.title) return;
    $("#trackLabel").textContent = data.live === false ? "SENEST SPILLET" : "SPILLER NU";
    $("#trackTitle").textContent = data.title;
    $("#trackArtist").textContent = data.artist || station.name;
    showOnLockScreen(data.title, data.artist || "");
    const cover = data.artist ? await getFreeCoverArt({ title: data.title, artist: data.artist, fallback: "" }) : "";
    if (request !== metadataRequest) return;
    const image = $("#cover");
    image.onload = () => {
      if (request !== metadataRequest) return;
      image.hidden = false;
      $("#stationMark").hidden = true;
      showOnLockScreen(data.title, data.artist || "", cover);
    };
    image.onerror = () => { image.hidden = true; $("#stationMark").hidden = false; };
    if (cover) image.src = cover;
    else { image.hidden = true; $("#stationMark").hidden = false; }
  } catch {}
}
function selectStation(index, autoplay = false) {
  stopStream();
  current = (index + stations.length) % stations.length;
  const station = stations[current];
  pausedAt = 0;
  savePreference("station", station.id);
  markStation();
  $("#stationTitle").textContent = station.name;
  $("#stationSubtitle").textContent = station.subtitle;
  audio.src = station.stream;
  audio.load();
  stationFallbackData();
  loadNowPlaying();
  setPlayback("ready");
  if (autoplay) play();
}

// wantsPlay is the listener's choice; the stream itself may drop and come back.
const RETRY_DELAYS = [1000, 3000, 5000, 10000, 20000, 30000], STALL_LIMIT = 20000;
const STALE_PAUSE = 10000;
let wantsPlay = false, pausedAt = 0, retryTimer = 0, retryCount = 0, lastPosition = 0, lastProgress = 0;
function stopStream() {
  wantsPlay = false;
  ++playRequest;
  clearTimeout(retryTimer);
  retryTimer = retryCount = 0;
}
async function startStream(fresh) {
  const request = ++playRequest;
  clearTimeout(retryTimer);
  retryTimer = 0;
  if (fresh) { audio.src = stations[current].stream; audio.load(); }
  lastPosition = audio.currentTime;
  lastProgress = Date.now();
  try {
    await audio.play();
    if (request === playRequest) setPlayback("playing");
  } catch (error) {
    if (request !== playRequest || error.name === "AbortError") return;
    // Browsers can require a tap before sound; retrying cannot fix that.
    if (error.name === "NotAllowedError") { stopStream(); setPlayback("error", "Tryk på afspil for at høre radio"); }
    else reconnect();
  }
}
function reconnect() {
  if (!wantsPlay || retryTimer) return;
  ++playRequest;
  const delay = RETRY_DELAYS[Math.min(retryCount++, RETRY_DELAYS.length - 1)];
  setPlayback("connecting", retryCount > 3 ? "Ingen forbindelse · prøver igen" : "Forbinder igen…");
  retryTimer = setTimeout(() => startStream(true), delay);
}
function retryNow() { if (wantsPlay && retryTimer) startStream(true); }
function play() {
  stopStream();
  wantsPlay = true;
  setPlayback("connecting");
  // After a longer pause the buffer holds old radio, so connect to the live stream again.
  const stale = pausedAt > 0 && Date.now() - pausedAt > STALE_PAUSE;
  pausedAt = 0;
  startStream(stale || Boolean(audio.error) || audio.ended);
}
function pause(message) { stopStream(); audio.pause(); pausedAt = Date.now(); setPlayback("paused", message); }
playBtn.addEventListener("click", () => wantsPlay ? pause() : play());
$("#prevBtn").addEventListener("click", () => selectStation(current - 1, wantsPlay));
$("#nextBtn").addEventListener("click", () => selectStation(current + 1, wantsPlay));
audio.addEventListener("playing", () => { if (audio.paused) return; wantsPlay = true; setPlayback("playing"); });
audio.addEventListener("pause", () => {
  // A dropped stream also pauses. Only a pause from the device should stop the radio.
  if (!wantsPlay || !audio.paused || audio.ended || audio.error || retryTimer) return;
  stopStream();
  pausedAt = Date.now();
  setPlayback("paused");
});
audio.addEventListener("waiting", () => { if (wantsPlay && !retryTimer) setPlayback("connecting"); });
audio.addEventListener("error", reconnect);
audio.addEventListener("ended", reconnect);
window.addEventListener("online", retryNow);
document.addEventListener("visibilitychange", () => { if (!document.hidden) retryNow(); });
setInterval(() => {
  if (!wantsPlay || retryTimer) return;
  if (audio.currentTime !== lastPosition) { lastPosition = audio.currentTime; lastProgress = Date.now(); retryCount = 0; }
  else if (Date.now() - lastProgress >= STALL_LIMIT) reconnect();
}, 5000);
function setVolume(value) {
  volume = value;
  if (volume > 0) lastVolume = volume;
  audio.volume = volume * fade;
  // Do not remember mute, or the radio would start silent next time.
  if (volume > 0) savePreference("volume", volume);
  $("#volume").value = volume;
  $("#volumeValue").textContent = `${Math.round(volume * 100)}%`;
  $("#muteBtn").textContent = volume === 0 ? "🔇" : volume < .45 ? "🔉" : "🔊";
  $("#muteBtn").setAttribute("aria-label", volume === 0 ? "Slå lyd til" : "Slå lyd fra");
  $("#muteBtn").setAttribute("aria-pressed", String(volume === 0));
}
$("#volume").addEventListener("input", (event) => {
  setVolume(Number(event.target.value));
});
$("#muteBtn").addEventListener("click", () => {
  setVolume(volume > 0 ? 0 : lastVolume);
});
const savedVolume = Number(readPreference("volume", ".72"));
setVolume(savedVolume > 0 && savedVolume <= 1 ? savedVolume : .72);
const sleepTimer = initSleepTimer({
  onFade: (factor) => { fade = factor; audio.volume = volume * fade; },
  onExpire: () => { if (wantsPlay) pause("Slukket af sluk-timeren"); }
});
setInterval(loadNowPlaying, 30000);

const weatherCodes = { 0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️", 51: "🌦️", 53: "🌦️", 55: "🌧️", 56: "🧊", 57: "🧊", 61: "🌧️", 63: "🌧️", 65: "🌧️", 66: "🧊", 67: "🧊", 71: "🌨️", 73: "🌨️", 75: "❄️", 77: "🌨️", 80: "🌦️", 81: "🌧️", 82: "⛈️", 85: "🌨️", 86: "❄️", 95: "⛈️", 96: "⛈️", 99: "⛈️" };
const weatherDescriptions = { 0: "Sol", 1: "Mest sol", 2: "Let skyet", 3: "Skyet", 45: "Tåge", 48: "Rimtåge", 51: "Støvregn", 53: "Støvregn", 55: "Støvregn", 56: "Isslag", 57: "Isslag", 61: "Regn", 63: "Regn", 65: "Kraftig regn", 66: "Isslag", 67: "Isslag", 71: "Sne", 73: "Sne", 75: "Kraftig sne", 77: "Kornsne", 80: "Regnbyger", 81: "Regnbyger", 82: "Kraftige byger", 85: "Snebyger", 86: "Kraftige snebyger", 95: "Torden", 96: "Torden med hagl", 99: "Torden med hagl" };
const weatherHour = new Intl.DateTimeFormat("da-DK", { hour: "2-digit", timeZone: "Europe/Copenhagen" });
const weatherDate = new Intl.DateTimeFormat("da-DK", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Copenhagen" });
function weatherNumber(value) { return Number.isFinite(value) ? Math.round(value) : "–"; }
function weatherSymbol(code, isDay = 1) {
  if (isDay === 0 && (code === 0 || code === 1)) return { icon: "🌙", text: "Klar nat" };
  return { icon: weatherCodes[code] || "🌡️", text: weatherDescriptions[code] || "Vejrudsigt" };
}
function weatherIcon(code, isDay) {
  const { icon, text } = weatherSymbol(code, isDay);
  return `<span class="weather-icon" role="img" aria-label="${text}">${icon}</span>`;
}
// The slideshow has no "updated" time, so it hides weather that is too old to trust.
function updateSlideshowWeather() {
  $("#screensaverWeather").hidden = !$("#showWeather").checked || Date.now() - lastWeatherUpdate > 2 * 60 * 60 * 1000;
}
function updateWeatherScroll() {
  const hours = $("#weatherHours");
  if (!hours) return;
  $("#weatherPrevious").disabled = hours.scrollLeft < 2;
  $("#weatherNext").disabled = hours.scrollLeft + hours.clientWidth >= hours.scrollWidth - 2;
}
const WEATHER_RETRY_DELAYS = [5000, 15000, 60000];
let weatherLoading = false, lastWeatherUpdate = 0, weatherRetryTimer = 0, weatherFailures = 0;
async function loadWeather() {
  if (weatherLoading) return;
  weatherLoading = true;
  clearTimeout(weatherRetryTimer);
  $("#weather").setAttribute("aria-busy", "true");
  $("#retryWeather").hidden = true;
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=55.0708&longitude=14.91978&current=temperature_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FCopenhagen&timeformat=unixtime&forecast_days=2&forecast_hours=25", { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("Weather unavailable");
    const data = await response.json();
    if (!Number.isFinite(data.current?.time) || !data.hourly?.time?.length) throw new Error("Invalid weather");
    const now = data.current.time, end = now + 24 * 60 * 60;
    const futureHours = data.hourly.time.map((time, index) => ({ time, index })).filter(({ time }) => time > now && time <= end);
    if (futureHours.length < 24) throw new Error("Incomplete hourly forecast");
    const currentHour = data.hourly.time.findLastIndex((time) => time <= now);
    const hours = [{ time: now, index: currentHour, current: true }, ...futureHours.filter((_, index) => (index + 1) % 3 === 0)];
    const previousScroll = $("#weatherHours")?.scrollLeft || 0;
    const tomorrow = data.daily?.time?.length > 1 ? `<div class="weather-tomorrow">${weatherIcon(data.daily.weather_code?.[1])}<div><h3>I morgen</h3><p>${weatherDescriptions[data.daily.weather_code?.[1]] || "Vejrudsigt"} · ${weatherNumber(data.daily.precipitation_probability_max?.[1])}% regn</p></div><span class="tomorrow-temp" aria-label="Laveste ${weatherNumber(data.daily.temperature_2m_min?.[1])}, højeste ${weatherNumber(data.daily.temperature_2m_max?.[1])} grader">${weatherNumber(data.daily.temperature_2m_min?.[1])}–${weatherNumber(data.daily.temperature_2m_max?.[1])}°</span></div>` : "";
    $("#weather").innerHTML = `<div class="weather-toolbar"><h3>Næste 24 timer<span>Hver 3. time</span></h3><div><button id="weatherPrevious" class="small-icon" type="button" aria-label="Vis tidligere timer" aria-controls="weatherHours" disabled>←</button><button id="weatherNext" class="small-icon" type="button" aria-label="Vis senere timer" aria-controls="weatherHours">→</button></div></div><ol id="weatherHours" class="weather-hours" tabindex="0" aria-label="Vejret i 3-timers intervaller de næste 24 timer. Rul til siden for flere tidspunkter.">${hours.map(({ time, index, current }) => {
      const date = new Date(time * 1000);
      const code = current ? data.current.weather_code : data.hourly.weather_code?.[index];
      return `<li class="weather-card${current ? " weather-now" : ""}"><time class="weather-day" datetime="${date.toISOString()}" title="${weatherDate.format(date)} kl. ${weatherHour.format(date)}">${current ? "Nu" : weatherHour.format(date)}</time>${weatherIcon(code, current ? data.current.is_day : data.hourly.is_day?.[index])}<span class="weather-temp">${weatherNumber(current ? data.current.temperature_2m : data.hourly.temperature_2m?.[index])}°</span><small aria-label="${weatherNumber(data.hourly.precipitation_probability?.[index])} procent sandsynlighed for nedbør">${weatherNumber(data.hourly.precipitation_probability?.[index])}% regn</small></li>`;
    }).join("")}</ol>${tomorrow}`;
    $("#weatherHours").scrollLeft = previousScroll;
    $("#weatherHours").addEventListener("scroll", updateWeatherScroll, { passive: true });
    updateWeatherScroll();
    lastWeatherUpdate = Date.now();
    weatherFailures = 0;
    const symbol = weatherSymbol(data.current.weather_code, data.current.is_day);
    $("#screensaverWeather").innerHTML = `<span class="screensaver-weather-icon" aria-hidden="true">${symbol.icon}</span><strong>${weatherNumber(data.current.temperature_2m)}°</strong><span class="screensaver-weather-text">${symbol.text}</span>`;
    updateSlideshowWeather();
    const updated = new Intl.DateTimeFormat("da-DK", { hour: "2-digit", minute: "2-digit" }).format(new Date(lastWeatherUpdate));
    $("#weatherUpdated").textContent = `Vind ${weatherNumber(data.current.wind_speed_10m)} km/t · opdateret ${updated}`;
  } catch {
    if (!lastWeatherUpdate) $("#weather").innerHTML = '<p class="loading-text">Vejret lader vente på sig.<br>Prøv igen om et øjeblik.</p>';
    $("#weatherUpdated").textContent = lastWeatherUpdate ? `Kunne ikke opdatere · senest ${new Intl.DateTimeFormat("da-DK", { hour: "2-digit", minute: "2-digit" }).format(new Date(lastWeatherUpdate))}` : "Kunne ikke hente vejret";
    $("#retryWeather").hidden = false;
    const delay = WEATHER_RETRY_DELAYS[Math.min(weatherFailures++, WEATHER_RETRY_DELAYS.length - 1)];
    weatherRetryTimer = setTimeout(() => { if (!document.hidden) loadWeather(); }, delay);
  } finally { weatherLoading = false; $("#weather").setAttribute("aria-busy", "false"); }
}
$("#retryWeather").addEventListener("click", loadWeather);
$("#weather").addEventListener("click", (event) => {
  const button = event.target.closest("#weatherPrevious, #weatherNext");
  if (!button) return;
  const hours = $("#weatherHours");
  hours.scrollBy({ left: (button.id === "weatherNext" ? 1 : -1) * hours.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
});
window.addEventListener("resize", updateWeatherScroll);
loadWeather();
setInterval(() => { if (!document.hidden) loadWeather(); }, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - lastWeatherUpdate >= 60000) loadWeather();
});
window.addEventListener("online", loadWeather);

const DB_NAME = "stueradio-photos", STORE = "photos";
function openPhotoDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function getPhotos() {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readonly");
    const request = transaction.objectStore(STORE).getAll();
    transaction.oncomplete = () => { database.close(); resolve(request.result); };
    transaction.onerror = () => { database.close(); reject(transaction.error); };
  });
}
async function addPhotos(files) {
  const database = await openPhotoDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, "readwrite");
    for (const file of files) transaction.objectStore(STORE).add({ blob: file, name: file.name });
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onabort = transaction.onerror = () => { database.close(); reject(transaction.error); };
  });
}
function activePhotos() { return photoSource === "google" ? albumPhotoUrls : photoUrls; }
function renderPhoto() {
  const photos = activePhotos();
  $("#photoCount").textContent = photos.length ? `${photoIndex + 1} / ${photos.length} · ${photoSource === "google" ? "Google Fotos" : "kun på denne enhed"}` : photoSource === "google" ? "Google Fotos" : "Kun på denne enhed";
  photoExperience?.refresh();
}
async function refreshPhotos() {
  const rows = await getPhotos();
  photoUrls.forEach(URL.revokeObjectURL);
  photoUrls = rows.map((row) => URL.createObjectURL(row.blob));
  photoIndex = Math.min(photoIndex, Math.max(0, activePhotos().length - 1));
  renderPhoto();
}
function nextPhoto(direction = 1) {
  const photos = activePhotos();
  if (!photos.length) return;
  photoIndex = (photoIndex + direction + photos.length) % photos.length;
  $("#photoStatus").textContent = "";
  renderPhoto();
}
$("#addPhotosBtn").addEventListener("click", () => $("#photoInput").click());
$("#photoInput").addEventListener("change", async (event) => {
  const files = [...event.target.files].filter((file) => file.type.startsWith("image/"));
  if (!files.length) return;
  $("#addPhotosBtn").disabled = true;
  $("#photoStatus").textContent = "Gemmer dine billeder…";
  try {
    await addPhotos(files);
    selectPhotoSource("local");
    await refreshPhotos();
    $("#photoStatus").textContent = "";
  } catch { $("#photoStatus").textContent = "Billederne kunne ikke gemmes. Kontrollér, at der er plads på enheden, og prøv igen."; }
  finally { event.target.value = ""; $("#addPhotosBtn").disabled = false; }
});
refreshPhotos().catch(() => { $("#photoStatus").textContent = "Billedrammen kræver adgang til browserens lokale lager."; });

function selectPhotoSource(source) {
  photoSource = source === "google" ? "google" : "local";
  savePreference("photo-source", photoSource);
  $("#photoSource").value = photoSource;
  photoIndex = 0;
  $("#photoStatus").textContent = "";
  renderPhoto();
}
function openAlbums() { toggleSettings(true); $("#album1").focus(); }
$("#photoSource").addEventListener("change", (event) => selectPhotoSource(event.target.value));
selectPhotoSource(readPreference("photo-source", "local"));
initPhotoAlbums({
  onSelect: selectPhotoSource,
  onPhotos(photos) {
    const current = activePhotos()[photoIndex];
    // Mix albums once per update; subsequent next/previous steps stay predictable.
    const mixed = [...photos];
    for (let i = mixed.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mixed[i], mixed[j]] = [mixed[j], mixed[i]]; }
    albumPhotoUrls = mixed;
    if (photoSource === "google") {
      photoIndex = Math.max(0, albumPhotoUrls.indexOf(current));
      renderPhoto();
    }
  }
});

function toggleSettings(open) {
  $("#settings").hidden = !open;
  $("#settingsBtn").setAttribute("aria-expanded", String(open));
  if (open) $("#photoInterval").focus();
  else $("#settingsBtn").focus();
}
$("#settingsBtn").addEventListener("click", () => toggleSettings($("#settings").hidden));
$("#closeSettings").addEventListener("click", () => toggleSettings(false));
$("#settings").addEventListener("keydown", (event) => { if (event.key === "Escape") toggleSettings(false); });
const savedInterval = readPreference("photo-interval", "12000");
if (["12000", "30000", "60000", "0"].includes(savedInterval)) $("#photoInterval").value = savedInterval;
$("#photoInterval").addEventListener("change", () => savePreference("photo-interval", $("#photoInterval").value));
$("#showWeather").checked = readPreference("show-weather", "true") !== "false";
$("#weatherPanel").hidden = !$("#showWeather").checked;
$("#showWeather").addEventListener("change", () => { $("#weatherPanel").hidden = !$("#showWeather").checked; savePreference("show-weather", $("#showWeather").checked); updateSlideshowWeather(); });
photoExperience = initPhotoExperience({ getPhotos: activePhotos, getIndex: () => photoIndex, onNext: nextPhoto, onEmpty: openAlbums });
function updateNavigation() {
  const target = "#radio";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const active = link.getAttribute("href") === target;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("hashchange", updateNavigation);
updateNavigation();
$("#fullscreenBtn").hidden = !document.fullscreenEnabled;
$("#fullscreenBtn").addEventListener("click", async () => {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); } catch {}
});
document.addEventListener("fullscreenchange", () => {
  $("#fullscreenBtn").setAttribute("aria-label", document.fullscreenElement ? "Forlad fuld skærm" : "Fuld skærm");
});
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); deferredInstall = event; $("#installBtn").hidden = false; });
$("#installBtn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  try { await deferredInstall.prompt(); await deferredInstall.userChoice; }
  finally { deferredInstall = null; $("#installBtn").hidden = true; }
});
initAppUpdates({ canReload: () => !wantsPlay && !sleepTimer.isActive() && $("#settings").hidden });
const savedStation = readPreference("station", "");
renderStations();
selectStation(Math.max(0, stations.findIndex((station) => station.id === savedStation)));
function updateChromeTime() {
  const now = new Date();
  for (const clock of [$("#clock"), $("#screensaverClock")]) {
    clock.textContent = new Intl.DateTimeFormat("da-DK", { hour: "2-digit", minute: "2-digit" }).format(now);
    clock.dateTime = now.toISOString();
  }
  $("#dateLabel").textContent = $("#screensaverDate").textContent = new Intl.DateTimeFormat("da-DK", { weekday: "long", day: "numeric", month: "long" }).format(now);
  updateSlideshowWeather();
}
updateChromeTime();
setInterval(() => { updateChromeTime(); updateSeason(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) updateChromeTime(); });
