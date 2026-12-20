import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const API_ROOT = "https://api.github.com";
const COOKIE_NAME = "as_github_session";
const STATE_COOKIE = "as_github_state";
const SESSION_TTL = 60 * 60 * 24 * 30;
const EDITOR_RUNTIME = "(function () {\n  \"use strict\";\n  if (window.__ADAILSON_STUDIO_RUNTIME__) return;\n  window.__ADAILSON_STUDIO_RUNTIME__ = true;\n\n  var params = new URLSearchParams(window.location.search);\n  var editing = params.get(\"adailson-studio-edit\") === \"1\";\n  var token = params.get(\"asToken\") || \"\";\n  var channel = \"adailson-studio\";\n  var overrides = [];\n  var selected = null;\n  var hover = null;\n  var styleNode = null;\n  var host = window.parent !== window ? window.parent : (window.opener || null);\n\n  function send(type, payload) {\n    if (!host || !token) return;\n    host.postMessage(Object.assign({ channel: channel, token: token, type: type }, payload || {}), \"*\");\n  }\n\n  function safeSelector(value) {\n    if (window.CSS && typeof window.CSS.escape === \"function\") return window.CSS.escape(value);\n    return String(value).replace(/[^a-zA-Z0-9_-]/g, \"\\\\$&\");\n  }\n\n  function selectorFor(element) {\n    if (!element || element.nodeType !== 1) return \"\";\n    if (element.id) return \"#\" + safeSelector(element.id);\n    var path = [];\n    var current = element;\n    while (current && current.nodeType === 1 && current !== document.body && path.length < 9) {\n      var tag = current.tagName.toLowerCase();\n      var parent = current.parentElement;\n      if (!parent) break;\n      var siblings = Array.prototype.filter.call(parent.children, function (item) {\n        return item.tagName === current.tagName;\n      });\n      var index = siblings.indexOf(current) + 1;\n      path.unshift(tag + \":nth-of-type(\" + index + \")\");\n      current = parent;\n    }\n    return \"body > \" + path.join(\" > \");\n  }\n\n  function getElement(selector) {\n    try { return document.querySelector(selector); } catch (error) { return null; }\n  }\n\n  function allowedStyle(style) {\n    var allowed = [\n      \"width\", \"height\", \"minWidth\", \"minHeight\", \"maxWidth\", \"maxHeight\",\n      \"marginTop\", \"marginRight\", \"marginBottom\", \"marginLeft\",\n      \"paddingTop\", \"paddingRight\", \"paddingBottom\", \"paddingLeft\",\n      \"fontSize\", \"fontWeight\", \"lineHeight\", \"letterSpacing\", \"textAlign\",\n      \"color\", \"backgroundColor\", \"borderRadius\", \"borderWidth\", \"borderColor\",\n      \"display\", \"flexDirection\", \"justifyContent\", \"alignItems\", \"gap\",\n      \"position\", \"top\", \"right\", \"bottom\", \"left\", \"transform\",\n      \"objectFit\", \"opacity\"\n    ];\n    var result = {};\n    Object.keys(style || {}).forEach(function (key) {\n      if (allowed.indexOf(key) !== -1 && typeof style[key] === \"string\") {\n        result[key] = style[key].slice(0, 160);\n      }\n    });\n    return result;\n  }\n\n  function applyItem(item) {\n    if (!item || !item.selector) return;\n    var element = getElement(item.selector);\n    if (!element) return;\n    var style = allowedStyle(item.style);\n    Object.keys(style).forEach(function (key) { element.style[key] = style[key]; });\n    if (typeof item.text === \"string\" && element.children.length === 0) {\n      element.textContent = item.text;\n    }\n    if (typeof item.src === \"string\" && element.tagName === \"IMG\") {\n      element.setAttribute(\"src\", item.src);\n    }\n    if (typeof item.alt === \"string\" && element.tagName === \"IMG\") {\n      element.setAttribute(\"alt\", item.alt);\n    }\n    if (typeof item.href === \"string\" && element.tagName === \"A\") {\n      element.setAttribute(\"href\", item.href);\n    }\n  }\n\n  function applyAll() {\n    overrides.forEach(applyItem);\n  }\n\n  function mergeOverride(selector, patch) {\n    var found = null;\n    overrides.forEach(function (item) {\n      if (item.selector === selector) found = item;\n    });\n    if (!found) {\n      found = { selector: selector, style: {} };\n      overrides.push(found);\n    }\n    if (patch.style) {\n      found.style = Object.assign({}, found.style || {}, allowedStyle(patch.style));\n    }\n    [\"text\", \"src\", \"alt\", \"href\"].forEach(function (key) {\n      if (Object.prototype.hasOwnProperty.call(patch, key)) found[key] = patch[key];\n    });\n    applyItem(found);\n  }\n\n  function snapshot(element) {\n    var computed = window.getComputedStyle(element);\n    var text = element.children.length === 0 ? (element.textContent || \"\").trim().slice(0, 800) : \"\";\n    return {\n      selector: selectorFor(element),\n      tag: element.tagName.toLowerCase(),\n      text: text,\n      canEditText: element.children.length === 0 && text.length > 0,\n      src: element.tagName === \"IMG\" ? element.getAttribute(\"src\") || \"\" : \"\",\n      alt: element.tagName === \"IMG\" ? element.getAttribute(\"alt\") || \"\" : \"\",\n      href: element.tagName === \"A\" ? element.getAttribute(\"href\") || \"\" : \"\",\n      styles: {\n        color: computed.color,\n        backgroundColor: computed.backgroundColor,\n        fontSize: computed.fontSize,\n        fontWeight: computed.fontWeight,\n        textAlign: computed.textAlign,\n        width: computed.width,\n        height: computed.height,\n        marginTop: computed.marginTop,\n        marginRight: computed.marginRight,\n        marginBottom: computed.marginBottom,\n        marginLeft: computed.marginLeft,\n        paddingTop: computed.paddingTop,\n        paddingRight: computed.paddingRight,\n        paddingBottom: computed.paddingBottom,\n        paddingLeft: computed.paddingLeft,\n        borderRadius: computed.borderRadius,\n        transform: computed.transform\n      }\n    };\n  }\n\n  function activateSelection(element) {\n    if (!element || element === document.documentElement || element === document.body) return;\n    if (selected) selected.classList.remove(\"adailson-studio-selected\");\n    selected = element;\n    selected.classList.add(\"adailson-studio-selected\");\n    send(\"ELEMENT_SELECTED\", { element: snapshot(element) });\n  }\n\n  function ensureEditorStyles() {\n    if (styleNode) return;\n    styleNode = document.createElement(\"style\");\n    styleNode.setAttribute(\"data-adailson-studio\", \"true\");\n    styleNode.textContent =\n      \"html.adailson-studio-editing *{cursor:crosshair!important}\" +\n      \"html.adailson-studio-editing body{outline:2px dashed rgba(151,220,81,.25);outline-offset:-3px}\" +\n      \"html.adailson-studio-editing .adailson-studio-hover{outline:2px dashed #99d957!important;outline-offset:2px}\" +\n      \"html.adailson-studio-editing .adailson-studio-selected{outline:2px solid #8bd43e!important;outline-offset:3px;position:relative;z-index:2147483000}\" +\n      \"html.adailson-studio-editing [data-adailson-studio-ignore],html.adailson-studio-editing [data-adailson-studio-ignore] *{cursor:default!important}\";\n    document.head.appendChild(styleNode);\n    document.documentElement.classList.add(\"adailson-studio-editing\");\n  }\n\n  function onClick(event) {\n    if (!editing || !event.isTrusted) return;\n    var target = event.target && event.target.closest ? event.target.closest(\"body *\") : event.target;\n    if (!target || target.closest(\"[data-adailson-studio-ignore]\")) return;\n    event.preventDefault();\n    event.stopPropagation();\n    if (event.stopImmediatePropagation) event.stopImmediatePropagation();\n    activateSelection(target);\n  }\n\n  function onMove(event) {\n    if (!editing || !event.isTrusted) return;\n    var target = event.target && event.target.closest ? event.target.closest(\"body *\") : event.target;\n    if (!target || target.closest(\"[data-adailson-studio-ignore]\")) return;\n    if (hover && hover !== selected) hover.classList.remove(\"adailson-studio-hover\");\n    hover = target;\n    if (hover !== selected) hover.classList.add(\"adailson-studio-hover\");\n  }\n\n  function handleMessage(event) {\n    var message = event.data;\n    if (!message || message.channel !== channel || message.token !== token) return;\n    if (message.action === \"APPLY\" && message.selector) {\n      mergeOverride(message.selector, message.patch || {});\n    }\n    if (message.action === \"EXPORT\") {\n      send(\"EXPORT_RESULT\", { overrides: overrides });\n    }\n    if (message.action === \"CLEAR_SELECTION\") {\n      if (selected) selected.classList.remove(\"adailson-studio-selected\");\n      selected = null;\n    }\n    if (message.action === \"REFRESH_OVERRIDES\") {\n      loadOverrides();\n    }\n  }\n\n  function loadOverrides() {\n    fetch(\"/adailson-studio-overrides.json?v=\" + Date.now(), { cache: \"no-store\" })\n      .then(function (response) { return response.ok ? response.json() : { items: [] }; })\n      .then(function (data) {\n        overrides = Array.isArray(data.items) ? data.items : [];\n        applyAll();\n        if (editing) send(\"RUNTIME_READY\", { count: overrides.length });\n      })\n      .catch(function () {\n        overrides = [];\n        if (editing) send(\"RUNTIME_READY\", { count: 0 });\n      });\n  }\n\n  var observer = new MutationObserver(function () { applyAll(); });\n  function start() {\n    loadOverrides();\n    observer.observe(document.documentElement, { childList: true, subtree: true });\n    if (editing && token && host) {\n      ensureEditorStyles();\n      document.addEventListener(\"click\", onClick, true);\n      document.addEventListener(\"mousemove\", onMove, true);\n      window.addEventListener(\"message\", handleMessage);\n      send(\"RUNTIME_CONNECTED\", { url: window.location.href, title: document.title });\n    }\n  }\n\n  if (document.readyState === \"loading\") {\n    document.addEventListener(\"DOMContentLoaded\", start, { once: true });\n  } else {\n    start();\n  }\n})();";

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function parseCookies(header) {
  return Object.fromEntries(String(header || "").split(";").map((part) => {
    const index = part.indexOf("=");
    if (index < 0) return ["", ""];
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }));
}

function cookie(name, value, maxAge) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === "production" ? "; Secure" : "";
  return name + "=" + encodeURIComponent(value) + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAge + secure;
}

function sessionKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure SESSION_SECRET com pelo menos 32 caracteres.");
  return createHash("sha256").update(secret).digest();
}

function encryptSession(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sessionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

function decryptSession(value) {
  if (!value) return null;
  try {
    const packed = Buffer.from(value, "base64url");
    if (packed.length < 29) return null;
    const iv = packed.subarray(0, 12);
    const tag = packed.subarray(12, 28);
    const encrypted = packed.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", sessionKey(), iv);
    decipher.setAuthTag(tag);
    const decoded = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const session = JSON.parse(decoded);
    if (!session.token || Date.now() - session.createdAt > SESSION_TTL * 1000) return null;
    return session;
  } catch {
    return null;
  }
}

function appUrl() {
  const value = process.env.APP_URL;
  if (!value) throw new Error("Configure APP_URL com o endereço principal do Adailson Studio.");
  return value.replace(/\/+$/, "");
}

function assertSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  if (new URL(origin).origin !== new URL(appUrl()).origin) {
    const error = new Error("Origem não autorizada.");
    error.status = 403;
    throw error;
  }
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new Error("Corpo da requisição inválido."); }
}

async function github(token, path, options = {}) {
  const response = await fetch(API_ROOT + path, {
    method: options.method || "GET",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Adailson-Studio",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "O GitHub recusou a solicitação.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function safeSegment(value) {
  return encodeURIComponent(String(value));
}

function slug(value) {
  return String(value || "site")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 32) || "site";
}

async function requireSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const session = decryptSession(cookies[COOKIE_NAME]);
  if (!session) {
    const error = new Error("Conecte sua conta do GitHub para continuar.");
    error.status = 401;
    throw error;
  }
  return session;
}

async function userInfo(token) {
  return github(token, "/user");
}

async function getRepo(token, owner, repo) {
  return github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo));
}

async function createCommit(token, owner, repo, branch, files, message) {
  const baseRef = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeSegment(branch));
  const parentSha = baseRef.object.sha;
  const parentCommit = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/commits/" + parentSha);
  const tree = Object.entries(files).map(([path, content]) => ({
    path,
    mode: "100644",
    type: "blob",
    content,
  }));
  const newTree = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/trees", {
    method: "POST",
    body: { base_tree: parentCommit.tree.sha, tree },
  });
  const commit = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/commits", {
    method: "POST",
    body: { message, tree: newTree.sha, parents: [parentSha] },
  });
  await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/refs/heads/" + safeSegment(branch), {
    method: "PATCH",
    body: { sha: commit.sha, force: false },
  });
  return commit;
}

async function previewDeployment(token, owner, repo, branch) {
  const path = "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/deployments?ref=" + encodeURIComponent(branch) + "&environment=Preview&per_page=8";
  const deployments = await github(token, path);
  for (const deployment of deployments) {
    const statuses = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/deployments/" + deployment.id + "/statuses?per_page=8");
    const success = statuses.find((status) => status.state === "success" && (status.environment_url || status.target_url));
    if (success) {
      return {
        ready: true,
        url: success.environment_url || success.target_url,
        state: success.state,
        commitSha: deployment.sha,
        updatedAt: success.updated_at || success.created_at,
      };
    }
    const latest = statuses[0];
    if (latest) return { ready: false, state: latest.state, description: latest.description || "A Vercel está preparando a prévia." };
  }
  return { ready: false, state: "queued", description: "Aguardando a Vercel criar a prévia desta branch." };
}

function findHtmlPath(tree) {
  const files = tree.tree.filter((item) => item.type === "blob").map((item) => item.path);
  if (files.includes("index.html")) return "index.html";
  if (files.includes("public/index.html")) return "public/index.html";
  return null;
}

function installRuntime(html) {
  if (html.includes("adailson-studio-runtime.js")) return html;
  const script = '<script defer src="/adailson-studio-runtime.js"></script>';
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, script + "\n</body>");
  if (/<\/html>/i.test(html)) return html.replace(/<\/html>/i, script + "\n</html>");
  return html + "\n" + script;
}

async function importRepository(token, owner, repo) {
  const repository = await getRepo(token, owner, repo);
  if (!repository.permissions || !repository.permissions.push) {
    const error = new Error("Você precisa ter permissão de escrita neste repositório.");
    error.status = 403;
    throw error;
  }
  const ref = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeSegment(repository.default_branch));
  const tree = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/trees/" + ref.object.sha + "?recursive=1");
  const indexPath = findHtmlPath(tree);
  if (!indexPath) {
    const error = new Error("Este projeto não possui index.html na raiz nem em public/. A primeira versão do editor visual conectado atende sites estáticos, Vite e Create React App. Projetos Next.js e estruturas sem index.html precisarão de um adaptador próprio.");
    error.status = 422;
    throw error;
  }
  const htmlFile = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/" + indexPath + "?ref=" + encodeURIComponent(repository.default_branch));
  const html = Buffer.from(htmlFile.content.replace(/\n/g, ""), "base64").toString("utf8");
  const branch = "adailson-studio/" + slug(repo) + "-" + randomBytes(3).toString("hex");
  await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/refs", {
    method: "POST",
    body: { ref: "refs/heads/" + branch, sha: ref.object.sha },
  });
  const files = {
    [indexPath]: installRuntime(html),
    "public/adailson-studio-runtime.js": EDITOR_RUNTIME,
    "public/adailson-studio-overrides.json": JSON.stringify({ version: 1, items: [] }, null, 2),
  };
  const commit = await createCommit(token, owner, repo, branch, files, "chore(adailson-studio): enable visual editing preview");
  const preview = await previewDeployment(token, owner, repo, branch).catch(() => ({ ready: false, state: "queued", description: "Aguardando integração da Vercel com este repositório." }));
  return {
    owner,
    repo,
    fullName: repository.full_name,
    private: repository.private,
    defaultBranch: repository.default_branch,
    branch,
    indexPath,
    commitSha: commit.sha,
    htmlUrl: repository.html_url,
    preview,
  };
}

function validateOverrides(value) {
  if (!Array.isArray(value) || value.length > 500) {
    const error = new Error("Lista de alterações inválida ou grande demais.");
    error.status = 400;
    throw error;
  }
  return value.map((item) => {
    if (!item || typeof item.selector !== "string" || item.selector.length > 500) {
      const error = new Error("Uma das alterações possui um seletor inválido.");
      error.status = 400;
      throw error;
    }
    const normalized = { selector: item.selector, style: {} };
    const allowed = [
      "width", "height", "minWidth", "minHeight", "maxWidth", "maxHeight",
      "marginTop", "marginRight", "marginBottom", "marginLeft",
      "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
      "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textAlign",
      "color", "backgroundColor", "borderRadius", "borderWidth", "borderColor",
      "display", "flexDirection", "justifyContent", "alignItems", "gap",
      "position", "top", "right", "bottom", "left", "transform", "objectFit", "opacity",
    ];
    Object.keys(item.style || {}).forEach((key) => {
      const value = item.style[key];
      if (allowed.includes(key) && typeof value === "string") normalized.style[key] = value.slice(0, 160);
    });
    ["text", "src", "alt", "href"].forEach((key) => {
      if (typeof item[key] === "string") normalized[key] = item[key].slice(0, 2000);
    });
    return normalized;
  });
}

async function route(req, res, action) {
  const method = req.method || "GET";

  if (action === "login" && method === "GET") {
    if (!process.env.GITHUB_CLIENT_ID) throw new Error("Configure GITHUB_CLIENT_ID na Vercel.");
    const state = randomBytes(24).toString("hex");
    const redirect = appUrl() + "/api/github/callback";
    const query = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: redirect,
      scope: "repo read:user",
      state,
    });
    res.setHeader("Set-Cookie", cookie(STATE_COOKIE, state, 600));
    res.statusCode = 302;
    res.setHeader("Location", "https://github.com/login/oauth/authorize?" + query.toString());
    return res.end();
  }

  if (action === "callback" && method === "GET") {
    const url = new URL(req.url, appUrl());
    const cookies = parseCookies(req.headers.cookie);
    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    if (!state || !code || state !== cookies[STATE_COOKIE]) {
      res.setHeader("Set-Cookie", cookie(STATE_COOKIE, "", 0));
      res.statusCode = 302;
      res.setHeader("Location", appUrl() + "/?github=error");
      return res.end();
    }
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "Adailson-Studio" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: appUrl() + "/api/github/callback",
      }),
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) {
      res.setHeader("Set-Cookie", cookie(STATE_COOKIE, "", 0));
      res.statusCode = 302;
      res.setHeader("Location", appUrl() + "/?github=error");
      return res.end();
    }
    const session = encryptSession({ token: data.access_token, createdAt: Date.now() });
    res.setHeader("Set-Cookie", [
      cookie(COOKIE_NAME, session, SESSION_TTL),
      cookie(STATE_COOKIE, "", 0),
    ]);
    res.statusCode = 302;
    res.setHeader("Location", appUrl() + "/?github=connected");
    return res.end();
  }

  if (action === "status" && method === "GET") {
    try {
      const session = await requireSession(req);
      const user = await userInfo(session.token);
      return json(res, 200, { connected: true, user: { login: user.login, avatarUrl: user.avatar_url, htmlUrl: user.html_url } });
    } catch (error) {
      if (error.status === 401) return json(res, 200, { connected: false });
      throw error;
    }
  }

  if (action === "logout" && method === "POST") {
    assertSameOrigin(req);
    res.setHeader("Set-Cookie", cookie(COOKIE_NAME, "", 0));
    return json(res, 200, { ok: true });
  }

  if (action === "repos" && method === "GET") {
    const session = await requireSession(req);
    const repositories = await github(session.token, "/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member");
    return json(res, 200, {
      repositories: repositories.map((repo) => ({
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        owner: repo.owner.login,
        private: repo.private,
        defaultBranch: repo.default_branch,
        language: repo.language,
        description: repo.description,
        htmlUrl: repo.html_url,
        canWrite: !!(repo.permissions && repo.permissions.push),
      })),
    });
  }

  if (action === "import" && method === "POST") {
    assertSameOrigin(req);
    const session = await requireSession(req);
    const body = await readBody(req);
    if (!body.owner || !body.repo) {
      const error = new Error("Informe o proprietário e o nome do repositório.");
      error.status = 400;
      throw error;
    }
    const imported = await importRepository(session.token, String(body.owner), String(body.repo));
    return json(res, 201, imported);
  }

  if (action === "preview" && method === "GET") {
    const session = await requireSession(req);
    const url = new URL(req.url, appUrl());
    const owner = url.searchParams.get("owner");
    const repo = url.searchParams.get("repo");
    const branch = url.searchParams.get("branch");
    if (!owner || !repo || !branch) {
      const error = new Error("Informe owner, repo e branch.");
      error.status = 400;
      throw error;
    }
    const preview = await previewDeployment(session.token, owner, repo, branch);
    return json(res, 200, preview);
  }

  if (action === "save" && method === "POST") {
    assertSameOrigin(req);
    const session = await requireSession(req);
    const body = await readBody(req);
    const owner = String(body.owner || "");
    const repo = String(body.repo || "");
    const branch = String(body.branch || "");
    if (!owner || !repo || !branch.startsWith("adailson-studio/")) {
      const error = new Error("Projeto ou branch de edição inválido.");
      error.status = 400;
      throw error;
    }
    const overrides = validateOverrides(body.overrides);
    const files = {
      "public/adailson-studio-overrides.json": JSON.stringify({ version: 1, items: overrides }, null, 2),
    };
    const commit = await createCommit(
      session.token, owner, repo, branch, files,
      String(body.message || "chore(adailson-studio): update visual styles").slice(0, 120),
    );
    const preview = await previewDeployment(session.token, owner, repo, branch).catch(() => ({ ready: false, state: "building", description: "A alteração foi salva; a prévia será atualizada pela Vercel." }));
    return json(res, 200, { commitSha: commit.sha, branch, preview });
  }

  if (action === "pull-request" && method === "POST") {
    assertSameOrigin(req);
    const session = await requireSession(req);
    const body = await readBody(req);
    const owner = String(body.owner || "");
    const repo = String(body.repo || "");
    const branch = String(body.branch || "");
    const repository = await getRepo(session.token, owner, repo);
    if (!branch.startsWith("adailson-studio/")) {
      const error = new Error("Branch de edição inválida.");
      error.status = 400;
      throw error;
    }
    const head = owner + ":" + branch;
    const existing = await github(session.token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/pulls?state=open&head=" + encodeURIComponent(head) + "&base=" + encodeURIComponent(repository.default_branch));
    if (existing.length) return json(res, 200, { htmlUrl: existing[0].html_url, number: existing[0].number, existing: true });
    const pull = await github(session.token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/pulls", {
      method: "POST",
      body: {
        title: "Atualizações visuais pelo Adailson Studio",
        head: branch,
        base: repository.default_branch,
        body: "As alterações visuais foram salvas em uma branch de pré-visualização pelo Adailson Studio. Revise o Preview Deployment da Vercel antes de integrar à branch principal.",
      },
    });
    return json(res, 201, { htmlUrl: pull.html_url, number: pull.number, existing: false });
  }

  return json(res, 404, { error: "Endpoint não encontrado." });
}

export default async function handler(req, res) {
  try {
    const requestUrl = new URL(req.url || "/", "https://" + (req.headers.host || "localhost"));
    const parts = requestUrl.pathname.split("/").filter(Boolean);
    const action = parts[parts.length - 1] || "";
    await route(req, res, action);
  } catch (error) {
    console.error("[Adailson Studio API]", error);
    const status = Number(error.status) || 500;
    return json(res, status, { error: error.message || "Erro interno da integração GitHub." });
  }
}