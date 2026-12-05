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

const TAB_ICONS = {
  home: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 8 5-8 5-8-5 8-5Z"/><path d="m4 13 8 5 8-5"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12.5 5 5L20 6.5"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.9-8.9A6 6 0 0 1 18 8.5 4 4 0 0 1 17.5 18H7Z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.36.6 1 1 1.7 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/></svg>',
};

const GROUP_ORDER = ["Hoje", "Ontem", "Últimos 7 dias", "Mais antigos"];

function todayLabel() {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

function renderGameName() {
  $("#gameNameLabel").textContent = todayLabel();
  document.title = `Spin Link · ${state.settings.gameName || "Coin Master"}`;
}

function renderTabs() {
  const tabs = [
    { kind: "filter", id: "all", label: "Início", icon: TAB_ICONS.home },
    { kind: "filter", id: "collected", label: "Coletados", icon: TAB_ICONS.check },
  ];
  if (isAdmin()) {
    tabs.push({ kind: "view", id: "cloud", label: "Nuvem", icon: TAB_ICONS.cloud });
    tabs.push({ kind: "view", id: "settings", label: "Ajustes", icon: TAB_ICONS.gear });
  }
  $("#tabbar").innerHTML = tabs
    .map((tab) => {
      const active =
        tab.kind === "filter" ? ui.view === "links" && ui.filter === tab.id : ui.view === tab.id;
      const attrs =
        tab.kind === "filter" ? `data-tab="filter" data-filter="${tab.id}"` : `data-tab="view" data-view="${tab.id}"`;
      return `<button class="tab ${active ? "active" : ""}" ${attrs}>${tab.icon}<span>${tab.label}</span></button>`;
    })
    .join("");
}

function filteredLinks() {
  return state.links
    .filter((link) => (ui.filter === "collected" ? isCollected(link) : true))
    .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
}

function groupLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Mais antigos";
  const startOfDay = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  if (days <= 7) return "Últimos 7 dias";
  return "Mais antigos";
}

function heroHtml(link) {
  const exp = expiresLabel(link);
  return `
  <article class="hero" data-id="${esc(link.id)}">
    <span class="hero-tag">Novo prêmio</span>
    <h2 class="hero-title">${esc(link.title || defaultTitle(link))}</h2>
    <p class="hero-sub">${esc(hostOf(link.url))}${exp ? " · " + esc(exp) : ""}</p>
    <button class="btn hero-cta" data-act="open">Abrir link →</button>
  </article>`;
}

function rowHtml(link) {
  const collected = isCollected(link);
  const expired = isExpired(link);
  const tag = TAGS.includes(link.tag) ? link.tag : "Prêmio";
  const exp = expiresLabel(link);
  const sub = collected ? "coletado" : exp || fmtRelative(link.addedAt);
  return `
  <article class="row-item ${collected ? "done" : ""} ${expired ? "expired" : ""}" data-id="${esc(link.id)}">
    <div class="row-icon">${TAG_ICONS[tag] || "🔗"}</div>
    <div class="row-text" data-act="row">
      <strong>${esc(link.title || defaultTitle(link))}</strong>
      <small>${esc(sub)}</small>
    </div>
    <button class="row-btn ${collected ? "ok" : ""}" data-act="${collected ? "undo" : "open"}">${collected ? "✓" : "Abrir"}</button>
  </article>`;
}

function renderFeed() {
  const links = filteredLinks();
  const heroTarget = ui.filter === "all" ? links.find((link) => !isCollected(link) && !isExpired(link)) : null;
  $("#hero").innerHTML = heroTarget ? heroHtml(heroTarget) : "";
  const rest = heroTarget ? links.filter((link) => link.id !== heroTarget.id) : links;
  const groups = new Map();
  for (const link of rest) {
    const label = groupLabel(link.addedAt);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(link);
  }
  $("#linkList").innerHTML = GROUP_ORDER.filter((label) => groups.has(label))
    .map(
      (label) =>
        `<div class="section-title">${label}<span>${groups.get(label).length}</span></div>` +
        groups.get(label).map(rowHtml).join("")
    )
    .join("");
  const empty = $("#emptyState");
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
  }
  $("#emptyTitle").textContent = title;
  $("#emptyText").textContent = text;
  empty.classList.remove("hidden");
}

function applyMode() {
  document.body.classList.toggle("admin-mode", isAdmin());
  if (!isAdmin() && ui.view !== "links") setView("links");
}

function renderAll() {
  applyMode();
  renderGameName();
  renderTabs();
  renderFeed();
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
    const version = Number(data.version) || 0;
    const seen = Number(localStorage.getItem("spinlink.appVersion") || 0);
    if (seen && version > seen) updateState.app = true;
    else localStorage.setItem("spinlink.appVersion", String(version));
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
  renderTabs();
  if (view === "settings") fillSettings();
  if (view === "cloud") renderSyncStatus();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function fillSettings() {
  const settings = state.settings;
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
  if (DEMO && !state.links.length) state.links = demoLinks();
  renderAll();

  $("#tabbar").addEventListener("click", (event) => {
    const tab = event.target.closest("[data-tab]");
    if (!tab) return;
    if (tab.dataset.tab === "filter") {
      ui.filter = tab.dataset.filter;
      setView("links");
      renderTabs();
      renderFeed();
    } else {
      setView(tab.dataset.view);
    }
  });

  $("#syncBtn").addEventListener("click", async () => {
    if (updateState.app) {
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
    if (action === "undo") {
      delete state.settings.collected[collectedKey(link)];
      save();
      renderAll();
    }
    if (action === "row") openActions(link.id);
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
