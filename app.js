const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const LS_KEY = "linkloot.v1";
const TAGS = ["Prêmio", "Código", "Moedas", "Item", "Evento", "Outro"];
const TAG_ICONS = { Prêmio: "🎁", Código: "🔑", Moedas: "🪙", Item: "🎒", Evento: "📅", Outro: "🔗" };
const DEFAULT_SETTINGS = {
  gameName: "Coin Master",
  autoPull: true,
  lastPull: null,
  lastPush: null,
  mode: "public",
  themeMode: "system",
  seed: "#7c5cff",
  collected: {},
  lastRemoteStamp: null,
  github: {
    rawUrl: "https://raw.githubusercontent.com/raphaffzyz/kaboom-/main/links.json",
    owner: "raphaffzyz",
    repo: "kaboom-",
    branch: "main",
    path: "links.json",
    token: "",
  },
};

const ui = { view: "links", filter: "all", editingId: null, menuId: null, busy: false };
const APP_BUILD = 4;
const updateState = { links: false, app: false };
const DEMO = new URLSearchParams(location.search).get("demo") === "1";
const isAdmin = () => state.settings.mode === "admin";
const collectedKey = (link) => normalizeUrl(link.url);
const isCollected = (link) => !!state.settings.collected[collectedKey(link)];

function markCollected(link) {
  const key = collectedKey(link);
  if (state.settings.collected[key]) return;
  state.settings.collected[key] = new Date().toISOString();
  save();
  renderAll();
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return {
        links: Array.isArray(data.links) ? data.links : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(data.settings || {}),
          github: { ...DEFAULT_SETTINGS.github, ...((data.settings || {}).github || {}) },
        },
      };
    }
  } catch (error) {}
  return { links: [], settings: structuredClone(DEFAULT_SETTINGS) };
}

const state = loadState();

function save() {
  if (DEMO) return;
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function demoLinks() {
  const now = Date.now();
  const iso = (minutesAgo) => new Date(now - minutesAgo * 60000).toISOString();
  const day = (offset) => new Date(now + offset * 86400000).toISOString().slice(0, 10);
  return [
    {
      id: uid(),
      url: "https://www.facebook.com/jogooficial/posts/100-moedas-gratis",
      title: "100 moedas grátis no lançamento da temporada",
      notes: "Resgatar até o fim da semana pelo link do post.",
      tag: "Moedas",
      expiresAt: day(2),
      status: "active",
      favorite: true,
      addedAt: iso(35),
      updatedAt: iso(35),
    },
    {
      id: uid(),
      url: "https://www.facebook.com/jogooficial/posts/codigo-boas-vindas",
      title: "Código de boas-vindas: BEMVINDO2026",
      notes: "",
      tag: "Código",
      expiresAt: day(10),
      status: "active",
      favorite: false,
      addedAt: iso(60 * 26),
      updatedAt: iso(60 * 26),
    },
    {
      id: uid(),
      url: "https://www.facebook.com/jogooficial/posts/baú-lendário",
      title: "Baú lendário por tempo limitado",
      notes: "Abrir o link pelo app do jogo.",
      tag: "Item",
      expiresAt: day(-1),
      status: "active",
      favorite: false,
      addedAt: iso(60 * 24 * 4),
      updatedAt: iso(60 * 24 * 4),
    },
    {
      id: uid(),
      url: "https://www.facebook.com/jogooficial/posts/evento-de-natal",
      title: "Recompensa do evento de Natal",
      notes: "",
      tag: "Evento",
      expiresAt: "",
      status: "claimed",
      favorite: false,
      addedAt: iso(60 * 24 * 9),
      updatedAt: iso(60 * 24 * 8),
    },
  ];
}

const uid = () =>
  crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const slug = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function normalizeUrl(input) {
  let value = String(input || "").trim();
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;
  try {
    const url = new URL(value);
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "igshid", "ref", "ref_src"].forEach(
      (param) => url.searchParams.delete(param)
    );
    url.hash = "";
    let out = url.toString();
    if (!url.search) out = out.replace(/\/$/, "");
    return out;
  } catch (error) {
    return value;
  }
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (error) {
    return url;
  }
}

function fmtRelative(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function fmtDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function expiryDate(link) {
  if (!link.expiresAt) return null;
  const raw = link.expiresAt;
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T23:59:59") : new Date(raw);
}

function isExpired(link) {
  const end = expiryDate(link);
  return !!end && end.getTime() < Date.now();
}

function isNew(link) {
  if (!link.addedAt) return false;
  return Date.now() - new Date(link.addedAt).getTime() < 7 * 86400000;
}

function expiresLabel(link) {
  const end = expiryDate(link);
  if (!end) return "";
  const days = Math.ceil((end.getTime() - Date.now()) / 86400000);
  if (days < 0) return "Expirado";
  if (days === 0) return "Expira hoje";
  if (days === 1) return "Expira amanhã";
  if (days <= 7) return `Expira em ${days} dias`;
  return `Válido até ${fmtDate(link.expiresAt)}`;
}

function defaultTitle(link) {
  return hostOf(link.url);
}

const FILTERS = [
  { id: "all", label: "Todos" },
  { id: "new", label: "Novos" },
  { id: "collected", label: "Coletados" },
  { id: "expired", label: "Expirados" },
];

function renderGameName() {
  $("#gameNameLabel").textContent = state.settings.gameName || "Coin Master";
  document.title = `Spin Link · ${state.settings.gameName || "Coin Master"}`;
}

function renderStats() {
  const active = state.links.filter((l) => !isCollected(l) && !isExpired(l)).length;
  const fresh = state.links.filter((l) => isNew(l) && !isCollected(l)).length;
  const collected = state.links.filter((l) => isCollected(l)).length;
  $("#stats").innerHTML = `
    <div class="stat"><strong>${active}</strong><span>Ativos</span></div>
    <div class="stat hot"><strong>${fresh}</strong><span>Novos</span></div>
    <div class="stat ok"><strong>${collected}</strong><span>Coletados</span></div>`;
}

function renderChips() {
  $("#filterChips").innerHTML = FILTERS.map(
    (filter) =>
      `<button class="chip ${ui.filter === filter.id ? "active" : ""}" data-filter="${filter.id}">${filter.label}</button>`
  ).join("");
}

function filteredLinks() {
  return state.links
    .filter((link) => {
      const expired = isExpired(link);
      if (ui.filter === "new" && !(isNew(link) && !isCollected(link))) return false;
      if (ui.filter === "collected" && !isCollected(link)) return false;
      if (ui.filter === "expired" && !expired) return false;
      return true;
    })
    .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
}

function cardHtml(link) {
  const expired = isExpired(link);
  const collected = isCollected(link);
  const admin = isAdmin();
  const tag = TAGS.includes(link.tag) ? link.tag : "Prêmio";
  const expLabel = expiresLabel(link);
  const badges = [
    isNew(link) && !collected ? '<span class="badge new">Novo</span>' : "",
    expLabel ? `<span class="badge ${expired ? "warn" : "gold"}">${esc(expLabel)}</span>` : "",
    collected ? '<span class="badge ok">Já coletado</span>' : "",
  ].join("");

  return `
  <article class="link-card ${collected ? "is-collected" : ""} ${expired ? "expired" : ""}" data-id="${esc(link.id)}">
    <div class="card-top">
      <div class="reward-tile ${slug(tag)}">${TAG_ICONS[tag] || "🔗"}</div>
      <div class="card-titles" data-act="row">
        <h3 class="reward-title">${esc(link.title || defaultTitle(link))}</h3>
        <div class="card-sub">
          <span class="host">${esc(hostOf(link.url))}</span>
          <span class="dot-sep">${fmtRelative(link.addedAt)}</span>
        </div>
      </div>
    </div>
    <div class="badges">${badges}</div>
    <div class="card-actions">
      <button class="btn ${collected ? "collected" : "primary"} grow" data-act="open">${collected ? "Já coletado" : "Abrir link"}</button>
      <button class="btn icon soft" data-act="copy" aria-label="Copiar link">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>
      </button>
      <button class="btn icon ${collected ? "on" : "soft"}" data-act="collected" aria-label="${collected ? "Desmarcar coletado" : "Marcar como coletado"}">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12.5 5 5L20 6.5"/></svg>
      </button>
      ${admin ? `<button class="btn icon soft" data-act="menu" aria-label="Mais ações">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>
      </button>` : ""}
    </div>
  </article>`;
}

function renderList() {
  const links = filteredLinks();
  const list = $("#linkList");
  const empty = $("#emptyState");
  list.innerHTML = links.map(cardHtml).join("");
  if (links.length) {
    empty.classList.add("hidden");
    return;
  }
  let title = "Nenhum link por aqui";
  let text = isAdmin()
    ? "Compartilhe um post do Facebook para este app ou toque no + para adicionar um link de prêmio."
    : "Os links de prêmio aparecem aqui assim que forem publicados. Toque no ícone de sincronizar para atualizar.";
  if (ui.filter === "collected") {
    title = "Nada coletado ainda";
    text = "Abra um link para marcar como coletado; fica salvo neste aparelho.";
  } else if (ui.filter === "expired") {
    title = "Nenhum link expirado";
    text = "Os links com validade vencida aparecem aqui.";
  } else if (ui.filter === "new") {
    title = "Nenhum link novo";
    text = "Links adicionados nos últimos 7 dias aparecem aqui.";
  }
  $("#emptyTitle").textContent = title;
  $("#emptyText").textContent = text;
  empty.classList.remove("hidden");
}

function applyMode() {
  document.body.classList.toggle("admin-mode", isAdmin());
  if (!isAdmin() && ui.view !== "links") setView("links");
}

function hexToHsl(hex) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function paletteFromSeed(seed, dark) {
  const [h, s] = hexToHsl(seed);
  const sat = Math.min(Math.max(s, 50), 90);
  const hue = (offset) => (h + offset + 360) % 360;
  const hsl = (hh, ss, ll) => `hsl(${hh} ${ss}% ${ll}%)`;
  if (dark) {
    return {
      "--md-primary": hsl(h, sat, 78),
      "--md-on-primary": hsl(h, sat, 16),
      "--md-primary-container": hsl(h, Math.max(sat - 15, 30), 32),
      "--md-on-primary-container": hsl(h, 95, 92),
      "--md-secondary": hsl(h, 20, 80),
      "--md-secondary-container": hsl(h, 20, 28),
      "--md-on-secondary-container": hsl(h, 25, 90),
      "--md-tertiary": hsl(hue(60), sat, 80),
      "--md-tertiary-container": hsl(hue(60), 35, 30),
      "--md-on-tertiary-container": hsl(hue(60), 60, 90),
      "--md-background": hsl(h, 12, 7),
      "--md-surface": hsl(h, 12, 7),
      "--md-on-background": hsl(h, 12, 92),
      "--md-on-surface": hsl(h, 12, 92),
      "--md-surface-variant": hsl(h, 10, 30),
      "--md-on-surface-variant": hsl(h, 12, 80),
      "--md-outline": hsl(h, 8, 62),
      "--md-outline-variant": hsl(h, 8, 32),
      "--md-surface-container-lowest": hsl(h, 10, 5),
      "--md-surface-container-low": hsl(h, 10, 11),
      "--md-surface-container": hsl(h, 10, 14),
      "--md-surface-container-high": hsl(h, 9, 18),
      "--md-surface-container-highest": hsl(h, 9, 22),
      "--md-inverse-surface": hsl(h, 12, 92),
      "--md-inverse-on-surface": hsl(h, 12, 15),
    };
  }
  return {
    "--md-primary": hsl(h, sat, 38),
    "--md-on-primary": "#ffffff",
    "--md-primary-container": hsl(h, Math.max(sat - 20, 35), 89),
    "--md-on-primary-container": hsl(h, sat, 14),
    "--md-secondary": hsl(h, 15, 38),
    "--md-secondary-container": hsl(h, 22, 88),
    "--md-on-secondary-container": hsl(h, 20, 16),
    "--md-tertiary": hsl(hue(60), 30, 38),
    "--md-tertiary-container": hsl(hue(60), 40, 88),
    "--md-on-tertiary-container": hsl(hue(60), 30, 14),
    "--md-background": hsl(h, 25, 98),
    "--md-surface": hsl(h, 25, 98),
    "--md-on-background": hsl(h, 15, 12),
    "--md-on-surface": hsl(h, 15, 12),
    "--md-surface-variant": hsl(h, 18, 90),
    "--md-on-surface-variant": hsl(h, 12, 30),
    "--md-outline": hsl(h, 8, 48),
    "--md-outline-variant": hsl(h, 12, 78),
    "--md-surface-container-lowest": "#ffffff",
    "--md-surface-container-low": hsl(h, 25, 96),
    "--md-surface-container": hsl(h, 22, 94),
    "--md-surface-container-high": hsl(h, 20, 91),
    "--md-surface-container-highest": hsl(h, 18, 88),
    "--md-inverse-surface": hsl(h, 15, 20),
    "--md-inverse-on-surface": hsl(h, 20, 95),
  };
}

let appliedThemeProps = [];

function applyTheme() {
  const mode = state.settings.themeMode || "system";
  const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = mode === "dark" || (mode === "system" && systemDark);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const root = document.documentElement;
  appliedThemeProps.forEach((prop) => root.style.removeProperty(prop));
  appliedThemeProps = [];
  const seed = (state.settings.seed || "#7c5cff").toLowerCase();
  if (seed !== "#7c5cff") {
    for (const [key, value] of Object.entries(paletteFromSeed(seed, dark))) {
      root.style.setProperty(key, value);
      appliedThemeProps.push(key);
    }
  }
}

async function requestMonitorRun() {
  const gh = state.settings.github;
  if (!gh.token || !gh.owner || !gh.repo) {
    toast("Configure o token em Ajustes para solicitar");
    setView("settings");
    return;
  }
  try {
    const response = await fetch(
      `https://api.github.com/repos/${gh.owner}/${gh.repo}/actions/workflows/monitor.yml/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + gh.token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref: gh.branch || "main" }),
      }
    );
    if (response.status === 204) toast("Monitor solicitado — links novos aparecem em instantes");
    else toast("Falha ao solicitar (o token precisa de permissão Actions)");
  } catch (error) {
    toast("Falha de rede ao solicitar");
  }
}

function renderAll() {
  applyMode();
  renderGameName();
  renderStats();
  renderChips();
  renderList();
  renderSyncStatus();
}

function openSheet(id) {
  closeSheets();
  $("#sheetBackdrop").classList.remove("hidden");
  $("#" + id).classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeSheets() {
  $("#sheetBackdrop").classList.add("hidden");
  $$(".sheet").forEach((sheet) => sheet.classList.add("hidden"));
  document.body.style.overflow = "";
}

function openAddSheet(prefill = {}) {
  if (!isAdmin()) {
    toast("Entre no modo admin para adicionar links");
    return;
  }
  ui.editingId = prefill.id || null;
  $("#addSheetTitle").textContent = ui.editingId ? "Editar link" : "Novo link";
  $("#saveBtn").textContent = ui.editingId ? "Salvar alterações" : "Salvar link";
  $("#fId").value = ui.editingId || "";
  $("#fUrl").value = prefill.url || "";
  $("#fTitle").value = prefill.title || "";
  $("#fExpires").value = prefill.expiresAt ? String(prefill.expiresAt).slice(0, 10) : "";
  $("#fTag").value = TAGS.includes(prefill.tag) ? prefill.tag : "Prêmio";
  $("#fNotes").value = prefill.notes || "";
  openSheet("addSheet");
}

function openActions(id) {
  const link = state.links.find((l) => l.id === id);
  if (!link) return;
  ui.menuId = id;
  $("#actionsTitle").textContent = link.title || hostOf(link.url);
  const del = $('[data-action="delete"]', $("#actionsSheet"));
  del.classList.remove("confirm");
  del.textContent = "Excluir";
  openSheet("actionsSheet");
}

function adminConfigUrl() {
  const raw = state.settings.github.rawUrl || "";
  return raw ? raw.replace(/[^/]*$/, "admin.json") : "";
}

async function fetchAdminConfig() {
  const url = adminConfigUrl();
  if (!url) return null;
  try {
    const separator = url.includes("?") ? "&" : "?";
    const response = await fetch(url + separator + "_=" + Date.now(), { cache: "no-store" });
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    return null;
  }
}

function hexToBytes(hex) {
  return Uint8Array.from((hex.match(/../g) || []).map((pair) => parseInt(pair, 16)));
}

async function deriveHash(password, saltHex, iterations) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations, hash: "SHA-256" },
    key,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function openAdminSheet() {
  $("#adminUser").value = "";
  $("#adminPassword").value = "";
  openSheet("adminSheet");
  setTimeout(() => $("#adminUser").focus(), 250);
}

async function submitAdminLogin() {
  const user = $("#adminUser").value.trim();
  const password = $("#adminPassword").value;
  if (!user || !password) {
    toast("Preencha usuário e senha");
    return;
  }
  if (!crypto.subtle) {
    toast("Este navegador não suporta a verificação de login");
    return;
  }
  const config = await fetchAdminConfig();
  if (!config || !config.salt || !config.hash) {
    toast("Não consegui verificar o login (conexão ou admin.json)");
    return;
  }
  const hash = await deriveHash(password, config.salt, Number(config.iterations) || 210000);
  if (user === config.user && hash === config.hash) {
    state.settings.mode = "admin";
    save();
    closeSheets();
    renderAll();
    toast("Modo admin ativado");
  } else {
    toast("Usuário ou senha incorretos");
  }
}

let toastTimer;
function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.add("hidden"), 2600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copiado");
  } catch (error) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    toast("Copiado");
  }
}

function sanitizeLink(raw) {
  const tag = TAGS.includes(raw.tag) ? raw.tag : "Prêmio";
  return {
    id: String(raw.id || uid()),
    url: normalizeUrl(raw.url),
    title: String(raw.title || "").slice(0, 120),
    notes: String(raw.notes || "").slice(0, 500),
    tag,
    expiresAt: typeof raw.expiresAt === "string" ? raw.expiresAt.slice(0, 10) : "",
    status: raw.status === "claimed" ? "claimed" : "active",
    favorite: !!raw.favorite,
    addedAt: raw.addedAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

function setBusy(busy) {
  ui.busy = busy;
  $("#syncBtn").classList.toggle("spinning", busy);
  renderSyncStatus();
}

function linksFingerprint(links) {
  const parts = links.map((link) => `${normalizeUrl(link.url)}@${link.updatedAt || link.addedAt || ""}`).sort();
  let hash = 2166136261;
  for (const char of parts.join("|")) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function renderUpdateBadge() {
  const count = (updateState.links ? 1 : 0) + (updateState.app ? 1 : 0);
  const badge = $("#updateBadge");
  badge.textContent = String(count);
  badge.classList.toggle("hidden", count === 0);
}

async function checkLinksUpdate() {
  const gh = state.settings.github;
  if (!gh.rawUrl) return;
  try {
    const separator = gh.rawUrl.includes("?") ? "&" : "?";
    const response = await fetch(gh.rawUrl + separator + "_=" + Date.now(), { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    const incoming = (Array.isArray(data) ? data : Array.isArray(data.links) ? data.links : [])
      .map(sanitizeLink)
      .filter((link) => link.url);
    const remoteStamp = linksFingerprint(incoming);
    if (!state.settings.lastRemoteStamp) {
      updateState.links = remoteStamp !== linksFingerprint(state.links);
      state.settings.lastRemoteStamp = remoteStamp;
      save();
    } else {
      updateState.links = remoteStamp !== state.settings.lastRemoteStamp;
    }
  } catch (error) {}
  renderUpdateBadge();
}

async function checkAppUpdate() {
  try {
    const response = await fetch("./version.json?_=" + Date.now(), { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    updateState.app = (Number(data.version) || 0) > APP_BUILD;
  } catch (error) {}
  renderUpdateBadge();
}

function checkForUpdates() {
  checkAppUpdate();
  if (state.settings.autoPull) checkLinksUpdate();
}

async function pull({ silent = false } = {}) {
  const gh = state.settings.github;
  if (!gh.rawUrl) {
    if (!silent) {
      toast("Configure a URL do links.json em Ajustes");
      setView("settings");
    }
    return;
  }
  setBusy(true);
  try {
    const separator = gh.rawUrl.includes("?") ? "&" : "?";
    const response = await fetch(gh.rawUrl + separator + "_=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    const incoming = (Array.isArray(data) ? data : Array.isArray(data.links) ? data.links : [])
      .map(sanitizeLink)
      .filter((link) => link.url);
    let added = 0;
    let updated = 0;
    for (const item of incoming) {
      const existing =
        state.links.find((l) => normalizeUrl(l.url) === item.url) || state.links.find((l) => l.id === item.id);
      if (!existing) {
        if (!state.links.some((l) => normalizeUrl(l.url) === item.url)) {
          state.links.push(item);
          added++;
        }
      } else if (String(item.updatedAt) > String(existing.updatedAt || "")) {
        Object.assign(existing, item, {
          id: existing.id,
          favorite: existing.favorite || item.favorite,
          status: existing.status === "claimed" ? "claimed" : item.status,
        });
        updated++;
      }
    }
    state.settings.lastPull = new Date().toISOString();
    state.settings.lastRemoteStamp = linksFingerprint(incoming);
    updateState.links = false;
    renderUpdateBadge();
    save();
    renderAll();
    if (!silent) toast(added || updated ? `${added} novo(s), ${updated} atualizado(s)` : "Tudo em dia");
  } catch (error) {
    if (!silent) toast("Falha ao baixar: " + error.message);
  } finally {
    setBusy(false);
  }
}

function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary);
}

async function push() {
  const gh = state.settings.github;
  if (!gh.token || !gh.owner || !gh.repo) {
    toast("Preencha usuário, repositório e token em Ajustes");
    setView("settings");
    return;
  }
  const branch = gh.branch || "main";
  const path = (gh.path || "links.json").split("/").map(encodeURIComponent).join("/");
  const api = `https://api.github.com/repos/${gh.owner}/${gh.repo}/contents/${path}`;
  const headers = {
    Authorization: "Bearer " + gh.token,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  setBusy(true);
  try {
    let sha;
    const current = await fetch(api + "?ref=" + encodeURIComponent(branch), { headers });
    if (current.ok) {
      sha = (await current.json()).sha;
    } else if (current.status !== 404) {
      throw new Error("GitHub " + current.status);
    }
    const payload = {
      updatedAt: new Date().toISOString(),
      game: state.settings.gameName,
      links: [...state.links].sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt))),
    };
    const body = {
      message: "Atualiza links de prêmios",
      content: b64(JSON.stringify(payload, null, 2)),
      branch,
    };
    if (sha) body.sha = sha;
    const put = await fetch(api, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!put.ok) throw new Error("GitHub " + put.status + " " + (await put.text()).slice(0, 100));
    if (!gh.rawUrl) {
      gh.rawUrl = `https://raw.githubusercontent.com/${gh.owner}/${gh.repo}/${branch}/${gh.path || "links.json"}`;
    }
    state.settings.lastPush = new Date().toISOString();
    save();
    renderAll();
    toast("Publicado no GitHub");
  } catch (error) {
    toast("Falha ao publicar: " + error.message);
  } finally {
    setBusy(false);
  }
}

function renderSyncStatus() {
  const gh = state.settings.github;
  const configured = !!gh.rawUrl;
  $("#syncDot").className = "dot " + (ui.busy ? "busy" : configured ? "ok" : "warn");
  $("#syncStatusTitle").textContent = ui.busy ? "Sincronizando…" : configured ? "Conectado ao GitHub" : "Não configurado";
  $("#syncStatusText").textContent = configured
    ? gh.rawUrl.replace(/^https?:\/\//, "").slice(0, 52)
    : "Configure o repositório em Ajustes.";
  const meta = [`<span class="meta-pill">${state.links.length} links</span>`];
  if (state.settings.lastPull) meta.push(`<span class="meta-pill">Baixado ${fmtRelative(state.settings.lastPull)}</span>`);
  if (state.settings.lastPush) meta.push(`<span class="meta-pill">Publicado ${fmtRelative(state.settings.lastPush)}</span>`);
  $("#syncMeta").innerHTML = meta.join("");
}

function setView(view) {
  if (!isAdmin() && view !== "links") return;
  ui.view = view;
  $$(".view").forEach((element) => element.classList.toggle("hidden", element.id !== "view-" + view));
  if (view === "settings") fillSettings();
  if (view === "cloud") renderSyncStatus();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function fillSettings() {
  const settings = state.settings;
  $$("#themeModeGroup [data-theme-mode]").forEach((button) =>
    button.classList.toggle("active", button.dataset.themeMode === (settings.themeMode || "system"))
  );
  $$("#seedGroup [data-seed]").forEach((button) =>
    button.classList.toggle("active", button.dataset.seed.toLowerCase() === (settings.seed || "#7c5cff").toLowerCase())
  );
  $("#sGameName").value = settings.gameName || "";
  $("#sRawUrl").value = settings.github.rawUrl || "";
  $("#sOwner").value = settings.github.owner || "";
  $("#sRepo").value = settings.github.repo || "";
  $("#sBranch").value = settings.github.branch || "";
  $("#sPath").value = settings.github.path || "";
  $("#sToken").value = settings.github.token || "";
  $("#sAutoPull").checked = !!settings.autoPull;
}

function exportBackup() {
  const data = {
    updatedAt: new Date().toISOString(),
    game: state.settings.gameName,
    links: state.links,
    collected: state.settings.collected,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = "links.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 2000);
  toast("Backup exportado");
}

function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      const incoming = (Array.isArray(data) ? data : Array.isArray(data.links) ? data.links : [])
        .map(sanitizeLink)
        .filter((link) => link.url);
      let added = 0;
      for (const item of incoming) {
        const existing = state.links.find((l) => normalizeUrl(l.url) === item.url);
        if (!existing) {
          state.links.push(item);
          added++;
        } else if (String(item.updatedAt) > String(existing.updatedAt || "")) {
          Object.assign(existing, item, { id: existing.id });
        }
      }
      if (data.collected && typeof data.collected === "object" && !Array.isArray(data.collected)) {
        state.settings.collected = { ...state.settings.collected, ...data.collected };
      }
      save();
      renderAll();
      toast(`Importados: ${added} novo(s)`);
    } catch (error) {
      toast("Arquivo inválido");
    }
  };
  reader.readAsText(file);
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

function handleShareParams() {
  const params = new URLSearchParams(location.search);
  if (params.get("add") === "1") {
    history.replaceState({}, "", location.pathname);
    openAddSheet();
    return;
  }
  const title = params.get("title") || "";
  const text = params.get("text") || "";
  const sharedUrl = params.get("url") || "";
  if (!title && !text && !sharedUrl) return;
  const combined = [sharedUrl, text, title].filter(Boolean).join(" ");
  const match = combined.match(/https?:\/\/[^\s]+/);
  const url = match ? match[0].replace(/[)\].,;!?]+$/, "") : "";
  const cleanTitle = [title, text]
    .filter(Boolean)
    .join(" ")
    .replace(match ? match[0] : "", "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  history.replaceState({}, "", location.pathname);
  openAddSheet({ url, title: cleanTitle });
  toast("Link recebido pelo compartilhamento");
}

let deferredPrompt = null;

function init() {
  if (DEMO && !state.links.length) {
    state.links = demoLinks();
    const done = state.links.find((link) => link.status === "claimed");
    if (done) state.settings.collected[normalizeUrl(done.url)] = new Date().toISOString();
  }
  applyTheme();
  renderAll();

  $("#tabbar").addEventListener("click", (event) => {
    const tab = event.target.closest(".tab");
    if (tab) setView(tab.dataset.view);
  });

  $("#filterChips").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-filter]");
    if (!chip) return;
    ui.filter = chip.dataset.filter;
    renderChips();
    renderList();
  });

  $("#syncBtn").addEventListener("click", async () => {
    if (updateState.app) {
      updateState.app = false;
      renderUpdateBadge();
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) await registration.update().catch(() => {});
      }
      location.reload();
      return;
    }
    pull();
  });
  $("#pullBtn").addEventListener("click", () => pull());
  $("#pushBtn").addEventListener("click", push);
  $("#requestLinksBtn").addEventListener("click", requestMonitorRun);

  $("#themeModeGroup").addEventListener("click", (event) => {
    const button = event.target.closest("[data-theme-mode]");
    if (!button) return;
    state.settings.themeMode = button.dataset.themeMode;
    save();
    applyTheme();
    fillSettings();
  });

  $("#seedGroup").addEventListener("click", (event) => {
    const button = event.target.closest("[data-seed]");
    if (!button) return;
    state.settings.seed = button.dataset.seed;
    save();
    applyTheme();
    fillSettings();
  });

  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if ((state.settings.themeMode || "system") === "system") applyTheme();
    });
  }

  $("#fabAdd").addEventListener("click", () => openAddSheet());
  $("#emptyAddBtn").addEventListener("click", () => openAddSheet());

  $("#sheetBackdrop").addEventListener("click", closeSheets);
  $$("[data-close]").forEach((button) => button.addEventListener("click", closeSheets));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSheets();
  });

  document.addEventListener("pointerdown", (event) => {
    const target = event.target.closest(".btn, .tab, .row-btn, .action, .fab, .icon-btn");
    if (!target || target.classList.contains("sync-btn")) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = ripple.style.height = size + "px";
    ripple.style.left = event.clientX - rect.left - size / 2 + "px";
    ripple.style.top = event.clientY - rect.top - size / 2 + "px";
    target.appendChild(ripple);
    setTimeout(() => ripple.remove(), 550);
  });

  let brandTaps = 0;
  let brandTimer;
  $(".brand").addEventListener("click", () => {
    brandTaps++;
    clearTimeout(brandTimer);
    brandTimer = setTimeout(() => (brandTaps = 0), 1200);
    if (brandTaps >= 5) {
      brandTaps = 0;
      openAdminSheet();
    }
  });

  $("#adminLoginBtn").addEventListener("click", submitAdminLogin);
  $("#adminPassword").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitAdminLogin();
    }
  });

  $("#exitAdminBtn").addEventListener("click", () => {
    state.settings.mode = "public";
    save();
    renderAll();
    toast("Modo público ativado");
  });

  $("#clearCollectedBtn").addEventListener("click", () => {
    state.settings.collected = {};
    save();
    renderAll();
    toast("Marcações de coletado apagadas");
  });

  $("#view-links").addEventListener("click", (event) => {
    const target = event.target.closest("[data-act]");
    if (!target) return;
    const holder = target.closest("[data-id]");
    const link = state.links.find((l) => l.id === holder?.dataset.id);
    if (!link) return;
    const action = target.dataset.act;
    if (action === "open") {
      window.open(link.url, "_blank", "noopener");
      markCollected(link);
    }
    if (action === "copy") copyText(link.url);
    if (action === "collected") {
      const key = collectedKey(link);
      if (state.settings.collected[key]) delete state.settings.collected[key];
      else state.settings.collected[key] = new Date().toISOString();
      save();
      renderAll();
    }
    if (action === "row") openActions(link.id);
    if (action === "menu") openActions(link.id);
  });

  $("#actionsSheet").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const link = state.links.find((l) => l.id === ui.menuId);
    if (!link) return;
    const action = button.dataset.action;
    if (action === "open") {
      window.open(link.url, "_blank", "noopener");
      markCollected(link);
      closeSheets();
    }
    if (action === "edit") {
      closeSheets();
      openAddSheet(link);
      return;
    }
    if (action === "share") {
      if (navigator.share) {
        try {
          await navigator.share({ title: link.title || "Prêmio", text: link.title || "", url: link.url });
        } catch (error) {}
      } else {
        copyText(link.url);
      }
    }
    if (action === "copy") copyText(link.url);
    if (action === "delete") {
      if (!button.classList.contains("confirm")) {
        button.classList.add("confirm");
        button.textContent = "Toque de novo para excluir";
        return;
      }
      state.links = state.links.filter((l) => l.id !== link.id);
      save();
      renderAll();
      closeSheets();
      toast("Link excluído");
    }
  });

  $("#linkForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const url = normalizeUrl($("#fUrl").value);
    if (!url) {
      toast("Cole um link válido");
      return;
    }
    try {
      new URL(url);
    } catch (error) {
      toast("Link inválido");
      return;
    }
    const data = {
      url,
      title: $("#fTitle").value.trim(),
      expiresAt: $("#fExpires").value,
      tag: $("#fTag").value,
      notes: $("#fNotes").value.trim(),
    };
    const now = new Date().toISOString();
    if (ui.editingId) {
      const link = state.links.find((l) => l.id === ui.editingId);
      if (link) Object.assign(link, data, { updatedAt: now });
      toast("Link atualizado");
    } else {
      const duplicate = state.links.find((l) => normalizeUrl(l.url) === url);
      if (duplicate) {
        Object.assign(
          duplicate,
          {
            title: data.title || duplicate.title,
            notes: data.notes || duplicate.notes,
            expiresAt: data.expiresAt || duplicate.expiresAt,
            tag: data.tag,
          },
          { updatedAt: now }
        );
        toast("Esse link já existia — atualizei os dados");
      } else {
        state.links.push({
          id: uid(),
          ...data,
          status: "active",
          favorite: false,
          addedAt: now,
          updatedAt: now,
        });
        toast("Link salvo");
      }
    }
    save();
    renderAll();
    closeSheets();
  });

  $("#sGameName").addEventListener("input", (event) => {
    state.settings.gameName = event.target.value.trim() || "Meu Jogo";
    save();
    renderGameName();
  });
  $("#sRawUrl").addEventListener("input", (event) => {
    state.settings.github.rawUrl = event.target.value.trim();
    save();
    renderSyncStatus();
  });
  $("#sOwner").addEventListener("input", (event) => {
    state.settings.github.owner = event.target.value.trim();
    save();
  });
  $("#sRepo").addEventListener("input", (event) => {
    state.settings.github.repo = event.target.value.trim();
    save();
  });
  $("#sBranch").addEventListener("input", (event) => {
    state.settings.github.branch = event.target.value.trim();
    save();
  });
  $("#sPath").addEventListener("input", (event) => {
    state.settings.github.path = event.target.value.trim();
    save();
  });
  $("#sToken").addEventListener("input", (event) => {
    state.settings.github.token = event.target.value.trim();
    save();
  });
  $("#sAutoPull").addEventListener("change", (event) => {
    state.settings.autoPull = event.target.checked;
    save();
  });
  $("#toggleToken").addEventListener("click", () => {
    const input = $("#sToken");
    input.type = input.type === "password" ? "text" : "password";
  });

  $("#exportBtn").addEventListener("click", exportBackup);
  $("#importBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (file) importBackup(file);
    event.target.value = "";
  });

  let resetArmed = false;
  $("#resetBtn").addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (!resetArmed) {
      resetArmed = true;
      button.textContent = "Toque de novo para apagar tudo";
      setTimeout(() => {
        resetArmed = false;
        button.textContent = "Apagar todos os links";
      }, 4000);
      return;
    }
    state.links = [];
    save();
    renderAll();
    resetArmed = false;
    button.textContent = "Apagar todos os links";
    toast("Links apagados");
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    $("#installBtn").hidden = false;
    $("#installHint").classList.add("hidden");
  });
  $("#installBtn").addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $("#installBtn").hidden = true;
  });

  handleShareParams();
  registerServiceWorker();

  checkForUpdates();
  setInterval(checkForUpdates, 5 * 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForUpdates();
  });
}

init();
