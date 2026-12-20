import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  ArrowRight, Check, Clock3, Code2, Copy, Download, FileUp, FolderOpen, Github,
  LayoutTemplate, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2, Upload, X,
} from "lucide-react";
import PuckEditor from "./PuckEditor";
import GitHubWorkspace from "./GitHubWorkspace";
import {
  duplicateProject, exportProjectJSON, loadProjects, makeProject, parseProjectImport,
  persistProjects, updateProject,
} from "./lib/project-store";
import type { StudioProject } from "./lib/project-store";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "agora";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(date);
}

function App() {
  const [projects, setProjects] = useState<StudioProject[]>(() => loadProjects());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [dialog, setDialog] = useState<"create" | "rename" | null>(null);
  const [projectName, setProjectName] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [githubOpen, setGithubOpen] = useState(() => {
    const status = new URLSearchParams(window.location.search).get("github");
    return status === "connected" || status === "error";
  });
  const importInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = persistProjects(projects);
    if (!saved) setToast("O armazenamento do navegador está cheio. Exporte um backup e remova projetos antigos.");
  }, [projects]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null;
  const filteredProjects = useMemo(
    () => projects.filter((project) => project.name.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))),
    [projects, query],
  );

  const showToast = (message: string) => setToast(message);

  const handleSaveProject = (updated: StudioProject) => {
    setProjects((current) => updateProject(current, updated));
  };

  const createNewProject = () => {
    const project = makeProject(projectName || "Meu novo site");
    setProjects((current) => [project, ...current]);
    setActiveProjectId(project.id);
    setDialog(null);
    setProjectName("");
    showToast("Projeto criado. Seu rascunho será salvo neste navegador.");
  };

  const duplicate = (project: StudioProject) => {
    const copy = duplicateProject(project);
    setProjects((current) => [copy, ...current]);
    showToast("Projeto duplicado.");
  };

  const openRename = (project: StudioProject) => {
    setRenameId(project.id);
    setProjectName(project.name);
    setDialog("rename");
  };

  const saveRename = () => {
    if (!renameId || !projectName.trim()) return;
    setProjects((current) => current.map((project) => project.id === renameId
      ? { ...project, name: projectName.trim().slice(0, 100), updatedAt: new Date().toISOString() }
      : project));
    setDialog(null);
    setRenameId(null);
    setProjectName("");
    showToast("Nome do projeto atualizado.");
  };

  const removeProject = (project: StudioProject) => {
    const confirmed = window.confirm(`Excluir "${project.name}"? Essa ação não pode ser desfeita.`);
    if (!confirmed) return;
    setProjects((current) => current.filter((item) => item.id !== project.id));
    showToast("Projeto excluído.");
  };

  const importProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const raw: unknown = JSON.parse(await file.text());
      const imported = parseProjectImport(raw);
      setProjects((current) => [imported, ...current]);
      setActiveProjectId(imported.id);
      showToast("Backup importado com sucesso.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível importar o arquivo.");
    } finally {
      event.target.value = "";
    }
  };

  if (activeProject) {
    return (
      <PuckEditor
        key={activeProject.id}
        project={activeProject}
        onBack={() => setActiveProjectId(null)}
        onSave={handleSaveProject}
      />
    );
  }

  return (
    <main className="app-shell home-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><LayoutTemplate size={20} /></div>
          <span>adailson<span className="brand-light">studio</span></span>
          <span className="version">BETA</span>
        </div>
        <div className="top-actions">
          <span className="github-status"><span className="status-dot" /> Editor visual ativo</span>
          <button className="github-connect-topbar" onClick={() => setGithubOpen(true)}><Github size={15} /> Conectar GitHub</button>
          <button className="avatar" aria-label="Adailson Studio">AS</button>
        </div>
      </header>

      <section className="home-content">
        <div className="welcome-row">
          <div>
            <div className="eyebrow"><Sparkles size={14} /> SEU ESPAÇO CRIATIVO</div>
            <h1>Transforme ideias em<br /><span>sites incríveis.</span></h1>
            <p>Crie páginas visualmente, organize seus projetos e personalize cada detalhe.</p>
            <div className="welcome-actions">
              <button className="primary-button" onClick={() => { setProjectName("Meu novo site"); setDialog("create"); }}>
                <Plus size={17} /> Criar projeto
              </button>
              <button className="secondary-button" onClick={() => setGithubOpen(true)}>
                <Github size={16} /> Conectar site do GitHub
              </button>
              <button className="secondary-button" onClick={() => importInput.current?.click()}>
                <Upload size={16} /> Importar backup
              </button>
              <input ref={importInput} type="file" accept="application/json,.json" onChange={importProject} hidden />
            </div>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="art-window"><div className="art-dots"><i /><i /><i /></div><div className="art-lines"><b /><b /><b /><b /></div><div className="art-shape" /></div>
            <div className="art-float"><LayoutTemplate size={19} /><span>Editor visual com blocos</span></div>
          </div>
        </div>

        <div className="dashboard-stats">
          <div><span className="stat-icon"><FolderOpen size={16} /></span><span><strong>{projects.length}</strong><small>projetos salvos</small></span></div>
          <div><span className="stat-icon"><Sparkles size={16} /></span><span><strong>20+</strong><small>blocos editáveis</small></span></div>
          <div><span className="stat-icon"><Code2 size={16} /></span><span><strong>4</strong><small>tamanhos de tela</small></span></div>
        </div>

        <div className="section-heading">
          <div><h2>Seus projetos</h2><p>Continue de onde você parou.</p></div>
          <div className="home-tools">
            <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar projeto" /></label>
            <button className="primary-button" onClick={() => { setProjectName("Meu novo site"); setDialog("create"); }}><Plus size={17} /> Novo projeto</button>
          </div>
        </div>

        {filteredProjects.length ? (
          <div className="project-grid">
            {filteredProjects.map((project, index) => (
              <article className="project-card" key={project.id}>
                <button className={`project-preview ${index % 2 ? "blue" : "lime"}`} onClick={() => setActiveProjectId(project.id)} aria-label={`Abrir ${project.name}`}>
                  <div className="mini-browser">
                    <div className="mini-browser-bar"><i /><i /><i /></div>
                    <div className="mini-hero"><span /><b /><b /><em /></div>
                  </div>
                  <span className="project-open"><ArrowRight size={16} /></span>
                </button>
                <div className="project-info">
                  <div className="project-title-wrap"><h3>{project.name}</h3><p>{project.description}</p></div>
                  <details className="project-menu">
                    <summary aria-label={`Opções de ${project.name}`}><MoreHorizontal size={18} /></summary>
                    <div className="project-menu-popover">
                      <button onClick={() => openRename(project)}><Pencil size={14} /> Renomear</button>
                      <button onClick={() => duplicate(project)}><Copy size={14} /> Duplicar</button>
                      <button onClick={() => exportProjectJSON(project)}><Download size={14} /> Exportar backup</button>
                      <button className="danger" onClick={() => removeProject(project)}><Trash2 size={14} /> Excluir</button>
                    </div>
                  </details>
                </div>
                <div className="project-meta">
                  <span><Clock3 size={13} /> Editado em {formatDate(project.updatedAt)}</span>
                  <button onClick={() => setActiveProjectId(project.id)}>Abrir editor <ArrowRight size={13} /></button>
                </div>
              </article>
            ))}
            <button className="connect-card create-card" onClick={() => { setProjectName("Meu novo site"); setDialog("create"); }}>
              <div className="connect-icon"><Plus size={22} /></div>
              <h3>Criar outro projeto</h3>
              <p>Comece com uma página editável e personalize com seus próprios elementos.</p>
              <span>Novo projeto <ArrowRight size={15} /></span>
            </button>
          </div>
        ) : (
          <div className="empty-projects">
            <div className="empty-project-icon"><Search size={24} /></div>
            <h3>Nenhum projeto encontrado</h3>
            <p>Tente outro nome ou limpe a busca para ver seus projetos.</p>
            <button className="secondary-button" onClick={() => setQuery("")}>Limpar busca</button>
          </div>
        )}

        <div className="home-note">
          <div className="note-icon"><Sparkles size={18} /></div>
          <div><strong>GitHub para os arquivos. Vercel para visualizar.</strong><p>Esse será o fluxo oficial: conectar o repositório, editar os arquivos e conferir a prévia gerada pela Vercel. A integração autenticada ainda está em desenvolvimento; por enquanto, seus rascunhos ficam neste navegador e podem ser exportados em JSON.</p></div>
        </div>
        <div className="feature-strip">
          <div><LayoutTemplate size={17} /><span><strong>Editor visual</strong><small>Blocos prontos para personalizar</small></span></div>
          <div><Code2 size={17} /><span><strong>Exportação</strong><small>Backup JSON e página HTML</small></span></div>
          <div><FileUp size={17} /><span><strong>Importação</strong><small>Restaure seus projetos</small></span></div>
        </div>
      </section>

      <footer className="footer"><span>ADAILSON STUDIO © 2026</span><span>Feito para dar vida às suas ideias.</span></footer>

      {dialog && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="project-dialog" role="dialog" aria-modal="true" aria-labelledby="project-dialog-title">
            <button className="dialog-close" onClick={() => setDialog(null)} aria-label="Fechar"><X size={18} /></button>
            <div className="dialog-icon"><LayoutTemplate size={22} /></div>
            <h2 id="project-dialog-title">{dialog === "create" ? "Criar novo projeto" : "Renomear projeto"}</h2>
            <p>{dialog === "create" ? "Dê um nome para seu novo site. Você poderá alterar tudo no editor." : "Escolha um nome fácil de identificar."}</p>
            <label htmlFor="project-name">Nome do projeto</label>
            <input id="project-name" value={projectName} maxLength={100} onChange={(event) => setProjectName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") dialog === "create" ? createNewProject() : saveRename(); }} autoFocus />
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setDialog(null)}>Cancelar</button>
              <button className="primary-button" disabled={!projectName.trim()} onClick={dialog === "create" ? createNewProject : saveRename}>
                {dialog === "create" ? "Criar projeto" : "Salvar nome"}
              </button>
            </div>
          </section>
        </div>
      )}

      {toast && <div className="toast"><Check size={16} />{toast}</div>}
      <GitHubWorkspace open={githubOpen} onClose={() => setGithubOpen(false)} />
    </main>
  );
}

export default App;
