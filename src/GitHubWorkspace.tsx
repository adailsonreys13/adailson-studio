import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Check, ChevronRight, CircleAlert, ExternalLink, FileCode2, FileText, Folder, FolderOpen,
  Github, Globe, Image as ImageIcon, LoaderCircle, LockKeyhole, LogOut, Monitor, Move,
  RefreshCw, Save, Search, Smartphone, Tablet, Type, Upload, X,
} from "lucide-react";
import {
  createGitHubPullRequest,
  getGitHubPreview,
  scanGitHubProject,
  readGitHubProjectFile,
  saveGitHubProjectFile,
  getGitHubRepositories,
  getGitHubStatus,
  importGitHubRepository,
  logoutGitHub,
  saveGitHubOverrides,
  startGitHubLogin,
} from "./lib/github-api";
import type {
  GitHubRepository,
  GitHubProjectFile,
  GitHubProjectTree,
  GitHubProjectScan,
  GitHubFileContent,
  GitHubSession,
  GitHubSite,
  RemotePreview,
  VisualOverride,
} from "./lib/github-api";


const FILE_KIND_LABELS: Record<string, string> = {
  route: "Páginas e rotas",
  component: "Componentes",
  style: "Estilos",
  asset: "Imagens e arquivos",
  database: "Banco de dados",
  server: "Servidor e API",
  config: "Configurações",
  code: "Código",
  document: "Documentação",
  protected: "Arquivos protegidos",
  other: "Outros arquivos",
};

function formatFileSize(size: number): string {
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
  return (size / (1024 * 1024)).toFixed(1) + " MB";
}

function fileIcon(kind: string) {
  if (kind === "asset") return <ImageIcon size={14} />;
  if (kind === "protected") return <LockKeyhole size={14} />;
  if (kind === "route" || kind === "component" || kind === "code" || kind === "server") return <FileCode2 size={14} />;
  if (kind === "style") return <FileText size={14} />;
  return <FileText size={14} />;
}

const STORAGE_KEY = "adailson-studio-github-sites-v1";

type SelectedElement = {
  selector: string;
  tag: string;
  text: string;
  canEditText: boolean;
  src: string;
  alt: string;
  href: string;
  styles: Record<string, string>;
};

type InspectorDraft = {
  text: string;
  src: string;
  alt: string;
  href: string;
  width: string;
  height: string;
  fontSize: string;
  color: string;
  backgroundColor: string;
  paddingTop: string;
  paddingBottom: string;
  marginTop: string;
  marginBottom: string;
  borderRadius: string;
  moveX: number;
  moveY: number;
};

type Props = { open: boolean; onClose: () => void };

function loadSites(): GitHubSite[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function persistSites(sites: GitHubSite[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sites));
  } catch (error) {
    console.error("Não foi possível salvar os repositórios conectados neste navegador.", error);
  }
}

function colorHex(value: string): string {
  if (!value) return "#ffffff";
  if (value.startsWith("#") && /^#[0-9a-f]{6}$/i.test(value)) return value;
  const match = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return "#ffffff";
  return "#" + match.slice(1, 4).map((part) => Number(part).toString(16).padStart(2, "0")).join("");
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (item) => item.toString(16).padStart(2, "0")).join("");
}

function editorUrl(site: GitHubSite, token: string, previewBypassSecret = ""): string {
  if (!site.previewUrl) return "";
  const url = new URL(site.previewUrl);
  url.searchParams.set("adailson-studio-edit", "1");
  url.searchParams.set("asToken", token);
  url.searchParams.set("studio-refresh", site.commitSha.slice(0, 8));
  if (previewBypassSecret) {
    // Vercel documents this URL-based automation bypass for browser contexts that cannot set request headers.
    url.searchParams.set("x-vercel-protection-bypass", previewBypassSecret);
    url.searchParams.set("x-vercel-set-bypass-cookie", "samesitenone");
  } else {
    url.searchParams.delete("x-vercel-protection-bypass");
    url.searchParams.delete("x-vercel-set-bypass-cookie");
  }
  return url.toString();
}

function readSessionPreviewBypass(siteId: string): string {
  try {
    return window.sessionStorage.getItem("adailson-studio-vercel-bypass:" + siteId) || "";
  } catch {
    return "";
  }
}

function createDraft(element: SelectedElement): InspectorDraft {
  return {
    text: element.text || "",
    src: element.src || "",
    alt: element.alt || "",
    href: element.href || "",
    width: element.styles.width || "",
    height: element.styles.height || "",
    fontSize: element.styles.fontSize || "",
    color: colorHex(element.styles.color || ""),
    backgroundColor: colorHex(element.styles.backgroundColor || ""),
    paddingTop: element.styles.paddingTop || "",
    paddingBottom: element.styles.paddingBottom || "",
    marginTop: element.styles.marginTop || "",
    marginBottom: element.styles.marginBottom || "",
    borderRadius: element.styles.borderRadius || "",
    moveX: 0,
    moveY: 0,
  };
}

export default function GitHubWorkspace({ open, onClose }: Props) {
  const [session, setSession] = useState<GitHubSession>({ connected: false });
  const [checkingSession, setCheckingSession] = useState(true);
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [loadingRepositories, setLoadingRepositories] = useState(false);
  const [sites, setSites] = useState<GitHubSite[]>(loadSites);
  const [search, setSearch] = useState("");
  const [activeSite, setActiveSite] = useState<GitHubSite | null>(null);
  const [busyRepo, setBusyRepo] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => persistSites(sites), [sites]);

  const refreshSession = useCallback(async () => {
    setCheckingSession(true);
    setError("");
    try {
      const result = await getGitHubStatus();
      setSession(result);
      if (result.connected) {
        setLoadingRepositories(true);
        const repoResult = await getGitHubRepositories();
        setRepositories(repoResult.repositories);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível verificar o GitHub.");
    } finally {
      setLoadingRepositories(false);
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    if (open) void refreshSession();
  }, [open, refreshSession]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const githubState = query.get("github");
    if (githubState === "connected") {
      setMessage("GitHub conectado. Escolha um repositório para importar.");
    } else if (githubState === "error") {
      const reason = query.get("reason");
      const messages: Record<string, string> = {
        config: "A Vercel não encontrou todas as variáveis OAuth. Confira APP_URL, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET e SESSION_SECRET e faça um novo deploy.",
        state: "O retorno do GitHub chegou por um endereço diferente do início do login ou o cookie de segurança expirou. Inicie a conexão novamente pelo domínio principal.",
        denied: "A autorização foi cancelada no GitHub. Clique em Conectar GitHub e autorize o Adailson Studio.",
        incorrect_client_credentials: "O GitHub rejeitou o Client ID ou Client Secret. Confira as credenciais cadastradas na Vercel.",
        bad_verification_code: "O código OAuth expirou ou já foi utilizado. Inicie a conexão novamente.",
        redirect_uri_mismatch: "O endereço de retorno não corresponde ao cadastrado na GitHub OAuth App.",
        credentials: "O GitHub não aceitou as credenciais ou o endereço de retorno. Confira a OAuth App e as variáveis da Vercel.",
      };
      setError(messages[reason || ""] || "A conexão com o GitHub não foi concluída. Confira as configurações OAuth e tente novamente.");
    }
    if (githubState) {
      query.delete("github");
      query.delete("reason");
      const cleaned = window.location.pathname + (query.toString() ? "?" + query.toString() : "") + window.location.hash;
      window.history.replaceState({}, "", cleaned);
    }
  }, []);

  const filteredRepositories = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!term) return repositories;
    return repositories.filter((repo) =>
      repo.fullName.toLocaleLowerCase("pt-BR").includes(term) ||
      (repo.description || "").toLocaleLowerCase("pt-BR").includes(term),
    );
  }, [repositories, search]);

  const connectRepository = async (repo: GitHubRepository) => {
    setBusyRepo(repo.fullName);
    setError("");
    setMessage("");
    try {
      const result = await importGitHubRepository(repo.owner, repo.name);
      const site: GitHubSite = {
        id: `${repo.id}-${result.branch}`,
        owner: result.owner,
        repo: result.repo,
        fullName: result.fullName,
        defaultBranch: result.defaultBranch,
        branch: result.branch,
        indexPath: result.indexPath,
        framework: result.framework,
        assetDir: result.assetDir,
        vercelProjectId: result.vercelProjectId,
        vercelProjectName: result.vercelProjectName,
        vercelProjectUrl: result.vercelProjectUrl,
        vercelDeploymentId: result.vercelDeploymentId,
        htmlUrl: result.htmlUrl,
        private: result.private,
        commitSha: result.commitSha,
        previewUrl: result.preview.ready ? result.preview.url || null : null,
        previewCommitSha: result.preview.ready ? result.preview.commitSha : undefined,
        createdAt: new Date().toISOString(),
      };
      setSites((current) => [site, ...current.filter((item) => item.id !== site.id)]);
      setActiveSite(site);
      setMessage("Repositório importado. A branch de edição foi criada sem alterar a branch principal.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível importar o repositório.");
    } finally {
      setBusyRepo("");
    }
  };

  const handleLogout = async () => {
    try {
      await logoutGitHub();
      setSession({ connected: false });
      setRepositories([]);
      setMessage("Conta GitHub desconectada deste navegador.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível desconectar.");
    }
  };

  const updateSite = (updated: GitHubSite) => {
    setSites((current) => current.map((site) => site.id === updated.id ? updated : site));
    setActiveSite(updated);
  };

  if (!open) return null;

  if (activeSite) {
    return (
      <GitHubSiteEditor
        site={activeSite}
        onBack={() => setActiveSite(null)}
        onUpdate={updateSite}
      />
    );
  }

  return (
    <div className="github-workspace-overlay">
      <main className="github-workspace">
        <header className="github-workspace-header">
          <button className="github-back-button" onClick={onClose}><ArrowLeft size={17} /> Voltar ao Studio</button>
          <div className="github-workspace-brand"><span><Github size={19} /></span><strong>Conectar ao GitHub</strong></div>
          <button className="github-close-button" onClick={onClose} aria-label="Fechar"><X size={19} /></button>
        </header>

        <section className="github-workspace-content">
          <div className="github-workspace-intro">
            <div className="eyebrow"><Github size={14} /> CÓDIGO E ARQUIVOS NO GITHUB</div>
            <h1>Traga seu site para<br /><span>o editor visual.</span></h1>
            <p>Conecte um repositório. O Studio cria uma branch de edição e a Vercel disponibiliza uma prévia isolada.</p>
          </div>

          {message && <div className="github-notice"><Check size={16} />{message}</div>}
          {error && <div className="github-error"><CircleAlert size={16} />{error}</div>}

          {checkingSession ? (
            <div className="github-loading"><LoaderCircle className="spin" size={22} /> Verificando conexão com GitHub…</div>
          ) : !session.connected ? (
            <section className="github-connect-card">
              <div className="github-connect-icon"><Github size={26} /></div>
              <div>
                <h2>Conecte sua conta GitHub</h2>
                <p>O acesso será autorizado pelo próprio GitHub. O Studio só poderá acessar os repositórios permitidos pela sua autorização.</p>
              </div>
              <button className="github-primary-button" onClick={startGitHubLogin}><Github size={16} /> Conectar GitHub</button>
              <small>Requer configurar uma GitHub OAuth App e as variáveis seguras na Vercel.</small>
            </section>
          ) : (
            <>
              <div className="github-account-row">
                <div className="github-user">
                  {session.user?.avatarUrl ? <img src={session.user.avatarUrl} alt="" /> : <Github size={20} />}
                  <div><strong>@{session.user?.login}</strong><span>Conta conectada</span></div>
                </div>
                <button className="github-quiet-button" onClick={() => void handleLogout()}><LogOut size={14} /> Desconectar</button>
              </div>
              {!session.vercelConfigured && (
                <div className="github-vercel-setup-warning">
                  <div><Globe size={17}/></div>
                  <section>
                    <strong>Ative a criação automática de prévias</strong>
                    <p>Falta cadastrar <code>VERCEL_TOKEN</code> nas variáveis de ambiente do projeto Adailson Studio. Depois disso, o Studio criará e conectará cada projeto Vercel automaticamente, sem você precisar abrir a tela New Project.</p>
                    <a href="https://vercel.com/account/tokens" target="_blank" rel="noreferrer">Criar Access Token da Vercel <ExternalLink size={12}/></a>
                  </section>
                </div>
              )}

              {sites.length > 0 && (
                <section className="github-linked-sites">
                  <div className="github-section-heading"><div><h2>Sites conectados</h2><p>Continue editando uma branch já criada.</p></div><span>{sites.length} site(s)</span></div>
                  <div className="github-linked-grid">
                    {sites.map((site) => (
                      <article className="github-linked-card" key={site.id}>
                        <div className="github-linked-icon"><Globe size={19} /></div>
                        <div className="github-linked-info"><strong>{site.fullName}</strong><span>Branch: {site.branch}</span><small>{site.previewUrl ? "Prévia disponível" : "Aguardando primeira prévia"}</small></div>
                        <button className="github-primary-button compact" onClick={() => setActiveSite(site)}>Abrir editor <ChevronRight size={15} /></button>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <section className="github-repository-section">
                <div className="github-section-heading"><div><h2>Seus repositórios</h2><p>Escolha o código do site que deseja editar.</p></div><span>{repositories.length} encontrado(s)</span></div>
                <label className="github-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou descrição…" /></label>
                {loadingRepositories ? (
                  <div className="github-loading"><LoaderCircle className="spin" size={20} /> Carregando repositórios…</div>
                ) : (
                  <div className="github-repository-list">
                    {filteredRepositories.map((repo) => (
                      <article className="github-repository-row" key={repo.id}>
                        <span className="github-repository-icon"><Github size={19} /></span>
                        <div className="github-repository-info">
                          <strong>{repo.fullName}</strong>
                          <span>{repo.description || "Sem descrição"}</span>
                          <small>{repo.private ? "Privado" : "Público"} · {repo.language || "Linguagem não identificada"} · branch {repo.defaultBranch}</small>
                        </div>
                        {!repo.canWrite ? (
                          <span className="github-readonly-label">Somente leitura</span>
                        ) : (
                          <button className="github-import-button" disabled={busyRepo !== ""} onClick={() => void connectRepository(repo)}>
                            {busyRepo === repo.fullName ? <><LoaderCircle className="spin" size={15} /> Importando</> : <><Upload size={15} /> Importar</>}
                          </button>
                        )}
                      </article>
                    ))}
                    {!filteredRepositories.length && <div className="github-empty">Nenhum repositório corresponde à busca.</div>}
                  </div>
                )}
              </section>
            </>
          )}

          <div className="github-flow-note">
            <div><Github size={18} /><strong>GitHub</strong><span>arquivos e versões</span></div>
            <ChevronRight size={16} />
            <div><FileCode2 size={18} /><strong>Studio</strong><span>edição visual</span></div>
            <ChevronRight size={16} />
            <div><Globe size={18} /><strong>Vercel</strong><span>pré-visualização</span></div>
          </div>
        </section>
      </main>
    </div>
  );
}

function GitHubSiteEditor({ site, onBack, onUpdate }: {
  site: GitHubSite;
  onBack: () => void;
  onUpdate: (site: GitHubSite) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const popupRef = useRef<Window | null>(null);
  const tokenRef = useRef<string>(randomToken());
  const [selected, setSelected] = useState<SelectedElement | null>(null);
  const [draft, setDraft] = useState<InspectorDraft | null>(null);
  const [runtimeReady, setRuntimeReady] = useState(false);
  const [preview, setPreview] = useState<RemotePreview | null>(null);
  const [saving, setSaving] = useState(false);
  const [creatingPullRequest, setCreatingPullRequest] = useState(false);
  const [waitingPreview, setWaitingPreview] = useState(false);
  const [previewTimedOut, setPreviewTimedOut] = useState(false);
  const [previewRetryVersion, setPreviewRetryVersion] = useState(0);
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewWidth, setPreviewWidth] = useState(1440);
  const [previewBypassSecret, setPreviewBypassSecret] = useState(() => readSessionPreviewBypass(site.id));
  const [previewBypassDraft, setPreviewBypassDraft] = useState(() => readSessionPreviewBypass(site.id));
  const [workspaceTab, setWorkspaceTab] = useState<"preview" | "files">("preview");
  const [projectTree, setProjectTree] = useState<GitHubProjectTree | null>(null);
  const [projectScan, setProjectScan] = useState<GitHubProjectScan["scan"] | null>(null);
  const [loadingTree, setLoadingTree] = useState(false);
  const [treeVersion, setTreeVersion] = useState(0);
  const [fileSearch, setFileSearch] = useState("");
  const [activeFile, setActiveFile] = useState<GitHubProjectFile | null>(null);
  const [fileContent, setFileContent] = useState<GitHubFileContent | null>(null);
  const [fileDraft, setFileDraft] = useState("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [savingFile, setSavingFile] = useState(false);
  const [fileDirty, setFileDirty] = useState(false);
  const [fileError, setFileError] = useState("");


  useEffect(() => {
    let cancelled = false;
    setLoadingTree(true);
    setFileError("");
    scanGitHubProject(site)
      .then((result) => {
        if (cancelled) return;
        setProjectTree(result.tree);
        setProjectScan(result.scan);
      })
      .catch((requestError) => {
        if (!cancelled) setFileError(requestError instanceof Error ? requestError.message : "Não foi possível ler os arquivos do repositório.");
      })
      .finally(() => { if (!cancelled) setLoadingTree(false); });
    return () => { cancelled = true; };
  }, [site.owner, site.repo, site.branch, site.commitSha, treeVersion]);

  const groupedFiles = useMemo(() => {
    const files = projectTree?.files || [];
    const searchTerm = fileSearch.trim().toLocaleLowerCase("pt-BR");
    const filtered = files.filter((file) => {
      if (!searchTerm) return true;
      if (file.path.toLocaleLowerCase("pt-BR").includes(searchTerm)) return true;
      return (projectScan?.contents[file.path] || "").toLocaleLowerCase("pt-BR").includes(searchTerm);
    });
    const groups: Record<string, GitHubProjectFile[]> = {};
    for (const file of filtered) {
      (groups[file.kind] ||= []).push(file);
    }
    return groups;
  }, [projectTree, fileSearch, projectScan]);

  const openProjectFile = async (file: GitHubProjectFile) => {
    setActiveFile(file);
    setFileContent(null);
    setFileDraft("");
    setFileDirty(false);
    setFileError("");
    if (file.protected) {
      setFileError("Arquivo protegido: por segurança, o conteúdo de segredos e arquivos de credenciais não pode ser exibido.");
      return;
    }
    if (!file.readable && file.kind !== "asset") {
      setFileError("Este arquivo está listado no projeto, mas não está disponível para edição textual nesta versão.");
      return;
    }
    setLoadingFile(true);
    try {
      const scannedText = projectScan?.contents[file.path];
      if (typeof scannedText === "string") {
        setFileContent({
          path: file.path,
          name: file.name,
          size: file.size,
          sha: file.sha,
          content: scannedText,
          binary: false,
          kind: file.kind,
          htmlUrl: "https://github.com/" + site.fullName + "/blob/" + site.branch.split("/").map(encodeURIComponent).join("/") + "/" + file.path.split("/").map(encodeURIComponent).join("/"),
        });
        setFileDraft(scannedText);
      } else {
        const result = await readGitHubProjectFile(site, file.path);
        setFileContent(result);
        setFileDraft(result.content || "");
      }
    } catch (requestError) {
      setFileError(requestError instanceof Error ? requestError.message : "Não foi possível abrir o arquivo.");
    } finally {
      setLoadingFile(false);
    }
  };

  const saveOpenFile = async () => {
    if (!activeFile || !fileContent || !fileDirty) return;
    setSavingFile(true);
    setFileError("");
    try {
      const result = await saveGitHubProjectFile(site, activeFile.path, fileDraft);
      const updated: GitHubSite = {
        ...site,
        commitSha: result.commitSha,
        vercelProjectId: result.vercelProjectId || site.vercelProjectId,
        vercelProjectName: result.vercelProjectName || site.vercelProjectName,
        vercelDeploymentId: result.vercelDeploymentId,
        previewUrl: null,
        previewCommitSha: undefined,
      };
      onUpdate(updated);
      setFileContent({ ...fileContent, content: fileDraft });
      setFileDirty(false);
      setSaveMessage("Arquivo salvo no GitHub. A Vercel está gerando uma nova prévia.");
      setWorkspaceTab("files");
      setRuntimeReady(false);
      setWaitingPreview(true);
      setProjectTree(null);
      setProjectScan(null);
      setTreeVersion((value) => value + 1);
    } catch (requestError) {
      setFileError(requestError instanceof Error ? requestError.message : "Não foi possível salvar o arquivo no GitHub.");
    } finally {
      setSavingFile(false);
    }
  };

  const previewLink = site.previewUrl ? editorUrl(site, tokenRef.current, previewBypassSecret) : "";

  const applyPreviewBypass = () => {
    const value = previewBypassDraft.trim();
    try {
      if (value) window.sessionStorage.setItem("adailson-studio-vercel-bypass:" + site.id, value);
      else window.sessionStorage.removeItem("adailson-studio-vercel-bypass:" + site.id);
    } catch {
      setError("O navegador não permitiu guardar o acesso temporário. Tente novamente nesta aba.");
      return;
    }
    setPreviewBypassSecret(value);
    setPreviewVersion((current) => current + 1);
    setRuntimeReady(false);
    setError("");
  };

  const clearPreviewBypass = () => {
    setPreviewBypassDraft("");
    setPreviewBypassSecret("");
    try {
      window.sessionStorage.removeItem("adailson-studio-vercel-bypass:" + site.id);
    } catch {
      // The secret also disappears when this editor tab/session is closed.
    }
    setPreviewVersion((current) => current + 1);
    setRuntimeReady(false);
  };

  const postToPreview = useCallback((message: Record<string, unknown>) => {
    const payload = { ...message, channel: "adailson-studio", token: tokenRef.current };
    iframeRef.current?.contentWindow?.postMessage(payload, "*");
    if (popupRef.current && !popupRef.current.closed) popupRef.current.postMessage(payload, "*");
  }, []);

  useEffect(() => {
    if (site.previewUrl && site.previewCommitSha === site.commitSha) {
      setPreview({ ready: true, url: site.previewUrl, state: "success", commitSha: site.commitSha });
      setPreviewTimedOut(false);
      setWaitingPreview(false);
      return;
    }
    let stopped = false;
    let timer: number | undefined;
    const startedAt = Date.now();
    setPreviewTimedOut(false);
    setWaitingPreview(true);

    const check = async () => {
      let latestResult: RemotePreview | null = null;
      try {
        const result = await getGitHubPreview(site, site.commitSha);
        if (stopped) return;
        latestResult = result;
        setPreview(result);
        if (result.deploymentId && result.deploymentId !== site.vercelDeploymentId) {
          onUpdate({
            ...site,
            vercelProjectId: result.vercelProjectId || site.vercelProjectId,
            vercelProjectName: result.vercelProjectName || site.vercelProjectName,
            vercelProjectUrl: result.vercelProjectUrl || site.vercelProjectUrl,
            vercelDeploymentId: result.deploymentId,
          });
        }
        if (result.ready && result.url && (!result.commitSha || result.commitSha === site.commitSha)) {
          onUpdate({ ...site, previewUrl: result.url, previewCommitSha: site.commitSha });
          setPreviewTimedOut(false);
          setWaitingPreview(false);
          return;
        }
      } catch (requestError) {
        if (!stopped) {
          setError(requestError instanceof Error ? requestError.message : "Não foi possível consultar a prévia.");
        }
      }

      if (stopped) return;
      if (latestResult && ["error", "canceled"].includes(String(latestResult.state).toLowerCase())) {
        setPreviewTimedOut(true);
        setWaitingPreview(false);
        setError(latestResult.description || "A Vercel não conseguiu compilar este projeto. Consulte os logs do deployment.");
        return;
      }
      if (Date.now() - startedAt >= 300000) {
        setPreviewTimedOut(true);
        setWaitingPreview(false);
        setPreview({
          ready: false,
          state: "not-connected",
          description: "A Vercel ainda não concluiu a prévia após cinco minutos. Confira o build e as permissões da integração. O projeto é criado automaticamente pelo Studio usando seu VERCEL_TOKEN.",
          commitSha: site.commitSha,
        });
        return;
      }
      timer = window.setTimeout(check, 6000);
    };

    void check();
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [site.id, site.branch, site.commitSha, site.previewUrl, site.previewCommitSha, site.vercelDeploymentId, onUpdate, previewRetryVersion]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      const message = event.data;
      const validSource = event.source === iframeRef.current?.contentWindow || event.source === popupRef.current;
      if (!validSource || !message || message.channel !== "adailson-studio" || message.token !== tokenRef.current) return;

      if (message.type === "RUNTIME_CONNECTED" || message.type === "RUNTIME_READY") {
        setRuntimeReady(true);
      }
      if (message.type === "ELEMENT_SELECTED" && message.element) {
        const element = message.element as SelectedElement;
        setSelected(element);
        setDraft(createDraft(element));
      }
      if (message.type === "EXPORT_RESULT" && Array.isArray(message.overrides)) {
        void persistChanges(message.overrides as VisualOverride[]);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [site]);

  const persistChanges = async (overrides: VisualOverride[]) => {
    setSaving(true);
    setError("");
    setSaveMessage("Enviando alterações ao GitHub…");
    try {
      const result = await saveGitHubOverrides(site, overrides);
      const updated: GitHubSite = {
        ...site,
        commitSha: result.commitSha,
        vercelProjectId: result.vercelProjectId || site.vercelProjectId,
        vercelProjectName: result.vercelProjectName || site.vercelProjectName,
        vercelDeploymentId: result.vercelDeploymentId,
        previewUrl: null,
        previewCommitSha: undefined,
      };
      onUpdate(updated);
      setPreview(result.preview);
      setRuntimeReady(false);
      setWaitingPreview(true);
      setSaveMessage("Commit criado. Aguardando a nova prévia da Vercel…");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível salvar no GitHub.");
      setSaveMessage("");
    } finally {
      setSaving(false);
    }
  };

  const applyPatch = (patch: Record<string, unknown>) => {
    if (!selected) return;
    postToPreview({ action: "APPLY", selector: selected.selector, patch });
    setDraft((current) => current ? {
      ...current,
      ...(typeof patch.text === "string" ? { text: patch.text } : {}),
      ...(typeof patch.src === "string" ? { src: patch.src } : {}),
      ...(typeof patch.alt === "string" ? { alt: patch.alt } : {}),
      ...(typeof patch.href === "string" ? { href: patch.href } : {}),
    } : current);
  };

  const changeStyle = (key: string, value: string) => {
    if (!draft) return;
    setDraft((current) => current ? { ...current, [key]: value } : current);
    applyPatch({ style: { [key]: value } });
  };

  const changeText = (value: string) => {
    if (!draft) return;
    setDraft((current) => current ? { ...current, text: value } : current);
    applyPatch({ text: value });
  };

  const changeAttribute = (key: "src" | "alt" | "href", value: string) => {
    if (!draft) return;
    setDraft((current) => current ? { ...current, [key]: value } : current);
    applyPatch({ [key]: value });
  };

  const openPreviewInTab = () => {
    if (!previewLink) return;
    const popup = window.open(previewLink, "_blank");
    if (popup) popupRef.current = popup;
    else setError("O navegador bloqueou a nova janela. Libere pop-ups para este site.");
  };

  const save = () => {
    if (!runtimeReady) {
      setError("O inspetor ainda não se conectou à prévia. Aguarde o site carregar ou abra a prévia em uma nova aba.");
      return;
    }
    setSaving(true);
    setSaveMessage("Preparando alterações…");
    postToPreview({ action: "EXPORT" });
  };

  const createPullRequest = async () => {
    setCreatingPullRequest(true);
    setError("");
    try {
      const result = await createGitHubPullRequest(site);
      window.open(result.htmlUrl, "_blank", "noopener,noreferrer");
      setSaveMessage(result.existing ? "Pull request existente aberto no GitHub." : "Pull request criado. Revise antes de integrar.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível criar o pull request.");
    } finally {
      setCreatingPullRequest(false);
    }
  };

  return (
    <div className="github-site-editor">
      <header className="github-site-header">
        <button className="github-back-button" onClick={onBack}><ArrowLeft size={17} /> Repositórios</button>
        <div className="github-site-title">
          <Github size={17} />
          <div><strong>{site.fullName}</strong><span>{site.branch}</span></div>
        </div>
        <div className="github-site-actions">
          <span className={runtimeReady ? "github-runtime-status ready" : "github-runtime-status"}><i />{runtimeReady ? "Inspetor conectado" : "Conectando inspetor"}</span>
          <button className="github-quiet-button" onClick={openPreviewInTab} disabled={!previewLink}><ExternalLink size={14} /> Abrir site</button>
          <button className="github-save-button" onClick={save} disabled={saving || !runtimeReady}><Save size={15} /> {saving ? "Salvando" : "Salvar no GitHub"}</button>
          <button className="github-publish-button" onClick={() => void createPullRequest()} disabled={creatingPullRequest}><Check size={15} /> {creatingPullRequest ? "Criando PR" : "Revisar e publicar"}</button>
        </div>
      </header>

      <div className="github-editor-main">
        <aside className="github-inspector">
          <div className="github-inspector-heading"><div><span>EDITOR VISUAL</span><h2>Propriedades</h2></div><button onClick={() => { setSelected(null); setDraft(null); postToPreview({ action: "CLEAR_SELECTION" }); }} aria-label="Limpar seleção"><X size={15} /></button></div>

          {!selected || !draft ? (
            <div className="github-inspector-empty">
              <MousePointerIcon />
              <h3>Selecione um elemento</h3>
              <p>Clique em um título, imagem, botão ou seção na prévia do site para editar suas propriedades.</p>
            </div>
          ) : (
            <>
              <div className="github-selected-info"><span className="github-tag-icon"><Type size={15} /></span><div><strong>{selected.tag}</strong><small>{selected.selector}</small></div></div>

              {selected.canEditText && (
                <div className="github-field-group">
                  <label>Conteúdo do texto</label>
                  <textarea rows={4} value={draft.text} onChange={(event) => changeText(event.target.value)} />
                </div>
              )}

              {selected.tag === "img" && (
                <>
                  <div className="github-field-group"><label>URL da imagem</label><input value={draft.src} onChange={(event) => changeAttribute("src", event.target.value)} /></div>
                  <div className="github-field-group"><label>Texto alternativo</label><input value={draft.alt} onChange={(event) => changeAttribute("alt", event.target.value)} /></div>
                </>
              )}

              {selected.tag === "a" && (
                <div className="github-field-group"><label>Destino do link</label><input value={draft.href} onChange={(event) => changeAttribute("href", event.target.value)} /></div>
              )}

              <div className="github-field-separator">DIMENSÕES</div>
              <div className="github-field-grid">
                <div className="github-field-group"><label>Largura</label><input value={draft.width} placeholder="auto / 100% / 300px" onChange={(event) => changeStyle("width", event.target.value)} /></div>
                <div className="github-field-group"><label>Altura</label><input value={draft.height} placeholder="auto / 300px" onChange={(event) => changeStyle("height", event.target.value)} /></div>
                <div className="github-field-group"><label>Fonte</label><input value={draft.fontSize} placeholder="16px" onChange={(event) => changeStyle("fontSize", event.target.value)} /></div>
                <div className="github-field-group"><label>Arredondamento</label><input value={draft.borderRadius} placeholder="0px" onChange={(event) => changeStyle("borderRadius", event.target.value)} /></div>
              </div>

              <div className="github-field-separator">ESPAÇAMENTO</div>
              <div className="github-field-grid">
                <div className="github-field-group"><label>Margem superior</label><input value={draft.marginTop} onChange={(event) => changeStyle("marginTop", event.target.value)} /></div>
                <div className="github-field-group"><label>Margem inferior</label><input value={draft.marginBottom} onChange={(event) => changeStyle("marginBottom", event.target.value)} /></div>
                <div className="github-field-group"><label>Padding superior</label><input value={draft.paddingTop} onChange={(event) => changeStyle("paddingTop", event.target.value)} /></div>
                <div className="github-field-group"><label>Padding inferior</label><input value={draft.paddingBottom} onChange={(event) => changeStyle("paddingBottom", event.target.value)} /></div>
              </div>

              <div className="github-field-separator">CORES</div>
              <div className="github-color-row">
                <label><span>Texto</span><input type="color" value={draft.color} onChange={(event) => changeStyle("color", event.target.value)} /></label>
                <label><span>Fundo</span><input type="color" value={draft.backgroundColor} onChange={(event) => changeStyle("backgroundColor", event.target.value)} /></label>
              </div>

              <div className="github-field-separator">POSICIONAMENTO</div>
              <div className="github-move-controls">
                <div><label><Move size={13} /> Horizontal</label><input type="range" min="-200" max="200" value={draft.moveX} onChange={(event) => {
                  const moveX = Number(event.target.value);
                  setDraft((current) => current ? { ...current, moveX } : current);
                  changeStyle("translate", moveX + "px " + draft.moveY + "px");
                }} /><strong>{draft.moveX}px</strong></div>
                <div><label><Move size={13} /> Vertical</label><input type="range" min="-200" max="200" value={draft.moveY} onChange={(event) => {
                  const moveY = Number(event.target.value);
                  setDraft((current) => current ? { ...current, moveY } : current);
                  changeStyle("translate", draft.moveX + "px " + moveY + "px");
                }} /><strong>{draft.moveY}px</strong></div>
              </div>
            </>
          )}

          <div className="github-inspector-footer">
            {error && <div className="github-error small"><CircleAlert size={14} />{error}</div>}
            {saveMessage && <div className="github-save-message"><Check size={14} />{saveMessage}</div>}
            <button className="github-save-button full" onClick={save} disabled={saving || !runtimeReady}><Save size={15} /> Salvar alterações no GitHub</button>
            <button className="github-publish-button full" onClick={() => void createPullRequest()} disabled={creatingPullRequest}><Check size={15} /> Criar PR para produção</button>
          </div>
        </aside>

        <section className="github-preview-area">
          <div className="github-preview-toolbar">
            <div className="github-workspace-tabs">
              <button className={workspaceTab === "preview" ? "active" : ""} onClick={() => setWorkspaceTab("preview")}><Monitor size={14} /> Prévia</button>
              <button className={workspaceTab === "files" ? "active" : ""} onClick={() => setWorkspaceTab("files")}><FolderOpen size={14} /> Todos os arquivos <span>{projectTree?.totalFiles ?? "…"}</span></button>
            </div>
            {workspaceTab === "preview" && (
              <>
                <div className="github-preview-toolbar-label"><span className="preview-live-dot" /> PRÉVIA VERCEL <small>{site.previewUrl ? new URL(site.previewUrl).host : "aguardando deploy"}</small></div>
                <div className="github-preview-devices"><button className={previewWidth === 1440 ? "active" : ""} title="Desktop" onClick={() => setPreviewWidth(1440)}><Monitor size={15} /></button><button className={previewWidth === 768 ? "active" : ""} title="Tablet" onClick={() => setPreviewWidth(768)}><Tablet size={15} /></button><button className={previewWidth === 390 ? "active" : ""} title="Celular" onClick={() => setPreviewWidth(390)}><Smartphone size={15} /></button><button title="Atualizar prévia" onClick={() => setPreviewVersion((value) => value + 1)}><RefreshCw size={14} /></button></div>
              </>
            )}
          </div>

          {workspaceTab === "preview" ? (
            <>
              {previewLink && (
                <div className="github-preview-access">
                  <div className="github-preview-access-heading">
                    <LockKeyhole size={14}/>
                    <strong>Acesso à prévia protegida</strong>
                    <span>{previewBypassSecret ? "Acesso aplicado nesta sessão" : "Necessário se a Vercel bloquear o iframe"}</span>
                  </div>
                  <div className="github-preview-access-controls">
                    <input
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      value={previewBypassDraft}
                      onChange={(event) => setPreviewBypassDraft(event.target.value)}
                      placeholder="Cole o Protection Bypass Secret deste projeto Vercel"
                      aria-label="Protection Bypass Secret da Vercel"
                    />
                    <button onClick={applyPreviewBypass} disabled={!previewBypassDraft.trim()}>Aplicar acesso</button>
                    {previewBypassSecret && <button className="github-preview-access-clear" onClick={clearPreviewBypass}>Limpar</button>}
                  </div>
                  <small>Crie em Vercel → projeto deste site → Settings → Deployment Protection → Protection Bypass for Automation → Add Secret. O segredo fica somente na sessão desta aba. A Vercel recomenda <code>x-vercel-set-bypass-cookie=samesitenone</code> para iframes.</small>
                </div>
              )}
              {previewLink ? (
                <iframe
                  key={site.commitSha + "-" + previewVersion}
                  ref={iframeRef}
                  className="github-preview-iframe"
                  style={{ width: Math.min(previewWidth, 1440), maxWidth: "100%" }}
                  src={previewLink}
                  title={"Prévia de " + site.fullName}
                  allow="clipboard-read; clipboard-write"
                />
              ) : (
                <div className={"github-preview-waiting" + (previewTimedOut ? " timed-out" : "")}>
                  <span className="github-preview-spinner">{previewTimedOut ? <CircleAlert size={27} /> : <LoaderCircle size={28} />}</span>
                  <h2>{previewTimedOut ? "A prévia não ficou pronta" : waitingPreview ? "Preparando sua prévia" : "Aguardando implantação"}</h2>
                  <p>{preview?.description || "A Vercel precisa concluir a primeira compilação da branch de edição antes de abrir o site aqui."}</p>
                  {previewTimedOut && (
                    <div className="github-preview-steps">
                      <strong>Como liberar a prévia deste site</strong>
                      <span>1. Confira se <b>VERCEL_TOKEN</b> está cadastrado no projeto Adailson Studio.</span>
                      <span>2. O token precisa poder criar projetos e deployments na sua conta Vercel.</span>
                      <span>3. Confira se o GitHub App da Vercel tem acesso ao repositório <b>{site.fullName}</b>.</span>
                    </div>
                  )}
                  <div className="github-preview-links">
                    <a href={"https://github.com/" + site.fullName + "/tree/" + site.branch.split("/").map(encodeURIComponent).join("/")} target="_blank" rel="noreferrer">Ver arquivos desta branch <ExternalLink size={13} /></a>
                    <a href={site.vercelProjectUrl || "https://vercel.com/dashboard"} target="_blank" rel="noreferrer">Abrir projeto Vercel <ExternalLink size={13} /></a>
                  </div>
                  {previewTimedOut && (
                    <button className="github-preview-retry" onClick={() => { setError(""); setPreviewTimedOut(false); setPreview(null); setWaitingPreview(true); setPreviewRetryVersion((value) => value + 1); }}>
                      <RefreshCw size={14} /> Verificar novamente
                    </button>
                  )}
                </div>
              )}
              {previewLink && !runtimeReady && (
                <div className="github-preview-overlay-status"><LoaderCircle className="spin" size={14} /> Aguardando o inspetor carregar na página…</div>
              )}
            </>
          ) : (
            <div className="github-project-files">
              <aside className="github-file-sidebar">
                <div className="github-file-sidebar-heading">
                  <div><strong>Arquivos do projeto</strong><span>{projectTree?.totalFiles ?? 0} arquivos · {projectTree?.totalDirectories ?? 0} pastas</span></div>
                  <button title="Atualizar lista" onClick={() => { setProjectTree(null); setProjectScan(null); setFileContent(null); setActiveFile(null); setTreeVersion((value) => value + 1); }}><RefreshCw size={14}/></button>
                </div>
                <label className="github-file-search"><Search size={14}/><input value={fileSearch} onChange={(event) => setFileSearch(event.target.value)} placeholder="Buscar em arquivos e código..."/></label>
                <div className="github-scan-status">
                  {loadingTree ? <><LoaderCircle className="spin" size={12}/> Lendo todos os arquivos e códigos…</> :
                    projectScan ? <><Check size={12}/> {projectScan.scannedTextFiles}/{projectScan.candidateTextFiles} arquivos de texto analisados · {projectTree?.totalFiles ?? 0} arquivos no total</> :
                    <>Aguardando leitura completa do repositório…</>}
                </div>
                {loadingTree ? (
                  <div className="github-file-loading"><LoaderCircle className="spin" size={17}/>Lendo repositório inteiro…</div>
                ) : (
                  <div className="github-file-list">
                    {Object.entries(FILE_KIND_LABELS).map(([kind,label]) => {
                      const files = groupedFiles[kind] || [];
                      if (!files.length) return null;
                      return (
                        <details className="github-file-group" key={kind} open={Boolean(fileSearch) || kind === "route" || kind === "component"}>
                          <summary><Folder size={13}/><span>{label}</span><small>{files.length}</small></summary>
                          {files.map((file) => (
                            <button key={file.path} className={activeFile?.path === file.path ? "active" : ""} onClick={() => void openProjectFile(file)} disabled={file.protected || (!file.readable && file.kind !== "asset")}>
                              {fileIcon(file.kind)}<span title={file.path}>{file.path}</span>{file.protected && <LockKeyhole size={11}/>}
                            </button>
                          ))}
                        </details>
                      );
                    })}
                    {projectTree?.truncated && <div className="github-file-warning">O GitHub indicou que a árvore pode estar incompleta. Confira o repositório diretamente.</div>}
                  </div>
                )}
              </aside>

              <section className="github-file-editor">
                {activeFile ? (
                  <>
                    <header className="github-file-editor-header">
                      <div><FileCode2 size={16}/><span>{activeFile.path}</span><small>{formatFileSize(activeFile.size)}</small></div>
                      {fileContent?.content !== undefined && <button className="github-save-button" onClick={() => void saveOpenFile()} disabled={!fileDirty || savingFile}><Save size={14}/>{savingFile ? "Salvando…" : "Salvar arquivo no GitHub"}</button>}
                    </header>
                    {loadingFile ? (
                      <div className="github-file-empty"><LoaderCircle className="spin" size={22}/>Lendo arquivo no GitHub…</div>
                    ) : fileContent?.dataUrl ? (
                      <div className="github-asset-preview">
                        <img src={fileContent.dataUrl} alt={activeFile.name} />
                        <div><strong>{activeFile.name}</strong><span>{formatFileSize(fileContent.size)} · imagem do repositório</span><a href={fileContent.htmlUrl} target="_blank" rel="noreferrer">Abrir arquivo no GitHub <ExternalLink size={12}/></a></div>
                      </div>
                    ) : fileContent?.content !== undefined ? (
                      <textarea
                        className="github-code-editor"
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        value={fileDraft}
                        onChange={(event) => { setFileDraft(event.target.value); setFileDirty(event.target.value !== (fileContent.content || "")); }}
                        aria-label={"Código de " + activeFile.path}
                      />
                    ) : (
                      <div className="github-file-empty"><FileText size={27}/><strong>Arquivo não editável como texto</strong><p>{fileError || "Este arquivo está listado no inventário do repositório."}</p></div>
                    )}
                    {fileError && <div className="github-file-error"><CircleAlert size={14}/>{fileError}</div>}
                    {fileContent?.content !== undefined && <div className="github-code-status">{fileDirty ? "Alterações não salvas" : "Arquivo sincronizado com a branch " + site.branch} · UTF-8 · {fileContent.size.toLocaleString("pt-BR")} bytes</div>}
                  </>
                ) : (
                  <div className="github-file-empty">
                    <FolderOpen size={34}/>
                    <strong>O projeto inteiro está indexado</strong>
                    <p>Escolha qualquer página, componente, folha de estilo, configuração, arquivo de servidor ou migração SQL na lista ao lado para ler o conteúdo diretamente do GitHub.</p>
                    <div className="github-file-stats">
                      {Object.entries(FILE_KIND_LABELS).map(([kind,label]) => projectTree?.counts[kind] ? <span key={kind}><b>{projectTree.counts[kind]}</b>{label}</span> : null)}
                    </div>
                    <span>{projectTree?.totalFiles ?? 0} arquivos encontrados em {projectTree?.totalDirectories ?? 0} pastas.</span>
                  </div>
                )}
              </section>
            </div>
          )}
        </section>
      </div>

      <footer className="github-editor-footer">
        <span><Github size={13} /> Código versionado na branch <strong>{site.branch}</strong></span>
        <span>Produção protegida: nenhuma alteração é enviada diretamente para {site.defaultBranch}.</span>
      </footer>
    </div>
  );
}

function MousePointerIcon() {
  return <span className="github-inspector-pointer"><Move size={22} /></span>;
}
