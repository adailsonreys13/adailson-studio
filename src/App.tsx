import { useEffect, useMemo, useState } from "react";
import type { DragEvent } from "react";
import {
  ArrowLeft, ArrowRight, Smartphone, Monitor, Undo2, Redo2, Eye, EyeOff,
  Layers, Type, Image as ImageIcon, SquareMousePointer, Link2, Palette,
  Settings2, Plus, Search, FolderOpen, Globe, Code2, Save, ExternalLink,
  Trash2, ChevronDown, AlignLeft, AlignCenter, AlignRight, LayoutTemplate,
  Sparkles, Check, Menu, X
} from "lucide-react";

type ElementKind = "heading" | "paragraph" | "button" | "image" | "section";
type DesignElement = {
  id: string; kind: ElementKind; name: string; text: string; color: string;
  background: string; fontSize: number; visible: boolean; href?: string;
  imageUrl?: string; radius: number; align: "left" | "center" | "right";
};
type DesignDoc = { name: string; background: string; elements: DesignElement[] };

const initialDoc: DesignDoc = {
  name: "Página inicial",
  background: "#f4f6fb",
  elements: [
    { id: "hero", kind: "section", name: "Seção principal", text: "", color: "#ffffff", background: "linear-gradient(135deg,#101827,#263c65)", fontSize: 16, visible: true, radius: 24, align: "center" },
    { id: "title", kind: "heading", name: "Título principal", text: "Seu próximo site começa aqui.", color: "#ffffff", background: "transparent", fontSize: 38, visible: true, radius: 0, align: "center" },
    { id: "description", kind: "paragraph", name: "Texto de apresentação", text: "Crie experiências digitais incríveis com liberdade para personalizar cada detalhe.", color: "#d5deee", background: "transparent", fontSize: 16, visible: true, radius: 0, align: "center" },
    { id: "cta", kind: "button", name: "Botão de ação", text: "Começar agora", color: "#101827", background: "#b9f36b", fontSize: 15, visible: true, href: "https://example.com", radius: 12, align: "center" }
  ]
};

const starterProjects = [
  { name: "Meu primeiro projeto", description: "Documento de demonstração", status: "Pronto para editar", updated: "Agora", color: "lime" },
  { name: "Conectar projeto Lovable", description: "Importe um repositório do GitHub", status: "Próxima etapa", updated: "—", color: "blue" }
];

function App() {
  const [screen, setScreen] = useState<"home" | "editor">("home");
  const [doc, setDoc] = useState<DesignDoc>(() => {
    try { const stored = localStorage.getItem("adailson-studio-doc"); return stored ? JSON.parse(stored) as DesignDoc : initialDoc; }
    catch { return initialDoc; }
  });
  const [selected, setSelected] = useState("title");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"design" | "layers">("design");
  const [history, setHistory] = useState<DesignDoc[]>([]);
  const [future, setFuture] = useState<DesignDoc[]>([]);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const current = doc.elements.find(e => e.id === selected) ?? doc.elements[0];
  const visibleElements = useMemo(() => doc.elements.filter(e => e.visible), [doc.elements]);

  useEffect(() => { localStorage.setItem("adailson-studio-doc", JSON.stringify(doc)); }, [doc]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(""), 2400); return () => window.clearTimeout(t); }, [toast]);

  const change = (patch: Partial<DesignElement>) => {
    setHistory(h => [...h.slice(-39), doc]); setFuture([]);
    setDoc(d => ({ ...d, elements: d.elements.map(e => e.id === selected ? { ...e, ...patch } : e) }));
  };
  const updateDoc = (patch: Partial<DesignDoc>) => { setHistory(h => [...h.slice(-39), doc]); setFuture([]); setDoc(d => ({ ...d, ...patch })); };
  const undo = () => { const prev = history.at(-1); if (!prev) return; setFuture(f => [doc, ...f]); setDoc(prev); setHistory(h => h.slice(0, -1)); };
  const redo = () => { const next = future[0]; if (!next) return; setHistory(h => [...h, doc]); setDoc(next); setFuture(f => f.slice(1)); };
  const addElement = (kind: ElementKind) => {
    const id = `${kind}-${Date.now()}`;
    const element: DesignElement = {
      id, kind, name: kind === "heading" ? "Novo título" : kind === "paragraph" ? "Novo texto" : kind === "button" ? "Novo botão" : kind === "image" ? "Nova imagem" : "Nova seção",
      text: kind === "heading" ? "Novo título" : kind === "paragraph" ? "Escreva seu texto aqui." : kind === "button" ? "Clique aqui" : "",
      color: kind === "button" ? "#101827" : "#ffffff", background: kind === "button" ? "#b9f36b" : kind === "section" ? "#24324a" : "transparent",
      fontSize: kind === "heading" ? 30 : 16, visible: true, href: kind === "button" ? "https://example.com" : undefined,
      imageUrl: kind === "image" ? "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1000" : undefined, radius: 12, align: "center"
    };
    setHistory(h => [...h.slice(-39), doc]); setFuture([]); setDoc(d => ({ ...d, elements: [...d.elements, element] })); setSelected(id); setTab("design");
  };
  const removeElement = () => { if (!current) return; setHistory(h => [...h.slice(-39), doc]); setDoc(d => ({ ...d, elements: d.elements.filter(e => e.id !== selected) })); const next = doc.elements.find(e => e.id !== selected); if (next) setSelected(next.id); };
  const moveLayer = (direction: -1 | 1) => {
    const index = doc.elements.findIndex(e => e.id === selected); const target = index + direction;
    if (index < 0 || target < 0 || target >= doc.elements.length) return;
    const items = [...doc.elements]; [items[index], items[target]] = [items[target], items[index]];
    setHistory(h => [...h.slice(-39), doc]); setDoc(d => ({ ...d, elements: items }));
  };
  const notify = (message: string) => setToast(message);
  const reorderElement = (sourceId: string, targetId: string) => {
    if (!sourceId || sourceId === targetId) return;
    const from = doc.elements.findIndex(e => e.id === sourceId);
    const to = doc.elements.findIndex(e => e.id === targetId);
    if (from < 0 || to < 0) return;
    const items = [...doc.elements];
    const [moving] = items.splice(from, 1);
    items.splice(to, 0, moving);
    setHistory(h => [...h.slice(-39), doc]);
    setFuture([]);
    setDoc(d => ({ ...d, elements: items }));
    setSelected(sourceId);
    setDraggingId(null);
  };

  if (screen === "home") return <main className="app-shell home-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><LayoutTemplate size={20}/></div><span>adailson<span className="brand-light">studio</span></span><span className="version">BETA</span></div>
      <div className="top-actions"><span className="github-status"><span className="status-dot"/> GitHub conectado</span><button className="avatar">AR</button></div>
    </header>
    <section className="home-content">
      <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> SEU ESPAÇO CRIATIVO</div><h1>Transforme ideias em<br/><span>sites incríveis.</span></h1><p>Seus projetos em um só lugar. Edite visualmente, sem ficar preso ao código.</p></div><div className="welcome-art"><div className="art-window"><div className="art-dots"><i/><i/><i/></div><div className="art-lines"><b/><b/><b/><b/></div><div className="art-shape"/></div><div className="art-float"><Layers size={19}/><span>Camadas organizadas</span></div></div></div>
      <div className="section-heading"><div><h2>Seus projetos</h2><p>Continue de onde você parou.</p></div><div className="home-tools"><label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar projeto"/></label><button className="primary-button" onClick={() => { setScreen("editor"); notify("Editor de demonstração aberto"); }}><Plus size={17}/> Novo projeto</button></div></div>
      <div className="project-grid">
        {starterProjects.filter(p => p.name.toLowerCase().includes(query.toLowerCase())).map((p, i) => <article className="project-card" key={p.name} onClick={() => { setScreen("editor"); notify(i === 0 ? "Projeto de demonstração aberto" : "Conexão GitHub será adicionada na próxima etapa"); }}>
          <div className={`project-preview ${p.color}`}><div className="mini-browser"><div className="mini-browser-bar"><i/><i/><i/></div><div className="mini-hero"><span/><b/><b/><em/></div></div><span className="project-open"><ArrowRight size={16}/></span></div>
          <div className="project-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><span className={`project-status ${p.color}`}>{p.status}</span></div><div className="project-meta"><span><FolderOpen size={14}/> Projeto</span><span>Atualizado: {p.updated}</span></div>
        </article>)}
        <button className="connect-card" onClick={() => notify("Na próxima etapa vamos conectar seus repositórios GitHub.")}><div className="connect-icon"><Code2 size={22}/></div><h3>Conectar pelo GitHub</h3><p>Importe qualquer site que você criou no Lovable e abra no editor.</p><span>Configurar conexão <ArrowRight size={15}/></span></button>
      </div>
      <div className="home-note"><div className="note-icon"><Sparkles size={18}/></div><div><strong>Uma nova forma de criar.</strong><p>Comece com o editor visual. A integração segura com GitHub será ativada em uma próxima etapa.</p></div></div>
    </section>
    <footer className="footer"><span>ADAILSON STUDIO © 2026</span><span>Feito para dar vida às suas ideias.</span></footer>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </main>;

  return <main className="editor-shell">
    <header className="editor-topbar">
      <button className="icon-button back-button" onClick={() => setScreen("home")} title="Voltar"><ArrowLeft size={19}/></button>
      <div className="editor-brand"><div className="brand-mark small"><LayoutTemplate size={17}/></div><strong>adailson<span>studio</span></strong><ChevronDown size={14}/><span className="doc-name">{doc.name}</span></div>
      <div className="history-actions"><button className="icon-button" disabled={!history.length} onClick={undo} title="Desfazer"><Undo2 size={18}/></button><button className="icon-button" disabled={!future.length} onClick={redo} title="Refazer"><Redo2 size={18}/></button><span className="save-state"><span/> Salvo no navegador</span></div>
      <div className="editor-right"><div className="device-switch"><button className={device === "desktop" ? "active" : ""} onClick={() => setDevice("desktop")} title="Desktop"><Monitor size={16}/></button><button className={device === "mobile" ? "active" : ""} onClick={() => setDevice("mobile")} title="Celular"><Smartphone size={16}/></button></div><button className="preview-button" onClick={() => notify("Pré-visualização pronta.")}><Eye size={16}/> Visualizar</button><button className="publish-button" onClick={() => notify("Esta demonstração ainda não publica em sites reais.")}><Save size={16}/> Salvar</button><button className="icon-button mobile-menu" onClick={() => setSidebarOpen(v => !v)}><Menu size={19}/></button></div>
    </header>
    <div className="editor-body">
      <aside className={`left-panel ${sidebarOpen ? "open" : ""}`}>
        <div className="panel-tabs"><button className={tab === "design" ? "selected" : ""} onClick={() => setTab("design")}><Settings2 size={16}/> Design</button><button className={tab === "layers" ? "selected" : ""} onClick={() => setTab("layers")}><Layers size={16}/> Camadas</button></div>
        {tab === "layers" ? <div className="layers-panel"><div className="panel-title-row"><span>ESTRUTURA DA PÁGINA</span><button className="tiny-icon" onClick={() => addElement("section")}><Plus size={15}/></button></div>{[...doc.elements].reverse().map(e => <div className={`layer-row ${selected === e.id ? "active" : ""}`} key={e.id}><button className="layer-select" onClick={() => setSelected(e.id)}><span className="layer-type">{e.kind === "heading" ? <Type size={15}/> : e.kind === "image" ? <ImageIcon size={15}/> : e.kind === "button" ? <SquareMousePointer size={15}/> : <Layers size={15}/>}</span><span>{e.name}</span></button><button className="tiny-icon" onClick={() => change({ visible: !e.visible })}>{e.visible ? <Eye size={14}/> : <EyeOff size={14}/>}</button></div>)}</div> : current ? <div className="properties-panel">
          <div className="property-heading"><span>EDITANDO ELEMENTO</span><strong>{current.name}</strong></div>
          <div className="property-group"><label>Nome da camada</label><input value={current.name} onChange={e => change({ name: e.target.value })}/></div>
          {(["heading","paragraph","button"].includes(current.kind)) && <div className="property-group"><label>Texto</label><textarea value={current.text} rows={3} onChange={e => change({ text: e.target.value })}/></div>}
          {current.kind === "image" && <div className="property-group"><label>URL da imagem</label><input value={current.imageUrl ?? ""} onChange={e => change({ imageUrl: e.target.value })} placeholder="https://..."/></div>}
          {current.kind === "button" && <div className="property-group"><label>Link do botão</label><div className="input-icon"><Link2 size={15}/><input value={current.href ?? ""} onChange={e => change({ href: e.target.value })} placeholder="https://..."/></div></div>}
          <div className="property-group"><label>Cor do texto</label><div className="color-control"><input type="color" value={toHex(current.color)} onChange={e => change({ color: e.target.value })}/><input value={current.color} onChange={e => change({ color: e.target.value })}/></div></div>
          <div className="property-group"><label>Fundo</label><div className="color-control"><input type="color" value={toHex(current.background)} onChange={e => change({ background: e.target.value })}/><input value={current.background} onChange={e => change({ background: e.target.value })} placeholder="#hex ou linear-gradient(...)"/></div><p className="hint">Aceita cores, transparência e CSS gradient.</p></div>
          {current.kind !== "image" && <div className="property-group"><div className="label-between"><label>Tamanho da fonte</label><b>{current.fontSize}px</b></div><input className="range" type="range" min="10" max="72" value={current.fontSize} onChange={e => change({ fontSize: Number(e.target.value) })}/></div>}
          <div className="property-group"><label>Alinhamento</label><div className="align-control"><button className={current.align === "left" ? "active" : ""} onClick={() => change({ align: "left" })}><AlignLeft size={16}/></button><button className={current.align === "center" ? "active" : ""} onClick={() => change({ align: "center" })}><AlignCenter size={16}/></button><button className={current.align === "right" ? "active" : ""} onClick={() => change({ align: "right" })}><AlignRight size={16}/></button></div></div>
          <div className="property-group"><div className="label-between"><label>Arredondamento</label><b>{current.radius}px</b></div><input className="range" type="range" min="0" max="40" value={current.radius} onChange={e => change({ radius: Number(e.target.value) })}/></div>
          <div className="property-group layer-actions"><label>Organizar camada</label><div><button onClick={() => moveLayer(-1)}>Enviar para trás</button><button onClick={() => moveLayer(1)}>Trazer para frente</button></div></div>
          <button className="delete-button" onClick={removeElement}><Trash2 size={15}/> Excluir elemento</button>
        </div> : <p className="empty-state">Selecione uma camada para editar.</p>}
        <div className="add-panel"><div className="panel-title-row"><span>ADICIONAR ELEMENTO</span></div><div className="add-grid"><button onClick={() => addElement("heading")}><Type size={18}/><span>Título</span></button><button onClick={() => addElement("paragraph")}><AlignLeft size={18}/><span>Texto</span></button><button onClick={() => addElement("image")}><ImageIcon size={18}/><span>Imagem</span></button><button onClick={() => addElement("button")}><SquareMousePointer size={18}/><span>Botão</span></button><button onClick={() => addElement("section")}><Layers size={18}/><span>Seção</span></button></div></div>
      </aside>
      <section className="canvas-area"><div className="canvas-toolbar"><div><span className="canvas-dot"/><span>PRÉ-VISUALIZAÇÃO</span></div><span>{device === "desktop" ? "1440 px · Desktop" : "390 px · Mobile"}</span></div><div className="canvas-viewport"><div className={`site-canvas ${device}`} style={{ background: doc.background }}><div className="canvas-nav"><strong>MINHA MARCA<span>.</span></strong><div><i/><i/><i/></div></div><div className="canvas-content">
          {visibleElements.filter(e => e.kind === "section").map(e => <div key={e.id} className={`design-section ${selected === e.id ? "is-selected" : ""}`} style={{ background: e.background, borderRadius: e.radius, color: e.color, textAlign: e.align }} onClick={() => setSelected(e.id)}>{visibleElements.filter(c => c.kind !== "section").map(child => <CanvasElement key={child.id} element={child} selected={selected === child.id} dragging={draggingId === child.id} onSelect={() => setSelected(child.id)} onDragStart={() => setDraggingId(child.id)} onDrop={() => draggingId && reorderElement(draggingId, child.id)}/>)}</div>)}
          {visibleElements.filter(e => e.kind !== "section" && !visibleElements.some(s => s.kind === "section")).map(e => <CanvasElement key={e.id} element={e} selected={selected === e.id} dragging={draggingId === e.id} onSelect={() => setSelected(e.id)} onDragStart={() => setDraggingId(e.id)} onDrop={() => draggingId && reorderElement(draggingId, e.id)}/>)}
        </div><div className="canvas-footer">Feito com liberdade criativa · Adailson Studio</div></div></div><div className="canvas-hint"><span><i/> Clique para selecionar · Arraste para reorganizar</span><span>As alterações são salvas neste navegador</span></div></section>
    </div>
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </main>;
}

function CanvasElement({ element, selected, dragging, onSelect, onDragStart, onDrop }: { element: DesignElement; selected: boolean; dragging: boolean; onSelect: () => void; onDragStart: () => void; onDrop: () => void }) {
  const style = { color: element.color, background: element.background, fontSize: element.fontSize, textAlign: element.align as "left" | "center" | "right", borderRadius: element.radius };
  const dragProps = {
    draggable: true,
    onDragStart: (e: DragEvent<HTMLElement>) => { e.dataTransfer.effectAllowed = "move"; onDragStart(); },
    onDragOver: (e: React.DragEvent<HTMLElement>) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; },
    onDrop: (e: React.DragEvent<HTMLElement>) => { e.preventDefault(); e.stopPropagation(); onDrop(); },
    onDragEnd: () => undefined
  };
  const dragClass = dragging ? " is-dragging" : "";
  if (element.kind === "image") return <div className={`canvas-element image-element${dragClass} ${selected ? "selected" : ""}`} {...dragProps} onClick={e => { e.stopPropagation(); onSelect(); }}><img src={element.imageUrl} alt={element.name}/>{selected && <span className="selection-tag">IMAGEM</span>}</div>;
  if (element.kind === "heading") return <h1 className={`canvas-element heading-element${dragClass} ${selected ? "selected" : ""}`} {...dragProps} style={style} onClick={e => { e.stopPropagation(); onSelect(); }}>{element.text}{selected && <span className="selection-tag">TÍTULO</span>}</h1>;
  if (element.kind === "paragraph") return <p className={`canvas-element paragraph-element${dragClass} ${selected ? "selected" : ""}`} {...dragProps} style={style} onClick={e => { e.stopPropagation(); onSelect(); }}>{element.text}{selected && <span className="selection-tag">TEXTO</span>}</p>;
  if (element.kind === "button") return <div className={`canvas-element button-wrap${dragClass} ${selected ? "selected" : ""}`} {...dragProps} onClick={e => { e.stopPropagation(); onSelect(); }}><a href={element.href || "#"} onClick={e => e.preventDefault()} style={style}>{element.text}</a>{selected && <span className="selection-tag">BOTÃO</span>}</div>;
  return null;
}
function toHex(color: string) { return /^#[0-9a-f]{6}$/i.test(color) ? color : "#ffffff"; }

export default App;