import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const API_ROOT = "https://api.github.com";
const VERCEL_API_ROOT = "https://api.vercel.com";
const COOKIE_NAME = "as_github_session";
const STATE_COOKIE = "as_github_state";
const SESSION_TTL = 60 * 60 * 24 * 30;
import { EDITOR_RUNTIME } from "../_lib/editor-runtime.js";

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

function safePath(value) {
  return String(value).split("/").map((part) => encodeURIComponent(part)).join("/");
}

function safeRef(value) {
  return String(value).split("/").map((part) => encodeURIComponent(part)).join("/");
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
  const baseRef = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeRef(branch));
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
  await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/refs/heads/" + safeRef(branch), {
    method: "PATCH",
    body: { sha: commit.sha, force: false },
  });
  return commit;
}


function vercelApiUrl(path) {
  const url = new URL(VERCEL_API_ROOT + path);
  if (process.env.VERCEL_TEAM_ID && !url.searchParams.has("teamId")) {
    url.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
  }
  return url.toString();
}

async function vercelRequest(path, options = {}) {
  const token = process.env.VERCEL_TOKEN;
  if (!token) {
    const error = new Error("Para criar prévias automaticamente, cadastre VERCEL_TOKEN nas variáveis de ambiente da Vercel do Adailson Studio. É uma configuração única.");
    error.status = 503;
    error.code = "vercel_token_missing";
    throw error;
  }
  const response = await fetch(vercelApiUrl(path), {
    method: options.method || "GET",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const apiMessage = data.error?.message || data.message || "A API da Vercel recusou a solicitação.";
    const code = data.error?.code || data.code || "vercel_api_error";
    let message = apiMessage;
    if (response.status === 401 || response.status === 403) {
      message = "A Vercel recusou o VERCEL_TOKEN. Gere um Access Token com permissão para criar e consultar projetos e implantações, depois atualize a variável na Vercel.";
    } else if (/git.*(not found|permission|access)|repository.*(not found|permission|access)/i.test(apiMessage)) {
      message = "A Vercel ainda não tem acesso a este repositório GitHub. Em Vercel → Integrations/Git, autorize o GitHub e permita acesso ao repositório " + options.repoLabel + ".";
    } else if (response.status === 409 || /already exists|already connected|repo_links_exceeded_limit/i.test(apiMessage + " " + code)) {
      message = "Este repositório já está vinculado a outro projeto Vercel ou atingiu o limite de vínculos. O Studio tentou localizar um projeto existente, mas não conseguiu identificá-lo.";
    }
    const error = new Error(message);
    error.status = response.status;
    error.code = code;
    throw error;
  }
  return data;
}

function sameGitHubRepo(project, owner, repo) {
  const link = project?.link || project?.gitRepository;
  if (!link || String(link.type || "").toLowerCase() !== "github") return false;
  const linkedRepo = String(link.repo || "");
  const linkedOrg = String(link.org || link.owner || "");
  return linkedRepo.toLowerCase() === (owner + "/" + repo).toLowerCase() ||
    (linkedRepo.toLowerCase() === repo.toLowerCase() && linkedOrg.toLowerCase() === owner.toLowerCase());
}

async function ensureVercelProject(owner, repo, repoId) {
  const list = await vercelRequest("/v9/projects?limit=100");
  const projects = Array.isArray(list.projects) ? list.projects : [];
  const linked = projects.find((project) => sameGitHubRepo(project, owner, repo));
  if (linked) return linked;

  const baseName = slug(repo);
  const occupied = projects.find((project) => String(project.name || "").toLowerCase() === baseName.toLowerCase());
  const projectName = occupied
    ? (baseName + "-" + String(repoId).slice(-6)).slice(0, 100)
    : baseName;

  try {
    const created = await vercelRequest("/v11/projects", {
      method: "POST",
      repoLabel: owner + "/" + repo,
      body: {
        name: projectName,
        gitRepository: {
          type: "github",
          repo: owner + "/" + repo,
        },
      },
    });
    return created.project || created;
  } catch (error) {
    if (error.status === 409 || error.status === 400) {
      const refreshed = await vercelRequest("/v9/projects?limit=100").catch(() => ({ projects: [] }));
      const existing = (refreshed.projects || []).find((project) => sameGitHubRepo(project, owner, repo));
      if (existing) return existing;
    }
    throw error;
  }
}


async function detectVercelFramework(token, owner, repo, branch, fallbackFramework, projectFramework) {
  // Prefer an explicit Vercel framework declaration.
  try {
    const vercelConfig = await github(
      token,
      "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/vercel.json?ref=" + encodeURIComponent(branch)
    );
    const config = JSON.parse(Buffer.from(vercelConfig.content.replace(/\n/g, ""), "base64").toString("utf8"));
    if (Object.prototype.hasOwnProperty.call(config, "framework")) return config.framework || null;
  } catch {
    // The repository may not contain vercel.json.
  }

  // Detect from the actual dependencies on the edit branch.
  try {
    const packageFile = await github(
      token,
      "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/package.json?ref=" + encodeURIComponent(branch)
    );
    const pkg = JSON.parse(Buffer.from(packageFile.content.replace(/\n/g, ""), "base64").toString("utf8"));
    const deps = {
      ...(pkg.dependencies || {}),
      ...(pkg.devDependencies || {}),
    };
    if (deps["@tanstack/react-start"] || deps["@tanstack/solid-start"] || deps["@tanstack/start"]) return "tanstack-start";
    if (deps.next) return "nextjs";
    if (deps["@sveltejs/kit"]) return "sveltekit";
    if (deps.nuxt) return "nuxtjs";
    if (deps.astro) return "astro";
    if (deps["react-scripts"]) return "create-react-app";
    if (deps.vite || deps["@vitejs/plugin-react"] || deps["@vitejs/plugin-react-swc"]) return "vite";
    if (deps["@remix-run/react"] || deps["@remix-run/dev"]) return "remix";
  } catch {
    // Keep the framework inferred from the entry point or existing Vercel project.
  }

  if (projectFramework) return projectFramework;
  if (fallbackFramework === "next-app-router") return "nextjs";
  if (fallbackFramework === "tanstack-start") return "tanstack-start";
  if (fallbackFramework === "html") return null;
  return null;
}

function createVercelProjectSettings(framework, project) {
  return {
    buildCommand: null,
    devCommand: null,
    framework: framework || project?.framework || null,
    installCommand: null,
    outputDirectory: null,
    rootDirectory: project?.rootDirectory || null,
  };
}

async function createVercelPreviewDeployment(project, repository, branch, commitSha, githubToken, framework) {
  if (!project?.id || !project?.name) {
    const error = new Error("A Vercel não retornou o ID do projeto conectado ao repositório.");
    error.status = 502;
    throw error;
  }
  const detectedFramework = await detectVercelFramework(
    githubToken,
    repository.owner.login,
    repository.name,
    branch,
    framework,
    project.framework,
  );
  const created = await vercelRequest("/v13/deployments?forceNew=1&skipAutoDetectionConfirmation=1", {
    method: "POST",
    repoLabel: repository.full_name,
    body: {
      name: project.name,
      project: project.id,
      projectSettings: createVercelProjectSettings(detectedFramework, project),
      gitSource: {
        type: "github",
        ref: branch,
        repoId: String(repository.id),
        sha: commitSha,
      },
    },
  });
  const deploymentId = created.id || created.uid;
  const url = created.url ? (String(created.url).startsWith("http") ? created.url : "https://" + created.url) : undefined;
  return {
    ready: false,
    state: String(created.readyState || created.state || "queued").toLowerCase(),
    url,
    deploymentId,
    commitSha,
    description: "A Vercel recebeu a implantação desta branch e está construindo a prévia.",
  };
}

async function getVercelDeployment(deploymentId, expectedOwner, expectedRepo) {
  const deployment = await vercelRequest("/v13/deployments/" + safeSegment(deploymentId));
  if (expectedOwner && expectedRepo) {
    const projectId = deployment.projectId || deployment.project?.id;
    if (!projectId) {
      const error = new Error("Não foi possível validar a qual projeto Vercel pertence esta prévia.");
      error.status = 403;
      throw error;
    }
    const linkedProject = await vercelRequest("/v9/projects/" + safeSegment(projectId));
    if (!sameGitHubRepo(linkedProject, expectedOwner, expectedRepo)) {
      const error = new Error("Esta prévia não pertence ao repositório selecionado no Adailson Studio.");
      error.status = 403;
      throw error;
    }
  }
  const readyState = String(deployment.readyState || deployment.state || "").toUpperCase();
  const rawUrl = deployment.url || deployment.inspectorUrl;
  const url = rawUrl ? (String(rawUrl).startsWith("http") ? rawUrl : "https://" + rawUrl) : undefined;
  if (readyState === "READY" && url) {
    return {
      ready: true,
      state: "success",
      url,
      deploymentId: deployment.id || deployment.uid || deploymentId,
      commitSha: deployment.meta?.githubCommitSha || deployment.gitSource?.sha,
      updatedAt: deployment.ready || deployment.createdAt,
    };
  }
  const failed = ["ERROR", "CANCELED"].includes(readyState);
  return {
    ready: false,
    state: readyState ? readyState.toLowerCase() : "building",
    url,
    deploymentId: deployment.id || deployment.uid || deploymentId,
    commitSha: deployment.meta?.githubCommitSha || deployment.gitSource?.sha,
    description: failed
      ? "A Vercel não conseguiu concluir o build. Abra o deployment para consultar os logs."
      : "A Vercel está compilando o projeto. A prévia aparecerá assim que o build terminar.",
  };
}

async function previewDeployment(token, owner, repo, branch, expectedSha = "") {
  const path = "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/deployments?ref=" + encodeURIComponent(branch) + "&environment=Preview&per_page=8";
  const deployments = await github(token, path);
  for (const deployment of deployments) {
    if (expectedSha && deployment.sha !== expectedSha) continue;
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

function findEntryPoint(tree) {
  const files = new Set((tree.tree || []).filter((item) => item.type === "blob").map((item) => item.path));
  const candidates = [
    ["src/app/layout.tsx", "next-app-router"],
    ["app/layout.tsx", "next-app-router"],
    ["src/routes/__root.tsx", "tanstack-start"],
    ["routes/__root.tsx", "tanstack-start"],
    ["index.html", "html"],
    ["public/index.html", "html"],
  ];
  for (const [path, framework] of candidates) {
    if (files.has(path)) return { path, framework };
  }
  return null;
}

async function chooseAssetDirectory(token, owner, repo, branch, tree, entryPoint) {
  if (entryPoint.framework === "next-app-router" || entryPoint.framework === "tanstack-start" || entryPoint.path === "public/index.html") return "public/";
  const paths = (tree.tree || []).filter((item) => item.type === "blob").map((item) => item.path);
  const hasViteConfig = paths.some((path) => /^vite\.config\.(js|mjs|ts|mts|cts)$/.test(path));
  if (hasViteConfig) return "public/";
  if (paths.includes("package.json")) {
    try {
      const file = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/package.json?ref=" + encodeURIComponent(branch));
      const manifest = JSON.parse(Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8"));
      if (manifest.dependencies?.vite || manifest.devDependencies?.vite) return "public/";
    } catch {
      // Continue as a static HTML project if no readable Vite manifest exists.
    }
  }
  return "";
}

function installHtmlRuntime(source) {
  let result = source;
  if (!result.includes("adailson-studio-overrides.css")) {
    const link = '<link rel="stylesheet" href="/adailson-studio-overrides.css">';
    if (/<\/head>/i.test(result)) result = result.replace(/<\/head>/i, link + "\n</head>");
    else result = link + "\n" + result;
  }
  if (!result.includes("adailson-studio-runtime.js")) {
    const script = '<script defer src="/adailson-studio-runtime.js"></script>';
    if (/<\/body>/i.test(result)) result = result.replace(/<\/body>/i, script + "\n</body>");
    else if (/<\/html>/i.test(result)) result = result.replace(/<\/html>/i, script + "\n</html>");
    else result += "\n" + script;
  }
  return result;
}

function installJsxRuntime(source) {
  let result = source;
  const link = '<link rel="stylesheet" href="/adailson-studio-overrides.css" />';
  const script = '<script src="/adailson-studio-runtime.js" defer />';

  if (!result.includes("adailson-studio-overrides.css")) {
    if (/<head(?:\s[^>]*)?>/i.test(result)) {
      result = result.replace(/<head(?:\s[^>]*)?>/i, (match) => match + "\n        " + link);
    } else if (/<body(?:\s[^>]*)?>/i.test(result)) {
      result = result.replace(/<body(?:\s[^>]*)?>/i, (match) => "      <head>\n        " + link + "\n      </head>\n      " + match);
    } else {
      throw new Error("O layout React não possui um ponto de inserção reconhecido para o CSS do editor.");
    }
  }

  if (!result.includes("adailson-studio-runtime.js")) {
    if (/<\/body>/i.test(result)) {
      result = result.replace(/<\/body>/i, "        " + script + "\n      </body>");
    } else {
      throw new Error("O layout React não possui o fechamento de body necessário para instalar o inspetor.");
    }
  }
  return result;
}

function installRuntime(source, framework) {
  if (framework === "html") return installHtmlRuntime(source);
  if (framework === "next-app-router" || framework === "tanstack-start") return installJsxRuntime(source);
  throw new Error("Framework ainda não suportado pelo adaptador visual.");
}

function overridesToCss(overrides) {
  const cssProperties = {
    width: "width", height: "height", minWidth: "min-width", minHeight: "min-height",
    maxWidth: "max-width", maxHeight: "max-height",
    marginTop: "margin-top", marginRight: "margin-right", marginBottom: "margin-bottom", marginLeft: "margin-left",
    paddingTop: "padding-top", paddingRight: "padding-right", paddingBottom: "padding-bottom", paddingLeft: "padding-left",
    fontSize: "font-size", fontWeight: "font-weight", lineHeight: "line-height", letterSpacing: "letter-spacing",
    textAlign: "text-align", color: "color", backgroundColor: "background-color",
    borderRadius: "border-radius", borderWidth: "border-width", borderColor: "border-color",
    display: "display", flexDirection: "flex-direction", justifyContent: "justify-content", alignItems: "align-items",
    gap: "gap", position: "position", top: "top", right: "right", bottom: "bottom", left: "left",
    transform: "transform", translate: "translate", objectFit: "object-fit", opacity: "opacity",
  };
  const rules = [];
  for (const item of overrides) {
    // Selectors are generated by the in-page inspector. Reject syntax that could terminate a CSS rule.
    if (!!/[{};\n\r]/.test(item.selector)) continue;
    const declarations = [];
    for (const [key, value] of Object.entries(item.style || {})) {
      const property = cssProperties[key];
      if (!property || typeof value !== "string" || !!/[{};\n\r]/.test(value)) continue;
      declarations.push("  " + property + ": " + value + " !important;");
    }
    if (declarations.length) rules.push(item.selector + " {\n" + declarations.join("\n") + "\n}");
  }
  return "/* Generated by Adailson Studio. Manual edits may be overwritten. */\n" + rules.join("\n\n") + "\n";
}

async function importRepository(token, owner, repo) {
  const repository = await getRepo(token, owner, repo);
  if (!repository.permissions || !repository.permissions.push) {
    const error = new Error("Você precisa ter permissão de escrita neste repositório.");
    error.status = 403;
    throw error;
  }

  const ref = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeRef(repository.default_branch));
  const tree = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/trees/" + ref.object.sha + "?recursive=1");
  const entryPoint = findEntryPoint(tree);

  if (!entryPoint) {
    const error = new Error("Não encontramos um ponto de entrada compatível. O Adailson Studio suporta sites estáticos, Vite, Create React App, Next.js App Router e TanStack Start. Verifique se o repositório contém index.html, src/app/layout.tsx ou src/routes/__root.tsx.");
    error.status = 422;
    throw error;
  }

  const sourceFile = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/" + safePath(entryPoint.path) + "?ref=" + encodeURIComponent(repository.default_branch));
  const source = Buffer.from(sourceFile.content.replace(/\n/g, ""), "base64").toString("utf8");
  const assetDir = await chooseAssetDirectory(token, owner, repo, repository.default_branch, tree, entryPoint);
  const vercelProject = await ensureVercelProject(owner, repo, repository.id);
  const branch = "adailson-studio/" + slug(repo) + "-" + randomBytes(3).toString("hex");

  await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/refs", {
    method: "POST",
    body: { ref: "refs/heads/" + branch, sha: ref.object.sha },
  });

  let patchedSource;
  try {
    patchedSource = installRuntime(source, entryPoint.framework);
  } catch (error) {
    const wrapped = new Error(error.message || "Não foi possível instalar o inspetor no layout do projeto.");
    wrapped.status = 422;
    throw wrapped;
  }

  const files = {
    [entryPoint.path]: patchedSource,
    [assetDir + "adailson-studio-runtime.js"]: EDITOR_RUNTIME,
    [assetDir + "adailson-studio-overrides.json"]: JSON.stringify({ version: 1, items: [] }, null, 2),
    [assetDir + "adailson-studio-overrides.css"]: "/* Generated by Adailson Studio. */\n",
  };

  // Keep production clickjacking protection, but allow the Studio to frame this isolated Vercel preview.
  if (entryPoint.framework === "next-app-router") {
    const paths = (tree.tree || []).filter((item) => item.type === "blob").map((item) => item.path);
    const nextConfigPath = paths.find((path) => /^next\.config\.(js|mjs|ts|cjs)$/.test(path));
    if (nextConfigPath) {
      const nextConfig = await readRepositoryFile(token, owner, repo, nextConfigPath, repository.default_branch);
      const patchedConfig = patchNextConfigForPreview(nextConfig, new URL(appUrl()).origin);
      if (patchedConfig !== nextConfig) files[nextConfigPath] = patchedConfig;
    }
  }

  const commit = await createCommit(token, owner, repo, branch, files, "chore(adailson-studio): enable visual editing preview");
  const preview = await createVercelPreviewDeployment(vercelProject, repository, branch, commit.sha, token, entryPoint.framework);


  return {
    owner,
    repo,
    fullName: repository.full_name,
    private: repository.private,
    defaultBranch: repository.default_branch,
    branch,
    indexPath: entryPoint.path,
    framework: entryPoint.framework,
    assetDir,
    vercelProjectId: vercelProject.id,
    vercelProjectName: vercelProject.name,
    vercelProjectUrl: "https://vercel.com/dashboard",
    vercelDeploymentId: preview.deploymentId,
    commitSha: commit.sha,
    htmlUrl: repository.html_url,
    preview,
  };
}

function patchNextConfigForPreview(source, studioOrigin) {
  const xFrameHeader = /\{\s*key:\s*["']X-Frame-Options["']\s*,\s*value:\s*["']SAMEORIGIN["']\s*\}/;
  if (!xFrameHeader.test(source)) return source;
  const allowedOrigin = studioOrigin.replace(/["'\\]/g, "");
  const replacement =
    "...(process.env.VERCEL_ENV === \"preview\" ? [{ key: \"Content-Security-Policy\", value: \"frame-ancestors 'self' " +
    allowedOrigin +
    "\" }] : [{ key: \"X-Frame-Options\", value: \"SAMEORIGIN\" }])";
  return source.replace(xFrameHeader, replacement);
}

async function readRepositoryFile(token, owner, repo, path, branch) {
  const file = await github(
    token,
    "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/" + safePath(path) + "?ref=" + encodeURIComponent(branch)
  );
  return Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8");
}


function isProtectedRepositoryPath(path) {
  const normalized = String(path || "").replace(/\\/g, "/");
  const base = normalized.split("/").pop() || "";
  if (/(^|\/)\.git(\/|$)|(^|\/)node_modules(\/|$)|(^|\/)\.next(\/|$)|(^|\/)dist(\/|$)|(^|\/)build(\/|$)/i.test(normalized)) return true;
  if (/^\.env(?:\..+)?$/i.test(base) && base.toLowerCase() !== ".env.example") return true;
  if (/\.(pem|key|p12|pfx|keystore|jks)$/i.test(base)) return true;
  if (/(^|\/)(id_rsa|id_ed25519|credentials|secrets?)(\.|$)/i.test(normalized)) return true;
  return false;
}

function fileKind(path) {
  const name = path.split("/").pop() || path;
  const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  if (isProtectedRepositoryPath(path)) return "protected";
  if (/(^|\/)page\.(tsx?|jsx?)$|(^|\/)route\.(tsx?|jsx?)$/i.test(path) || /(^|\/)routes?\//i.test(path)) return "route";
  if (/(^|\/)components?\//i.test(path)) return "component";
  if (/\.(css|scss|sass|less)$/i.test(path)) return "style";
  if (/\.(png|jpe?g|webp|gif|svg|ico|avif|mp4|webm|mov|woff2?|ttf|otf)$/i.test(path)) return "asset";
  if (/\.(sql|prisma)$/i.test(path) || /(^|\/)(migrations|supabase)\//i.test(path)) return "database";
  if (/(^|\/)(actions?|api|server|functions?)\//i.test(path) || /\.(server|action)\.(ts|tsx|js|jsx)$/i.test(path)) return "server";
  if (/^(package\.json|next\.config\.|vite\.config\.|tsconfig|postcss\.config\.|eslint\.config\.|vercel\.json|\.env\.example)/i.test(name)) return "config";
  if (/\.(tsx?|jsx?)$/i.test(path)) return "code";
  if (/\.(json|md|mdx|mjs|cjs|yaml|yml|toml|html|xml|txt|sh|bat)$/i.test(path)) return "document";
  return "other";
}

function isReadableTextPath(path) {
  return /\.(tsx?|jsx?|css|scss|sass|less|json|md|mdx|mjs|cjs|yaml|yml|toml|html|xml|txt|sh|bat|sql|prisma|svg)$/i.test(path);
}

function treeFileSummary(item) {
  const kind = fileKind(item.path);
  return {
    path: item.path,
    name: item.path.split("/").pop() || item.path,
    size: item.size || 0,
    sha: item.sha,
    kind,
    protected: kind === "protected",
    readable: kind !== "protected" && isReadableTextPath(item.path) && (item.size || 0) <= 1000000,
  };
}

async function getBranchTree(token, owner, repo, branch) {
  const ref = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeRef(branch));
  const tree = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/trees/" + ref.object.sha + "?recursive=1");
  return { sha: ref.object.sha, tree };
}

async function readRepositoryTextFile(token, owner, repo, branch, path) {
  if (!path || path.length > 500 || path.startsWith("/") || path.split("/").includes("..") || isProtectedRepositoryPath(path)) {
    const error = new Error("Este arquivo é protegido ou o caminho é inválido.");
    error.status = 403;
    throw error;
  }
  const file = await github(token, "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/" + safePath(path) + "?ref=" + encodeURIComponent(branch));
  if (file.encoding !== "base64" || typeof file.content !== "string") {
    const error = new Error("O GitHub não retornou conteúdo para este arquivo.");
    error.status = 422;
    throw error;
  }

  const base64 = file.content.replace(/\n/g, "");
  const extension = path.split(".").pop().toLowerCase();
  const imageTypes = {
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
    gif: "image/gif", avif: "image/avif",
  };

  if (imageTypes[extension]) {
    if ((file.size || 0) > 700000) {
      const error = new Error("A imagem é maior que 700 KB. Ela continua listada no inventário, mas a prévia direta está limitada para proteger a memória do editor.");
      error.status = 413;
      throw error;
    }
    return {
      path,
      name: path.split("/").pop(),
      size: file.size || 0,
      sha: file.sha,
      binary: true,
      dataUrl: "data:" + imageTypes[extension] + ";base64," + base64,
      kind: "asset",
      htmlUrl: file.html_url,
    };
  }

  if (!isReadableTextPath(path)) {
    const error = new Error("Este arquivo é binário. O Studio lista seus metadados, mas ainda não abre este formato como texto.");
    error.status = 415;
    throw error;
  }
  if ((file.size || 0) > 1000000) {
    const error = new Error("Este arquivo excede o limite de 1 MB do editor de código. Ele continua listado no projeto.");
    error.status = 413;
    throw error;
  }

  return {
    path,
    name: path.split("/").pop(),
    size: file.size || 0,
    sha: file.sha,
    content: Buffer.from(base64, "base64").toString("utf8"),
    binary: false,
    kind: fileKind(path),
    htmlUrl: file.html_url,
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
      "position", "top", "right", "bottom", "left", "transform", "objectFit", "opacity", "translate",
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
    const canonical = appUrl();
    const forwardedHost = req.headers["x-forwarded-host"] || req.headers.host;
    const forwardedProto = req.headers["x-forwarded-proto"] || "https";
    const requestOrigin = forwardedHost ? new URL(forwardedProto + "://" + forwardedHost).origin : canonical;
    if (requestOrigin !== new URL(canonical).origin) {
      res.statusCode = 302;
      res.setHeader("Location", canonical + "/api/github/login");
      return res.end();
    }
    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET || !process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
      res.statusCode = 302;
      res.setHeader("Location", canonical + "/?github=error&reason=config");
      return res.end();
    }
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
    if (url.searchParams.get("error")) {
      res.setHeader("Set-Cookie", cookie(STATE_COOKIE, "", 0));
      res.statusCode = 302;
      res.setHeader("Location", appUrl() + "/?github=error&reason=denied");
      return res.end();
    }
    if (!state || !code || state !== cookies[STATE_COOKIE]) {
      res.setHeader("Set-Cookie", cookie(STATE_COOKIE, "", 0));
      res.statusCode = 302;
      res.setHeader("Location", appUrl() + "/?github=error&reason=state");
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
      const allowedReasons = new Set(["incorrect_client_credentials", "bad_verification_code", "redirect_uri_mismatch", "application_suspended"]);
      const reason = allowedReasons.has(data.error) ? data.error : "credentials";
      console.warn("[Adailson Studio OAuth] GitHub token exchange failed:", reason, "HTTP", response.status);
      res.setHeader("Set-Cookie", cookie(STATE_COOKIE, "", 0));
      res.statusCode = 302;
      res.setHeader("Location", appUrl() + "/?github=error&reason=" + encodeURIComponent(reason));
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
      return json(res, 200, {
        connected: true,
        user: { login: user.login, avatarUrl: user.avatar_url, htmlUrl: user.html_url },
        vercelConfigured: Boolean(process.env.VERCEL_TOKEN),
        vercelTeamConfigured: Boolean(process.env.VERCEL_TEAM_ID),
      });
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


async function mapWithConcurrency(items, concurrency, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      try {
        results[index] = await mapper(items[index], index);
      } catch (error) {
        results[index] = { error: error.message || "Falha ao ler arquivo." };
      }
    }
  }
  const count = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: count }, () => worker()));
  return results;
}

async function scanRepository(token, owner, repo, branch) {
  const { sha, tree } = await getBranchTree(token, owner, repo, branch);
  const entries = (tree.tree || []).filter((item) => item.type === "blob");
  const files = entries.map(treeFileSummary);
  const candidates = entries.filter((item) =>
    !isProtectedRepositoryPath(item.path) &&
    isReadableTextPath(item.path) &&
    (item.size || 0) <= 1000000
  );
  const maxTotalBytes = 3 * 1024 * 1024;
  const selected = [];
  let reservedBytes = 0;
  for (const item of candidates) {
    const size = item.size || 0;
    if (reservedBytes + size > maxTotalBytes) continue;
    selected.push(item);
    reservedBytes += size;
  }

  const scanned = await mapWithConcurrency(selected, 10, async (item) => {
    const file = await github(
      token,
      "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/contents/" + safePath(item.path) + "?ref=" + encodeURIComponent(branch)
    );
    if (file.encoding !== "base64" || typeof file.content !== "string") {
      throw new Error("O GitHub não retornou conteúdo em Base64.");
    }
    const content = Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8");
    return {
      path: item.path,
      kind: fileKind(item.path),
      size: item.size || 0,
      sha: item.sha,
      content,
    };
  });

  const contents = {};
  const readErrors = [];
  let readFiles = 0;
  let readBytes = 0;
  for (let index = 0; index < selected.length; index++) {
    const item = selected[index];
    const result = scanned[index];
    if (result && !result.error && typeof result.content === "string") {
      contents[item.path] = result.content;
      readFiles++;
      readBytes += result.size || 0;
    } else {
      readErrors.push(item.path);
    }
  }

  const counts = files.reduce((result, file) => {
    result[file.kind] = (result[file.kind] || 0) + 1;
    return result;
  }, {});
  const directories = new Set();
  for (const file of files) {
    const parts = file.path.split("/");
    for (let index = 1; index < parts.length; index++) directories.add(parts.slice(0, index).join("/"));
  }

  return {
    tree: {
      branch,
      treeSha: sha,
      truncated: !!tree.truncated,
      totalFiles: files.length,
      totalDirectories: directories.size,
      counts,
      files,
    },
    scan: {
      scannedTextFiles: readFiles,
      candidateTextFiles: candidates.length,
      skippedTextFiles: candidates.length - selected.length + readErrors.length,
      readErrors,
      scannedBytes: readBytes,
      contents,
    },
  };
}

  if (action === "scan" && method === "GET") {
    const session = await requireSession(req);
    const url = new URL(req.url, appUrl());
    const owner = url.searchParams.get("owner");
    const repo = url.searchParams.get("repo");
    const branch = url.searchParams.get("branch");
    if (!owner || !repo || !branch || !branch.startsWith("adailson-studio/")) {
      const error = new Error("Informe um repositório e uma branch de edição válida.");
      error.status = 400;
      throw error;
    }
    const result = await scanRepository(session.token, owner, repo, branch);
    return json(res, 200, result);
  }

  if (action === "tree" && method === "GET") {
    const session = await requireSession(req);
    const url = new URL(req.url, appUrl());
    const owner = url.searchParams.get("owner");
    const repo = url.searchParams.get("repo");
    const branch = url.searchParams.get("branch");
    if (!owner || !repo || !branch || !branch.startsWith("adailson-studio/")) {
      const error = new Error("Informe um repositório e uma branch de edição válida.");
      error.status = 400;
      throw error;
    }
    const { sha, tree } = await getBranchTree(session.token, owner, repo, branch);
    const files = (tree.tree || []).filter((item) => item.type === "blob").map(treeFileSummary);
    const counts = files.reduce((result, file) => {
      result[file.kind] = (result[file.kind] || 0) + 1;
      return result;
    }, {});
    const directories = new Set();
    for (const file of files) {
      const parts = file.path.split("/");
      for (let index = 1; index < parts.length; index++) directories.add(parts.slice(0, index).join("/"));
    }
    return json(res, 200, {
      branch,
      treeSha: sha,
      truncated: !!tree.truncated,
      totalFiles: files.length,
      totalDirectories: directories.size,
      counts,
      files,
    });
  }

  if (action === "file" && method === "GET") {
    const session = await requireSession(req);
    const url = new URL(req.url, appUrl());
    const owner = url.searchParams.get("owner");
    const repo = url.searchParams.get("repo");
    const branch = url.searchParams.get("branch");
    const path = url.searchParams.get("path") || "";
    if (!owner || !repo || !branch || !branch.startsWith("adailson-studio/")) {
      const error = new Error("Informe um repositório e uma branch de edição válida.");
      error.status = 400;
      throw error;
    }
    const file = await readRepositoryTextFile(session.token, owner, repo, branch, path);
    return json(res, 200, file);
  }

  if (action === "file-save" && method === "POST") {
    assertSameOrigin(req);
    const session = await requireSession(req);
    const body = await readBody(req);
    const owner = String(body.owner || "");
    const repo = String(body.repo || "");
    const branch = String(body.branch || "");
    const path = String(body.path || "");
    const content = body.content;
    if (!owner || !repo || !branch.startsWith("adailson-studio/") || !path || typeof content !== "string") {
      const error = new Error("Dados inválidos para salvar o arquivo.");
      error.status = 400;
      throw error;
    }
    if (isProtectedRepositoryPath(path) || path.startsWith("/") || path.split("/").includes("..") || !isReadableTextPath(path)) {
      const error = new Error("Este tipo de arquivo não pode ser alterado pelo editor de código.");
      error.status = 403;
      throw error;
    }
    if (Buffer.byteLength(content, "utf8") > 1000000) {
      const error = new Error("O arquivo excede o limite de 1 MB para edição.");
      error.status = 413;
      throw error;
    }
    // Read the current path to ensure it exists on the connected edit branch.
    await readRepositoryTextFile(session.token, owner, repo, branch, path);
    const commit = await createCommit(
      session.token,
      owner,
      repo,
      branch,
      { [path]: content },
      String(body.message || "chore(adailson-studio): edit " + path).slice(0, 120),
    );
    const repository = await getRepo(session.token, owner, repo);
    const project = await ensureVercelProject(owner, repo, repository.id);
    const preview = await createVercelPreviewDeployment(project, repository, branch, commit.sha, session.token);
    return json(res, 200, { path, commitSha: commit.sha, vercelProjectId: project.id, vercelProjectName: project.name, vercelDeploymentId: preview.deploymentId, preview });
  }

  if (action === "preview" && method === "GET") {
    const session = await requireSession(req);
    const url = new URL(req.url, appUrl());
    const owner = url.searchParams.get("owner");
    const repo = url.searchParams.get("repo");
    const branch = url.searchParams.get("branch");
    const expectedSha = url.searchParams.get("sha") || "";
    const deploymentId = url.searchParams.get("deploymentId") || "";
    if (!owner || !repo || !branch) {
      const error = new Error("Informe owner, repo e branch.");
      error.status = 400;
      throw error;
    }
    if (deploymentId) {
      const preview = await getVercelDeployment(deploymentId, owner, repo);
      return json(res, 200, preview);
    }

    // Upgrade older locally saved imports: provision Vercel and create a Preview deployment automatically.
    if (process.env.VERCEL_TOKEN) {
      const repository = await getRepo(session.token, owner, repo);
      const project = await ensureVercelProject(owner, repo, repository.id);
      const branchRef = await github(
        session.token,
        "/repos/" + safeSegment(owner) + "/" + safeSegment(repo) + "/git/ref/heads/" + safeRef(branch)
      );
      const currentSha = branchRef.object.sha;
      const deploymentSha = expectedSha || currentSha;
      const preview = await createVercelPreviewDeployment(project, repository, branch, deploymentSha, session.token);
      return json(res, 200, {
        ...preview,
        vercelProjectId: project.id,
        vercelProjectName: project.name,
        vercelProjectUrl: "https://vercel.com/dashboard",
      });
    }

    const preview = await previewDeployment(session.token, owner, repo, branch, expectedSha);
    return json(res, 200, preview);
  }

  if (action === "save" && method === "POST") {
    assertSameOrigin(req);
    const session = await requireSession(req);
    const body = await readBody(req);
    const owner = String(body.owner || "");
    const repo = String(body.repo || "");
    const branch = String(body.branch || "");
    const assetDir = body.assetDir === "public/" ? "public/" : "";
    if (!owner || !repo || !branch.startsWith("adailson-studio/")) {
      const error = new Error("Projeto ou branch de edição inválido.");
      error.status = 400;
      throw error;
    }
    const overrides = validateOverrides(body.overrides);
    const files = {
      [assetDir + "adailson-studio-overrides.json"]: JSON.stringify({ version: 1, items: overrides }, null, 2),
      [assetDir + "adailson-studio-overrides.css"]: overridesToCss(overrides),
    };
    const commit = await createCommit(
      session.token, owner, repo, branch, files,
      String(body.message || "chore(adailson-studio): update visual styles").slice(0, 120),
    );
    const repository = await getRepo(session.token, owner, repo);
    const project = await ensureVercelProject(owner, repo, repository.id);
    const preview = await createVercelPreviewDeployment(project, repository, branch, commit.sha, session.token);
    return json(res, 200, { commitSha: commit.sha, branch, vercelProjectId: project.id, vercelProjectName: project.name, vercelDeploymentId: preview.deploymentId, preview });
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