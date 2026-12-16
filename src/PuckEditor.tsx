import { useState } from "react";
import { Puck } from "@puckeditor/core";
import { ArrowLeft, LayoutTemplate, Monitor, Smartphone, Tablet } from "lucide-react";

const STORAGE_KEY = "adailson-studio-puck-page";

const config: any = {
  categories: {
    structure: { title: "Estrutura", components: ["Section", "Columns", "Spacer"] },
    typography: { title: "Textos", components: ["Heading", "Paragraph", "Eyebrow"] },
    media: { title: "Mídia", components: ["ImageBlock"] },
    actions: { title: "Ações", components: ["ButtonBlock"] }
  },
  root: {
    fields: {
      pageBackground: { type: "text", label: "Fundo da página" },
      contentWidth: {
        type: "select",
        label: "Largura do conteúdo",
        options: [
          { label: "Compacta · 960 px", value: "960px" },
          { label: "Padrão · 1180 px", value: "1180px" },
          { label: "Ampla · 1380 px", value: "1380px" },
          { label: "Tela inteira", value: "100%" }
        ]
      }
    },
    defaultProps: { pageBackground: "#eef1f6", contentWidth: "1180px" },
    render: ({ children, pageBackground, contentWidth }: any) => (
      <main style={{ minHeight: "100vh", background: pageBackground, padding: "36px 22px 72px" }}>
        <div style={{ width: "100%", maxWidth: contentWidth, margin: "0 auto" }}>{children}</div>
      </main>
    )
  },
  components: {
    Section: {
      label: "Seção",
      fields: {
        content: { type: "slot" },
        background: { type: "text", label: "Cor ou gradiente do fundo" },
        padding: { type: "number", label: "Espaçamento interno" },
        radius: { type: "number", label: "Arredondamento" },
        minHeight: { type: "number", label: "Altura mínima" }
      },
      defaultProps: {
        background: "linear-gradient(135deg, #14233b, #314b70)",
        padding: 64,
        radius: 24,
        minHeight: 300,
        content: [
          { type: "Eyebrow", props: { text: "SEU PRÓXIMO PROJETO" } },
          { type: "Heading", props: { text: "Seu site começa com uma boa ideia.", size: 42, color: "#ffffff", alignment: "center" } },
          { type: "Paragraph", props: { text: "Monte páginas modernas com liberdade para personalizar cada detalhe.", size: 17, color: "#d9e3f2", alignment: "center" } },
          { type: "ButtonBlock", props: { label: "Começar agora", url: "https://example.com", background: "#b9f36b", color: "#17220b", radius: 12, alignment: "center" } }
        ]
      },
      render: ({ content: Content, background, padding, radius, minHeight }: any) => (
        <section style={{ background, padding, borderRadius: radius, minHeight, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, boxSizing: "border-box" }}>
          <Content />
        </section>
      )
    },
    Columns: {
      label: "Duas colunas",
      fields: {
        left: { type: "slot" },
        right: { type: "slot" },
        gap: { type: "number", label: "Espaço entre colunas" },
        background: { type: "text", label: "Fundo" },
        padding: { type: "number", label: "Espaçamento interno" }
      },
      defaultProps: { gap: 28, background: "#ffffff", padding: 28 },
      render: ({ left: Left, right: Right, gap, background, padding }: any) => (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap, background, padding, borderRadius: 16, alignItems: "center" }}>
          <Left /><Right />
        </div>
      )
    },
    Heading: {
      label: "Título",
      fields: {
        text: { type: "textarea", label: "Texto do título", contentEditable: true },
        size: { type: "number", label: "Tamanho da fonte" },
        color: { type: "text", label: "Cor do texto" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "left" }, { label: "Centro", value: "center" }, { label: "Direita", value: "right" }] }
      },
      defaultProps: { text: "Novo título", size: 36, color: "#182235", alignment: "left" },
      render: ({ text, size, color, alignment }: any) => (
        <h1 style={{ fontFamily: "Manrope, Arial, sans-serif", fontSize: size, lineHeight: 1.12, color, textAlign: alignment, margin: 0, letterSpacing: "-0.04em" }}>{text}</h1>
      )
    },
    Paragraph: {
      label: "Texto",
      fields: {
        text: { type: "textarea", label: "Conteúdo", contentEditable: true },
        size: { type: "number", label: "Tamanho da fonte" },
        color: { type: "text", label: "Cor do texto" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "left" }, { label: "Centro", value: "center" }, { label: "Direita", value: "right" }] }
      },
      defaultProps: { text: "Escreva seu texto aqui. Você pode personalizar tamanho, cor e alinhamento.", size: 16, color: "#5c6678", alignment: "left" },
      render: ({ text, size, color, alignment }: any) => (
        <p style={{ fontFamily: "DM Sans, Arial, sans-serif", fontSize: size, lineHeight: 1.75, color, textAlign: alignment, margin: 0 }}>{text}</p>
      )
    },
    Eyebrow: {
      label: "Texto pequeno",
      fields: {
        text: { type: "text", label: "Texto" },
        color: { type: "text", label: "Cor" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "left" }, { label: "Centro", value: "center" }, { label: "Direita", value: "right" }] }
      },
      defaultProps: { text: "DESTAQUE", color: "#b9f36b", alignment: "center" },
      render: ({ text, color, alignment }: any) => (
        <p style={{ fontFamily: "DM Sans, Arial, sans-serif", fontSize: 11, fontWeight: 800, letterSpacing: "0.16em", color, textAlign: alignment, margin: 0 }}>{text}</p>
      )
    },
    ButtonBlock: {
      label: "Botão",
      fields: {
        label: { type: "text", label: "Texto do botão" },
        url: { type: "text", label: "Link de destino" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" },
        radius: { type: "number", label: "Arredondamento" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "flex-start" }, { label: "Centro", value: "center" }, { label: "Direita", value: "flex-end" }] }
      },
      defaultProps: { label: "Saiba mais", url: "https://example.com", background: "#b9f36b", color: "#17220b", radius: 10, alignment: "center" },
      render: ({ label, url, background, color, radius, alignment }: any) => (
        <div style={{ display: "flex", justifyContent: alignment }}>
          <a href={url || "#"} onClick={(event) => event.preventDefault()} style={{ display: "inline-block", background, color, borderRadius: radius, padding: "13px 24px", textDecoration: "none", fontSize: 14, fontWeight: 800 }}>{label}</a>
        </div>
      )
    },
    ImageBlock: {
      label: "Imagem",
      fields: {
        src: { type: "text", label: "URL da imagem" },
        alt: { type: "text", label: "Texto alternativo" },
        width: { type: "select", label: "Largura", options: [{ label: "Pequena · 40%", value: "40%" }, { label: "Média · 70%", value: "70%" }, { label: "Completa", value: "100%" }] },
        radius: { type: "number", label: "Arredondamento" }
      },
      defaultProps: { src: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200", alt: "Mesa de trabalho com computador", width: "100%", radius: 14 },
      render: ({ src, alt, width, radius }: any) => (
        <img src={src} alt={alt} style={{ display: "block", width, maxWidth: "100%", height: "auto", borderRadius: radius, margin: "0 auto" }} />
      )
    },
    Spacer: {
      label: "Espaçamento",
      fields: { height: { type: "number", label: "Altura em pixels" } },
      defaultProps: { height: 48 },
      render: ({ height }: any) => <div aria-hidden="true" style={{ height }} />
    }
  }
};

const starterData = {
  content: [
    {
      type: "Section",
      props: {
        id: "main-hero",
        background: "linear-gradient(135deg, #14233b, #314b70)",
        padding: 64,
        radius: 24,
        minHeight: 360,
        content: [
          { type: "Eyebrow", props: { text: "SEU PRÓXIMO PROJETO", color: "#b9f36b", alignment: "center" } },
          { type: "Heading", props: { text: "Seu site começa com uma boa ideia.", size: 42, color: "#ffffff", alignment: "center" } },
          { type: "Paragraph", props: { text: "Monte páginas modernas com liberdade para personalizar cada detalhe.", size: 17, color: "#d9e3f2", alignment: "center" } },
          { type: "ButtonBlock", props: { label: "Começar agora", url: "https://example.com", background: "#b9f36b", color: "#17220b", radius: 12, alignment: "center" } }
        ]
      }
    },
    {
      type: "Section",
      props: {
        id: "content-section",
        background: "#ffffff",
        padding: 42,
        radius: 18,
        minHeight: 180,
        content: [
          { type: "Heading", props: { text: "Edite cada detalhe", size: 30, color: "#172235", alignment: "left" } },
          { type: "Paragraph", props: { text: "Selecione os blocos no canvas, arraste para reorganizar e use o painel de propriedades para personalizar sua página.", size: 16, color: "#5c6678", alignment: "left" } }
        ]
      }
    }
  ],
  root: { props: { pageBackground: "#eef1f6", contentWidth: "1180px" } }
};

function readInitialData() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : starterData;
  } catch {
    return starterData;
  }
}

export default function PuckEditor({ onBack }: { onBack: () => void }) {
  const [data] = useState(readInitialData);
  const [saveLabel, setSaveLabel] = useState("Alterações salvas neste navegador");

  const saveDraft = (nextData: unknown) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    setSaveLabel("Rascunho atualizado");
  };

  const publishLocally = (nextData: unknown) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    setSaveLabel("Página salva localmente");
  };

  return (
    <main className="puck-app">
      <header className="puck-app-bar">
        <button className="puck-back-button" onClick={onBack}><ArrowLeft size={18}/> Projetos</button>
        <div className="puck-app-brand"><span className="puck-brand-icon"><LayoutTemplate size={17}/></span><strong>adailson<span>studio</span></strong><small>EDITOR VISUAL</small></div>
        <div className="puck-save-status"><span/> {saveLabel}</div>
      </header>
      <section className="puck-editor-stage">
        <Puck
          config={config}
          dictionary={{
            "header-publish": "Salvar",
            "header-undo": "Desfazer",
            "header-redo": "Refazer",
            "header-toggle-leftsidebar": "Mostrar ou ocultar painel esquerdo",
            "header-toggle-rightsidebar": "Mostrar ou ocultar painel direito",
            "header-toggle-menubar": "Abrir menu",
            "action-selectparent": "Selecionar elemento pai",
            "action-drag": "Arrastar para reorganizar",
            "action-duplicate": "Duplicar",
            "action-delete": "Excluir",
            "label-page": "Página",
            "label-component": "Elemento",
            "outline-empty": "Nenhum item",
            "outline-header-title": "Camadas",
            "outline-header-collapseall": "Recolher todas as camadas",
            "outline-item-collapse": "Recolher",
            "outline-item-expand": "Expandir",
            "outline-item-duplicate": "Duplicar",
            "outline-item-delete": "Excluir",
            "drawer-category-collapse": "Recolher {title}",
            "drawer-category-expand": "Expandir {title}",
            "drawer-category-other": "Outros elementos",
            "field-readonly": "Somente leitura",
            "field-arrayitem-summary": "Item #{index}",
            "field-arrayitem-duplicate": "Duplicar",
            "field-arrayitem-delete": "Excluir",
            "viewport-zoom-in": "Aumentar zoom",
            "viewport-zoom-out": "Diminuir zoom",
            "viewport-zoom-auto": "{zoom}% (automático)",
            "viewport-toggle-menu": "Alternar menu de visualização",
            "viewport-switch": "Mudar para visualização {label}",
            "viewport-switch-default": "Mudar visualização",
            "plugin-blocks": "Elementos",
            "plugin-outline": "Camadas",
            "plugin-fields": "Propriedades",
            "plugin-components": "Componentes",
            "loader-loading": "Carregando"
          }}
          data={data}
          onChange={saveDraft}
          onPublish={publishLocally}
          headerTitle="Página inicial"
          headerPath="Meu primeiro projeto"
          height="100%"
          viewports={[
            { width: 1440, height: "auto", label: "Desktop", icon: <Monitor size={16}/> },
            { width: 1024, height: "auto", label: "Notebook", icon: <Monitor size={16}/> },
            { width: 768, height: "auto", label: "Tablet", icon: <Tablet size={16}/> },
            { width: 390, height: "auto", label: "Celular", icon: <Smartphone size={16}/> }
          ]}
        />
      </section>
      <div className="puck-footnote">Este editor salva o documento neste navegador. A publicação e a sincronização com projetos GitHub serão conectadas em etapas futuras.</div>
    </main>
  );
}
