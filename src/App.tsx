import { useEffect, useState } from "react";
import {
  ArrowRight, Code2, FolderOpen, LayoutTemplate, Layers, Search, Sparkles, Check, Plus
} from "lucide-react";
import PuckEditor from "./PuckEditor";

const starterProjects = [
  { name: "Meu primeiro projeto", description: "Projeto visual de demonstração", status: "Pronto para editar", updated: "Agora", color: "lime" },
  { name: "Conectar projeto Lovable", description: "Importe um repositório do GitHub", status: "Próxima etapa", updated: "—", color: "blue" }
];

function App() {
  const [screen, setScreen] = useState<"home" | "editor">("home");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (screen === "editor") {
    return <PuckEditor onBack={() => setScreen("home")} />;
  }

  const openEditor = () => setScreen("editor");

  return <main className="app-shell home-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><LayoutTemplate size={20}/></div><span>adailson<span className="brand-light">studio</span></span><span className="version">BETA</span></div>
      <div className="top-actions"><span className="github-status"><span className="status-dot"/> Editor visual ativo</span><button className="avatar" aria-label="Adailson Studio">AS</button></div>
    </header>
    <section className="home-content">
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><Sparkles size={14}/> SEU ESPAÇO CRIATIVO</div>
          <h1>Transforme ideias em<br/><span>sites incríveis.</span></h1>
          <p>Crie páginas visualmente, organize elementos e personalize cada detalhe.</p>
        </div>
        <div className="welcome-art">
          <div className="art-window"><div className="art-dots"><i/><i/><i/></div><div className="art-lines"><b/><b/><b/><b/></div><div className="art-shape"/></div>
          <div className="art-float"><Layers size={19}/><span>Editor visual com camadas</span></div>
        </div>
      </div>
      <div className="section-heading">
        <div><h2>Seus projetos</h2><p>Continue de onde você parou.</p></div>
        <div className="home-tools">
          <label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar projeto"/></label>
          <button className="primary-button" onClick={openEditor}><Plus size={17}/> Novo projeto</button>
        </div>
      </div>
      <div className="project-grid">
        {starterProjects.filter(project => project.name.toLowerCase().includes(query.toLowerCase())).map(project => (
          <article className="project-card" key={project.name} onClick={() => project.name === "Meu primeiro projeto" ? openEditor() : setToast("A importação do GitHub será adicionada em uma próxima etapa.")} onKeyDown={e => { if (e.key === "Enter") project.name === "Meu primeiro projeto" ? openEditor() : setToast("A importação do GitHub será adicionada em uma próxima etapa."); }} role="button" tabIndex={0}>
            <div className={`project-preview ${project.color}`}>
              <div className="mini-browser"><div className="mini-browser-bar"><i/><i/><i/></div><div className="mini-hero"><span/><b/><b/><em/></div></div>
              <span className="project-open"><ArrowRight size={16}/></span>
            </div>
            <div className="project-info"><div><h3>{project.name}</h3><p>{project.description}</p></div><span className={`project-status ${project.color}`}>{project.status}</span></div>
            <div className="project-meta"><span><FolderOpen size={14}/> Projeto</span><span>Atualizado: {project.updated}</span></div>
          </article>
        ))}
        <button className="connect-card" onClick={() => setToast("A conexão GitHub será ativada na próxima etapa.")}>
          <div className="connect-icon"><Code2 size={22}/></div><h3>Conectar pelo GitHub</h3>
          <p>Traga um projeto que você criou no Lovable para preparar a edição visual.</p>
          <span>Configurar conexão <ArrowRight size={15}/></span>
        </button>
      </div>
      <div className="home-note"><div className="note-icon"><Sparkles size={18}/></div><div><strong>Uma nova forma de criar.</strong><p>O motor do editor visual já está integrado. A conexão com sites existentes será desenvolvida separadamente.</p></div></div>
    </section>
    <footer className="footer"><span>ADAILSON STUDIO © 2026</span><span>Feito para dar vida às suas ideias.</span></footer>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </main>;
}

export default App;
