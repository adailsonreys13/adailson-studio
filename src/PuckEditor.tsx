import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Puck, Render } from "@puckeditor/core";
import { renderToStaticMarkup } from "react-dom/server";
import { exportProjectJSON, parseProjectImport } from "./lib/project-store";
import type { StudioProject } from "./lib/project-store";
import {
  ArrowLeft, LayoutTemplate, Monitor, Smartphone, Tablet, Download, Upload, Eye, FileCode2, X,
} from "lucide-react";

const config: any = {
  categories: {
    structure: { title: "Estrutura", components: ["Section", "Columns", "Spacer", "Divider"] },
    navigation: { title: "Navegação", components: ["SiteHeader", "SiteFooter", "SocialLinks"] },
    typography: { title: "Textos", components: ["Heading", "Paragraph", "Eyebrow", "BulletList", "QuoteBlock", "FaqItem"] },
    media: { title: "Mídia", components: ["ImageBlock", "ImageGallery", "VideoEmbed"] },
    cards: { title: "Cards e destaques", components: ["InfoCard", "CalloutBanner"] },
    actions: { title: "Ações", components: ["ButtonBlock", "WhatsAppButton"] }
  },
  root: {
    fields: {
      seoTitle: { type: "text", label: "SEO · Título da página" },
      seoDescription: { type: "textarea", label: "SEO · Descrição para buscadores" },
      pageSlug: { type: "text", label: "SEO · Endereço amigável (slug)" },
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
    defaultProps: {
      seoTitle: "Minha página | Adailson Studio",
      seoDescription: "Conheça nossos serviços e entre em contato.",
      pageSlug: "pagina-inicial",
      pageBackground: "#eef1f6",
      contentWidth: "1180px"
    },
    render: ({ children, pageBackground, contentWidth }: any) => (
      <main style={{ minHeight: "100vh", background: pageBackground, padding: "28px 22px 72px" }}>
        <div style={{ width: "100%", maxWidth: contentWidth, margin: "0 auto" }}>{children}</div>
      </main>
    )
  },
  components: {
    SiteHeader: {
      label: "Cabeçalho do site",
      fields: {
        brand: { type: "text", label: "Nome da marca" },
        links: { type: "textarea", label: "Links · um por linha: Nome|#destino" },
        ctaText: { type: "text", label: "Texto do botão" },
        ctaUrl: { type: "text", label: "Link do botão" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor dos textos" }
      },
      defaultProps: {
        brand: "MINHA MARCA",
        links: "Início|#inicio\nServiços|#servicos\nSobre|#sobre\nContato|#contato",
        ctaText: "Fale conosco",
        ctaUrl: "#contato",
        background: "#111827",
        color: "#ffffff"
      },
      render: ({ brand, links, ctaText, ctaUrl, background, color }: any) => (
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 18, padding: "18px 24px", background, color, borderRadius: 12 }}>
          <strong style={{ fontFamily: "Manrope, Arial, sans-serif", fontSize: 18, letterSpacing: "-.03em" }}>{brand}</strong>
          <nav style={{ display: "flex", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 18 }}>
            {String(links || "").split("\n").filter(Boolean).map((line: string, index: number) => {
              const parts = line.split("|");
              return <a key={index} href={parts[1] || "#"} onClick={(event) => event.preventDefault()} style={{ color, textDecoration: "none", fontSize: 13, opacity: .9 }}>{parts[0]}</a>;
            })}
          </nav>
          {ctaText ? <a href={ctaUrl || "#"} onClick={(event) => event.preventDefault()} style={{ background: "#b9f36b", color: "#17220b", padding: "10px 15px", borderRadius: 9, textDecoration: "none", fontSize: 12, fontWeight: 800 }}>{ctaText}</a> : null}
        </header>
      )
    },
    Section: {
      label: "Seção",
      fields: {
        content: { type: "slot" },
        background: { type: "text", label: "Cor ou gradiente do fundo" },
        padding: { type: "number", label: "Espaçamento interno" },
        radius: { type: "number", label: "Arredondamento" },
        minHeight: { type: "number", label: "Altura mínima" },
        anchorId: { type: "text", label: "Âncora da seção (para links do menu)" }
      },
      defaultProps: {
        background: "linear-gradient(135deg, #14233b, #314b70)",
        padding: 64,
        radius: 24,
        minHeight: 300,
        anchorId: "inicio",
        content: [
          { type: "Eyebrow", props: { text: "SEU PRÓXIMO PROJETO" } },
          { type: "Heading", props: { text: "Seu site começa com uma boa ideia.", size: 42, color: "#ffffff", alignment: "center" } },
          { type: "Paragraph", props: { text: "Monte páginas modernas com liberdade para personalizar cada detalhe.", size: 17, color: "#d9e3f2", alignment: "center" } },
          { type: "ButtonBlock", props: { label: "Começar agora", url: "#contato", background: "#b9f36b", color: "#17220b", radius: 12, alignment: "center" } }
        ]
      },
      render: ({ content: Content, background, padding, radius, minHeight, anchorId }: any) => (
        <section id={anchorId || undefined} style={{ background, padding, borderRadius: radius, minHeight, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, boxSizing: "border-box" }}>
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
        padding: { type: "number", label: "Espaçamento interno" },
        radius: { type: "number", label: "Arredondamento" },
        anchorId: { type: "text", label: "Âncora da seção" }
      },
      defaultProps: { gap: 28, background: "#ffffff", padding: 28, radius: 16, anchorId: "" },
      render: ({ left: Left, right: Right, gap, background, padding, radius, anchorId }: any) => (
        <div id={anchorId || undefined} className="adailson-columns" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap, background, padding, borderRadius: radius, alignItems: "center" }}>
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
      defaultProps: { label: "Saiba mais", url: "#", background: "#b9f36b", color: "#17220b", radius: 10, alignment: "center" },
      render: ({ label, url, background, color, radius, alignment }: any) => (
        <div style={{ display: "flex", justifyContent: alignment }}>
          <a href={url || "#"} onClick={(event) => event.preventDefault()} style={{ display: "inline-block", background, color, borderRadius: radius, padding: "13px 24px", textDecoration: "none", fontSize: 14, fontWeight: 800 }}>{label}</a>
        </div>
      )
    },
    WhatsAppButton: {
      label: "Botão do WhatsApp",
      fields: {
        phone: { type: "text", label: "Número com DDD e país" },
        message: { type: "textarea", label: "Mensagem inicial" },
        label: { type: "text", label: "Texto do botão" },
        background: { type: "text", label: "Fundo do botão" },
        color: { type: "text", label: "Cor do texto" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "flex-start" }, { label: "Centro", value: "center" }, { label: "Direita", value: "flex-end" }] }
      },
      defaultProps: { phone: "5511999999999", message: "Olá! Gostaria de mais informações.", label: "Conversar pelo WhatsApp", background: "#25D366", color: "#ffffff", alignment: "center" },
      render: ({ phone, message, label, background, color, alignment }: any) => {
        const digits = String(phone || "").replace(/\D/g, "");
        const href = digits ? "https://wa.me/" + digits + "?text=" + encodeURIComponent(message || "") : "https://wa.me/";
        return (
          <div style={{ display: "flex", justifyContent: alignment }}>
            <a href={href} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 9, background, color, borderRadius: 999, padding: "13px 20px", textDecoration: "none", fontSize: 14, fontWeight: 800 }}>
              <span aria-hidden="true" style={{ fontSize: 17 }}>◉</span>{label}
            </a>
          </div>
        );
      }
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
    InfoCard: {
      label: "Card informativo",
      fields: {
        title: { type: "text", label: "Título" },
        description: { type: "textarea", label: "Descrição" },
        eyebrow: { type: "text", label: "Etiqueta pequena" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" },
        accent: { type: "text", label: "Cor de destaque" },
        padding: { type: "number", label: "Espaçamento interno" },
        radius: { type: "number", label: "Arredondamento" }
      },
      defaultProps: { title: "Título do benefício", description: "Explique aqui uma vantagem, serviço ou diferencial da sua empresa.", eyebrow: "DIFERENCIAL", background: "#ffffff", color: "#172235", accent: "#78b936", padding: 24, radius: 16 },
      render: ({ title, description, eyebrow, background, color, accent, padding, radius }: any) => (
        <article style={{ background, color, padding, borderRadius: radius, border: "1px solid rgba(30,45,70,.10)", height: "100%" }}>
          {eyebrow ? <div style={{ color: accent, fontSize: 10, fontWeight: 900, letterSpacing: ".13em", marginBottom: 10 }}>{eyebrow}</div> : null}
          <h3 style={{ fontFamily: "Manrope, Arial, sans-serif", fontSize: 20, margin: "0 0 10px" }}>{title}</h3>
          <p style={{ color, opacity: .78, fontSize: 14, lineHeight: 1.7, margin: 0 }}>{description}</p>
        </article>
      )
    },
    CalloutBanner: {
      label: "Banner de chamada",
      fields: {
        title: { type: "text", label: "Título" },
        description: { type: "textarea", label: "Descrição" },
        buttonText: { type: "text", label: "Texto do botão" },
        buttonUrl: { type: "text", label: "Link do botão" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" }
      },
      defaultProps: { title: "Vamos tirar seu projeto do papel?", description: "Entre em contato e descubra como podemos ajudar.", buttonText: "Entrar em contato", buttonUrl: "#contato", background: "linear-gradient(120deg, #17243a, #314e70)", color: "#ffffff" },
      render: ({ title, description, buttonText, buttonUrl, background, color }: any) => (
        <section style={{ background, color, padding: "34px 30px", borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 22 }}>
          <div style={{ flex: "1 1 260px" }}><h2 style={{ fontFamily: "Manrope, Arial, sans-serif", fontSize: 26, lineHeight: 1.2, margin: "0 0 9px" }}>{title}</h2><p style={{ opacity: .8, margin: 0, lineHeight: 1.6 }}>{description}</p></div>
          {buttonText ? <a href={buttonUrl || "#"} onClick={(event) => event.preventDefault()} style={{ background: "#b9f36b", color: "#17220b", borderRadius: 10, padding: "13px 19px", textDecoration: "none", fontWeight: 900, fontSize: 13, whiteSpace: "nowrap" }}>{buttonText}</a> : null}
        </section>
      )
    },
    Divider: {
      label: "Linha divisória",
      fields: {
        color: { type: "text", label: "Cor da linha" },
        thickness: { type: "number", label: "Espessura" },
        width: { type: "select", label: "Largura", options: [{ label: "Curta · 40%", value: "40%" }, { label: "Média · 70%", value: "70%" }, { label: "Completa", value: "100%" }] },
        spacing: { type: "number", label: "Espaço vertical" }
      },
      defaultProps: { color: "#dbe1e9", thickness: 1, width: "100%", spacing: 18 },
      render: ({ color, thickness, width, spacing }: any) => (
        <div style={{ padding: spacing + "px 0", display: "flex", justifyContent: "center" }}><div style={{ width, height: thickness, background: color, borderRadius: 20 }} /></div>
      )
    },
    BulletList: {
      label: "Lista de tópicos",
      fields: {
        items: { type: "textarea", label: "Itens · um por linha" },
        color: { type: "text", label: "Cor do texto" },
        bulletColor: { type: "text", label: "Cor dos marcadores" },
        size: { type: "number", label: "Tamanho da fonte" }
      },
      defaultProps: { items: "Atendimento personalizado\nEquipe especializada\nAgendamento fácil", color: "#354154", bulletColor: "#78b936", size: 15 },
      render: ({ items, color, bulletColor, size }: any) => (
        <ul data-bullet-list style={{ margin: 0, paddingLeft: 22, color, fontSize: size, lineHeight: 1.9, listStyleType: "disc", "--bullet-color": bulletColor } as any}>
          {String(items || "").split("\n").filter(Boolean).map((item: string, index: number) => <li key={index} style={{ paddingLeft: 5 }}>{item}</li>)}
        </ul>
      )
    },
    QuoteBlock: {
      label: "Depoimento",
      fields: {
        quote: { type: "textarea", label: "Depoimento" },
        author: { type: "text", label: "Nome" },
        role: { type: "text", label: "Identificação" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" },
        accent: { type: "text", label: "Cor de destaque" }
      },
      defaultProps: { quote: "Excelente atendimento! Uma experiência muito positiva do início ao fim.", author: "Nome do cliente", role: "Cliente", background: "#ffffff", color: "#263247", accent: "#78b936" },
      render: ({ quote, author, role, background, color, accent }: any) => (
        <blockquote style={{ margin: 0, background, color, padding: 26, borderRadius: 16, borderLeft: "4px solid " + accent }}>
          <div style={{ color: accent, fontSize: 28, lineHeight: 1, fontWeight: 900 }}>“</div>
          <p style={{ fontSize: 17, lineHeight: 1.7, margin: "8px 0 18px" }}>{quote}</p>
          <strong style={{ display: "block", fontSize: 13 }}>{author}</strong><span style={{ opacity: .65, fontSize: 11 }}>{role}</span>
        </blockquote>
      )
    },
    FaqItem: {
      label: "Pergunta frequente",
      fields: {
        question: { type: "text", label: "Pergunta" },
        answer: { type: "textarea", label: "Resposta" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" },
        accent: { type: "text", label: "Cor de destaque" }
      },
      defaultProps: { question: "Como posso agendar?", answer: "Entre em contato pelo botão desta página para receber as orientações.", background: "#ffffff", color: "#263247", accent: "#78b936" },
      render: ({ question, answer, background, color, accent }: any) => (
        <details style={{ background, color, border: "1px solid #e0e5ec", borderRadius: 12, padding: "16px 18px", marginBottom: 10 }}>
          <summary style={{ cursor: "pointer", fontWeight: 800, listStyle: "none" }}><span style={{ color: accent, marginRight: 10 }}>＋</span>{question}</summary>
          <p style={{ margin: "12px 0 0 26px", lineHeight: 1.7, opacity: .8 }}>{answer}</p>
        </details>
      )
    },
    VideoEmbed: {
      label: "Vídeo incorporado",
      fields: {
        url: { type: "text", label: "Link do YouTube ou Vimeo" },
        title: { type: "text", label: "Descrição do vídeo" },
        radius: { type: "number", label: "Arredondamento" }
      },
      defaultProps: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Vídeo de apresentação", radius: 14 },
      render: ({ url, title, radius }: any) => {
        const embedUrl = getVideoEmbedUrl(url);
        return embedUrl
          ? <div style={{ width: "100%", aspectRatio: "16 / 9", overflow: "hidden", borderRadius: radius, background: "#111827" }}><iframe src={embedUrl} title={title || "Vídeo incorporado"} style={{ width: "100%", height: "100%", border: 0 }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div>
          : <div style={{ padding: 24, textAlign: "center", border: "1px dashed #9aa6b8", borderRadius: radius, color: "#596579" }}>Insira um link válido do YouTube ou Vimeo nas propriedades do vídeo.</div>;
      }
    },
    ImageGallery: {
      label: "Galeria de imagens",
      fields: {
        urls: { type: "textarea", label: "URLs das imagens · uma por linha" },
        columns: { type: "select", label: "Colunas", options: [{ label: "Duas", value: "2" }, { label: "Três", value: "3" }, { label: "Quatro", value: "4" }] },
        radius: { type: "number", label: "Arredondamento" },
        gap: { type: "number", label: "Espaço entre imagens" }
      },
      defaultProps: { urls: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900\nhttps://images.unsplash.com/photo-1497366216548-37526070297c?w=900\nhttps://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900", columns: "3", radius: 12, gap: 12 },
      render: ({ urls, columns, radius, gap }: any) => (
        <div className="adailson-gallery" style={{ display: "grid", gridTemplateColumns: "repeat(" + (columns || 3) + ", minmax(0, 1fr))", gap }}>
          {String(urls || "").split("\n").map((url: string, index: number) => url.trim() ? <img key={index} src={url.trim()} alt={"Imagem da galeria " + (index + 1)} loading="lazy" style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: radius }} /> : null)}
        </div>
      )
    },
    SocialLinks: {
      label: "Links de redes sociais",
      fields: {
        links: { type: "textarea", label: "Uma rede por linha: Nome|URL" },
        color: { type: "text", label: "Cor dos links" },
        background: { type: "text", label: "Fundo" },
        alignment: { type: "select", label: "Alinhamento", options: [{ label: "Esquerda", value: "flex-start" }, { label: "Centro", value: "center" }, { label: "Direita", value: "flex-end" }] }
      },
      defaultProps: { links: "Instagram|https://instagram.com\nFacebook|https://facebook.com\nYouTube|https://youtube.com", color: "#263247", background: "transparent", alignment: "center" },
      render: ({ links, color, background, alignment }: any) => (
        <nav aria-label="Redes sociais" style={{ display: "flex", flexWrap: "wrap", justifyContent: alignment, gap: 10, padding: 8, background }}>
          {String(links || "").split("\n").filter(Boolean).map((line: string, index: number) => {
            const [name, url] = line.split("|");
            return <a key={index} href={url || "#"} target="_blank" rel="noreferrer" style={{ color, textDecoration: "none", border: "1px solid currentColor", borderRadius: 999, padding: "8px 13px", fontSize: 12, fontWeight: 700 }}>{name}</a>;
          })}
        </nav>
      )
    },
    SiteFooter: {
      label: "Rodapé do site",
      fields: {
        brand: { type: "text", label: "Nome da marca" },
        description: { type: "textarea", label: "Descrição" },
        copyright: { type: "text", label: "Texto de direitos autorais" },
        background: { type: "text", label: "Fundo" },
        color: { type: "text", label: "Cor do texto" }
      },
      defaultProps: { brand: "MINHA MARCA", description: "Conectando pessoas e ideias com experiências melhores.", copyright: "© 2026 Minha Marca. Todos os direitos reservados.", background: "#101827", color: "#e7edf6" },
      render: ({ brand, description, copyright, background, color }: any) => (
        <footer style={{ background, color, padding: "34px 26px", borderRadius: 14 }}>
          <strong style={{ fontFamily: "Manrope, Arial, sans-serif", fontSize: 18 }}>{brand}</strong>
          <p style={{ maxWidth: 520, opacity: .72, lineHeight: 1.7, fontSize: 13 }}>{description}</p>
          <div style={{ height: 1, background: "currentColor", opacity: .18, margin: "24px 0 15px" }} />
          <small style={{ opacity: .65 }}>{copyright}</small>
        </footer>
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

function getVideoEmbedUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? "https://www.youtube-nocookie.com/embed/" + id : "";
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? "https://www.youtube-nocookie.com/embed/" + id : "";
    }
    if (host === "vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? "https://player.vimeo.com/video/" + id : "";
    }
    return "";
  } catch {
    return "";
  }
}

const starterData: any = {
  content: [
    {
      type: "SiteHeader",
      props: { id: "site-header", brand: "ADAILSON STUDIO", links: "Início|#inicio\nServiços|#servicos\nContato|#contato", ctaText: "Fale conosco", ctaUrl: "#contato", background: "#111827", color: "#ffffff" }
    },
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
          { type: "ButtonBlock", props: { label: "Começar agora", url: "#contato", background: "#b9f36b", color: "#17220b", radius: 12, alignment: "center" } }
        ]
      }
    },
    {
      type: "Columns",
      props: {
        id: "feature-columns", gap: 18, background: "transparent", padding: 4, radius: 0,
        left: [{ type: "InfoCard", props: { title: "Liberdade visual", description: "Organize a página do seu jeito, sem precisar editar cada linha de código.", eyebrow: "DESIGN", background: "#ffffff", color: "#172235", accent: "#78b936", padding: 24, radius: 16 } }],
        right: [{ type: "InfoCard", props: { title: "Mais possibilidades", description: "Use blocos prontos para montar páginas completas e responsivas.", eyebrow: "CRIAÇÃO", background: "#ffffff", color: "#172235", accent: "#78b936", padding: 24, radius: 16 } }]
      }
    },
    {
      type: "CalloutBanner",
      props: { id: "cta-banner", title: "Vamos criar algo incrível?", description: "Personalize este banner e convide seus visitantes para a próxima etapa.", buttonText: "Começar", buttonUrl: "#contato", background: "linear-gradient(120deg, #17243a, #314e70)", color: "#ffffff" }
    },
    {
      type: "SiteFooter",
      props: { id: "site-footer", brand: "ADAILSON STUDIO", description: "Uma base criativa para construir experiências digitais.", copyright: "© 2026 Adailson Studio. Todos os direitos reservados.", background: "#101827", color: "#e7edf6" }
    }
  ],
  root: { props: { seoTitle: "Minha página | Adailson Studio", seoDescription: "Conheça nossos serviços e entre em contato.", pageSlug: "pagina-inicial", pageBackground: "#eef1f6", contentWidth: "1180px" } }
};

const templates: Record<string, any> = {
  landing: starterData,
  barbearia: {
    content: [
      { type: "SiteHeader", props: { id: "barber-header", brand: "BARBEARIA IMPÉRIO", links: "Início|#inicio\nServiços|#servicos\nEquipe|#equipe\nContato|#contato", ctaText: "Agendar horário", ctaUrl: "#contato", background: "#151515", color: "#ffffff" } },
      { type: "Section", props: { id: "barber-hero", background: "linear-gradient(135deg, #171717, #49351e)", padding: 68, radius: 20, minHeight: 360, content: [
        { type: "Eyebrow", props: { text: "TRADIÇÃO E ESTILO", color: "#e7b65c", alignment: "center" } },
        { type: "Heading", props: { text: "Seu estilo, nossa assinatura.", size: 44, color: "#ffffff", alignment: "center" } },
        { type: "Paragraph", props: { text: "Cortes, barba e cuidado em um ambiente feito para você.", size: 17, color: "#e7dfd2", alignment: "center" } },
        { type: "ButtonBlock", props: { label: "Agende seu horário", url: "#contato", background: "#d6a64f", color: "#21190e", radius: 8, alignment: "center" } }
      ] } },
      { type: "Heading", props: { text: "Nossos serviços", size: 32, color: "#202020", alignment: "center" } },
      { type: "Columns", props: { id: "barber-services", gap: 18, background: "transparent", padding: 0, radius: 0,
        left: [{ type: "InfoCard", props: { title: "Corte masculino", description: "Cortes clássicos e modernos com acabamento profissional.", eyebrow: "A PARTIR DE R$ 35", background: "#ffffff", color: "#202020", accent: "#b07b2e", padding: 24, radius: 12 } }],
        right: [{ type: "InfoCard", props: { title: "Barba completa", description: "Modelagem, toalha quente e finalização para renovar seu visual.", eyebrow: "A PARTIR DE R$ 25", background: "#ffffff", color: "#202020", accent: "#b07b2e", padding: 24, radius: 12 } }]
      } },
      { type: "QuoteBlock", props: { quote: "Ambiente excelente, atendimento de primeira e resultado impecável.", author: "Cliente satisfeito", role: "Avaliação de exemplo — substitua por um depoimento real", background: "#ffffff", color: "#202020", accent: "#b07b2e" } },
      { type: "SiteFooter", props: { id: "barber-footer", brand: "BARBEARIA IMPÉRIO", description: "Seu estilo merece atenção aos detalhes.", copyright: "© 2026 Barbearia Império.", background: "#151515", color: "#f4eadb" } }
    ],
    root: { props: { seoTitle: "Barbearia Império | Cortes e barba", seoDescription: "Agende seu horário e conheça nossos serviços de barbearia.", pageSlug: "barbearia", pageBackground: "#f1eee8", contentWidth: "1180px" } }
  },
  clinic: {
    content: [
      { type: "SiteHeader", props: { id: "clinic-header", brand: "ODONTO VIDA", links: "Início|#inicio\nTratamentos|#tratamentos\nEquipe|#equipe\nContato|#contato", ctaText: "Agendar avaliação", ctaUrl: "#contato", background: "#ffffff", color: "#173044" } },
      { type: "Section", props: { id: "clinic-hero", anchorId: "inicio", background: "linear-gradient(135deg, #123b49, #246b70)", padding: 66, radius: 20, minHeight: 360, content: [
        { type: "Eyebrow", props: { text: "CUIDADO E CONFIANÇA", color: "#c8f2dc", alignment: "center" } },
        { type: "Heading", props: { text: "Seu sorriso merece atenção especial.", size: 42, color: "#ffffff", alignment: "center" } },
        { type: "Paragraph", props: { text: "Conheça nossos tratamentos e agende uma avaliação com nossa equipe.", size: 17, color: "#e1f0ed", alignment: "center" } },
        { type: "WhatsAppButton", props: { phone: "5579999999999", message: "Olá! Gostaria de agendar uma avaliação.", label: "Agendar pelo WhatsApp", background: "#25D366", color: "#ffffff", alignment: "center" } }
      ] } },
      { type: "Heading", props: { text: "Tratamentos", size: 32, color: "#173044", alignment: "center" } },
      { type: "Columns", props: { id: "clinic-treatments", anchorId: "tratamentos", gap: 18, background: "transparent", padding: 0, radius: 0,
        left: [{ type: "InfoCard", props: { title: "Implantes dentários", description: "Apresente aqui como funciona o tratamento, indicações e diferenciais da clínica.", eyebrow: "REABILITAÇÃO ORAL", background: "#ffffff", color: "#173044", accent: "#279b91", padding: 24, radius: 14 } }],
        right: [{ type: "InfoCard", props: { title: "Estética do sorriso", description: "Explique os procedimentos oferecidos e convide o paciente para uma avaliação.", eyebrow: "ESTÉTICA", background: "#ffffff", color: "#173044", accent: "#279b91", padding: 24, radius: 14 } }]
      } },
      { type: "QuoteBlock", props: { quote: "Adicione aqui um depoimento autorizado de um paciente.", author: "Nome do paciente", role: "Depoimento ilustrativo — substitua por uma avaliação real", background: "#ffffff", color: "#173044", accent: "#279b91" } },
      { type: "CalloutBanner", props: { id: "clinic-contact", title: "Vamos cuidar do seu sorriso?", description: "Converse com nossa equipe e tire suas dúvidas.", buttonText: "Falar com a clínica", buttonUrl: "https://wa.me/5579999999999", background: "linear-gradient(120deg, #123b49, #246b70)", color: "#ffffff" } },
      { type: "SiteFooter", props: { id: "clinic-footer", brand: "ODONTO VIDA", description: "Cuidado, acolhimento e atenção à saúde bucal.", copyright: "© 2026 Odonto Vida. Todos os direitos reservados.", background: "#102c38", color: "#e7f4f2" } }
    ],
    root: { props: { seoTitle: "Clínica odontológica | Odonto Vida", seoDescription: "Conheça os tratamentos odontológicos e agende sua avaliação.", pageSlug: "clinica-odontologica", pageBackground: "#eff7f5", contentWidth: "1180px" } }
  },
  store: {
    content: [
      { type: "SiteHeader", props: { id: "store-header", brand: "SUA LOJA", links: "Início|#inicio\nProdutos|#produtos\nSobre|#sobre\nContato|#contato", ctaText: "Comprar agora", ctaUrl: "#produtos", background: "#171923", color: "#ffffff" } },
      { type: "Section", props: { id: "store-hero", anchorId: "inicio", background: "linear-gradient(135deg, #252343, #5b4d8e)", padding: 68, radius: 22, minHeight: 360, content: [
        { type: "Eyebrow", props: { text: "NOVIDADES DA TEMPORADA", color: "#e3d9ff", alignment: "center" } },
        { type: "Heading", props: { text: "Produtos escolhidos para você.", size: 42, color: "#ffffff", alignment: "center" } },
        { type: "Paragraph", props: { text: "Apresente sua coleção, destaque ofertas e convide seus clientes a conhecer sua loja.", size: 17, color: "#ece8ff", alignment: "center" } },
        { type: "ButtonBlock", props: { label: "Ver produtos", url: "#produtos", background: "#f6d978", color: "#28213c", radius: 12, alignment: "center" } }
      ] } },
      { type: "Heading", props: { text: "Destaques da loja", size: 32, color: "#252343", alignment: "center" } },
      { type: "ImageGallery", props: { id: "store-gallery", urls: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900\nhttps://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900\nhttps://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=900", columns: "3", radius: 14, gap: 14 } },
      { type: "Columns", props: { id: "store-products", anchorId: "produtos", gap: 18, background: "transparent", padding: 0, radius: 0,
        left: [{ type: "InfoCard", props: { title: "Produto em destaque", description: "Adicione uma descrição, detalhes e o link para comprar este produto.", eyebrow: "MAIS VENDIDO", background: "#ffffff", color: "#252343", accent: "#7964b5", padding: 24, radius: 14 } }],
        right: [{ type: "InfoCard", props: { title: "Novidade", description: "Apresente um lançamento ou uma oferta especial da sua loja.", eyebrow: "NOVIDADE", background: "#ffffff", color: "#252343", accent: "#7964b5", padding: 24, radius: 14 } }]
      } },
      { type: "WhatsAppButton", props: { phone: "5511999999999", message: "Olá! Gostaria de saber mais sobre os produtos.", label: "Tire dúvidas pelo WhatsApp", background: "#25D366", color: "#ffffff", alignment: "center" } },
      { type: "SiteFooter", props: { id: "store-footer", brand: "SUA LOJA", description: "Informações de entrega, pagamento e atendimento.", copyright: "© 2026 Sua Loja. Todos os direitos reservados.", background: "#171923", color: "#efedfa" } }
    ],
    root: { props: { seoTitle: "Sua Loja | Produtos e novidades", seoDescription: "Conheça nossos produtos e novidades.", pageSlug: "loja", pageBackground: "#f5f4fa", contentWidth: "1180px" } }
  },
  portfolio: {
    content: [
      { type: "SiteHeader", props: { id: "portfolio-header", brand: "SEU NOME", links: "Início|#inicio\nProjetos|#projetos\nSobre|#sobre\nContato|#contato", ctaText: "Vamos conversar", ctaUrl: "#contato", background: "#111827", color: "#ffffff" } },
      { type: "Section", props: { id: "portfolio-hero", background: "linear-gradient(135deg, #14233b, #354e70)", padding: 70, radius: 22, minHeight: 340, content: [
        { type: "Eyebrow", props: { text: "PORTFÓLIO CRIATIVO", color: "#b9f36b", alignment: "left" } },
        { type: "Heading", props: { text: "Ideias que viram experiências.", size: 46, color: "#ffffff", alignment: "left" } },
        { type: "Paragraph", props: { text: "Apresente seu trabalho, conte sua história e mostre o que você pode criar.", size: 17, color: "#d9e3f2", alignment: "left" } },
        { type: "ButtonBlock", props: { label: "Ver projetos", url: "#projetos", background: "#b9f36b", color: "#17220b", radius: 10, alignment: "flex-start" } }
      ] } },
      { type: "Heading", props: { text: "Projetos em destaque", size: 30, color: "#172235", alignment: "left" } },
      { type: "ImageGallery", props: { id: "portfolio-gallery", urls: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900\nhttps://images.unsplash.com/photo-1497366216548-37526070297c?w=900\nhttps://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900", columns: "3", radius: 14, gap: 14 } },
      { type: "CalloutBanner", props: { title: "Tem um projeto em mente?", description: "Vamos conversar sobre como transformar sua ideia em realidade.", buttonText: "Entrar em contato", buttonUrl: "#contato", background: "#ffffff", color: "#172235" } },
      { type: "SiteFooter", props: { id: "portfolio-footer", brand: "SEU NOME", description: "Design, conteúdo e experiências digitais.", copyright: "© 2026 Seu Nome. Todos os direitos reservados.", background: "#101827", color: "#e7edf6" } }
    ],
    root: { props: { seoTitle: "Portfólio | Seu Nome", seoDescription: "Conheça meus projetos e trabalhos criativos.", pageSlug: "portfolio", pageBackground: "#eef1f6", contentWidth: "1180px" } }
  }
};

type PuckEditorProps = {
  project: StudioProject;
  onBack: () => void;
  onSave: (project: StudioProject) => void;
};

function safeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function PuckEditor({ project, onBack, onSave }: PuckEditorProps) {
  const initialData = useRef<any>(JSON.parse(JSON.stringify(project.data || starterData)));
  const latestData = useRef<any>(initialData.current);
  const saveTimer = useRef<number | null>(null);
  const [previewData, setPreviewData] = useState<any>(initialData.current);
  const [projectTitle, setProjectTitle] = useState(project.name);
  const [saveLabel, setSaveLabel] = useState("Todas as alterações salvas");
  const [templateChoice, setTemplateChoice] = useState("");
  const [editorVersion, setEditorVersion] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(1440);
  const [importMessage, setImportMessage] = useState("");

  useEffect(() => () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
  }, []);

  const handleBack = () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    onSave({
      ...project,
      name: projectTitle.trim() || project.name,
      data: latestData.current,
      updatedAt: new Date().toISOString(),
    });
    onBack();
  };

  const persistNow = (nextData: any, message = "Salvo neste navegador") => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    latestData.current = nextData;
    setPreviewData(nextData);
    onSave({
      ...project,
      name: projectTitle.trim() || project.name,
      data: nextData,
      updatedAt: new Date().toISOString(),
    });
    setSaveLabel(message);
  };

  const saveDraft = (nextData: any) => {
    latestData.current = nextData;
    setPreviewData(nextData);
    setSaveLabel("Salvando alterações…");
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      onSave({
        ...project,
        name: projectTitle.trim() || project.name,
        data: latestData.current,
        updatedAt: new Date().toISOString(),
      });
      setSaveLabel("Salvo automaticamente neste navegador");
      saveTimer.current = null;
    }, 650);
  };

  const saveProjectName = () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    const nextName = projectTitle.trim() || "Projeto sem nome";
    setProjectTitle(nextName);
    onSave({ ...project, name: nextName, data: latestData.current, updatedAt: new Date().toISOString() });
  };

  const applyTemplate = (key: string) => {
    if (!key || !templates[key]) return;
    const nextData = JSON.parse(JSON.stringify(templates[key]));
    initialData.current = nextData;
    latestData.current = nextData;
    setPreviewData(nextData);
    setEditorVersion((version) => version + 1);
    setTemplateChoice("");
    persistNow(nextData, "Modelo aplicado e salvo");
  };

  const exportJSON = () => {
    exportProjectJSON({
      ...project,
      name: projectTitle.trim() || project.name,
      data: latestData.current,
      updatedAt: new Date().toISOString(),
    });
    setSaveLabel("Backup JSON exportado");
  };

  const exportHTML = () => {
    try {
      const markup = renderToStaticMarkup(<Render config={config} data={latestData.current} />);
      const title = safeText(projectTitle.trim() || project.name);
      const descriptionValue = String(latestData.current?.root?.props?.seoDescription || "Site criado com Adailson Studio.");
      const description = safeText(descriptionValue);
      const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${description}" />
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;min-width:320px;font-family:'DM Sans',Arial,sans-serif}img,video,iframe{max-width:100%}img{height:auto}button,a{font:inherit}a{cursor:pointer}details>summary{cursor:pointer}
    @media(max-width:700px){main{padding-left:16px!important;padding-right:16px!important}header,footer{max-width:100%}section{max-width:100%}.adailson-columns{grid-template-columns:1fr!important}.adailson-gallery{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
  </style>
</head>
<body>
${markup}
</body>
</html>`;
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${(projectTitle.trim() || project.name).toLowerCase().replace(/[^a-z0-9]+/g, "-") || "site"}-adailson-studio.html`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setSaveLabel("Página HTML exportada");
    } catch (error) {
      console.error("Falha ao exportar HTML.", error);
      setSaveLabel("Não foi possível gerar o HTML");
    }
  };

  const importProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = parseProjectImport(JSON.parse(await file.text()));
      const nextData = imported.data;
      initialData.current = nextData;
      latestData.current = nextData;
      setPreviewData(nextData);
      setProjectTitle(imported.name || projectTitle);
      setEditorVersion((version) => version + 1);
      onSave({
        ...project,
        name: imported.name || projectTitle,
        data: nextData,
        updatedAt: new Date().toISOString(),
      });
      setImportMessage("Backup importado com sucesso.");
      setSaveLabel("Backup importado e salvo");
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : "Arquivo inválido.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <main className="puck-app">
      <header className="puck-app-bar">
        <button className="puck-back-button" onClick={handleBack}><ArrowLeft size={18}/> Projetos</button>
        <label className="puck-project-name">
          <span>PROJETO</span>
          <input
            aria-label="Nome do projeto"
            value={projectTitle}
            maxLength={100}
            onChange={(event) => setProjectTitle(event.target.value)}
            onBlur={saveProjectName}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          />
        </label>
        <div className="puck-app-brand"><span className="puck-brand-icon"><LayoutTemplate size={17}/></span><strong>adailson<span>studio</span></strong><small>EDITOR VISUAL</small></div>
        <div className="puck-toolbar-actions">
          <select aria-label="Aplicar modelo pronto" value={templateChoice} onChange={(event) => applyTemplate(event.target.value)}>
            <option value="">Modelos prontos</option>
            <option value="landing">Landing page</option>
            <option value="barbearia">Barbearia</option>
            <option value="portfolio">Portfólio</option>
            <option value="clinic">Clínica odontológica</option>
            <option value="store">Loja online</option>
          </select>
          <button className="puck-file-button" onClick={() => setPreviewOpen(true)}><Eye size={14}/> Prévia</button>
          <label className="puck-file-button"><Upload size={14}/> Importar<input type="file" accept="application/json,.json" onChange={importProject}/></label>
          <button className="puck-file-button" onClick={exportJSON}><Download size={14}/> Backup</button>
          <button className="puck-file-button puck-export-html" onClick={exportHTML}><FileCode2 size={14}/> Exportar HTML</button>
        </div>
        <div className="puck-save-status"><span/> {saveLabel}</div>
      </header>
      {importMessage && (
        <div className="puck-import-message" role="status">
          <span>{importMessage}</span>
          <button onClick={() => setImportMessage("")} aria-label="Fechar aviso"><X size={14}/></button>
        </div>
      )}
      <section className="puck-editor-stage">
        <Puck
          key={editorVersion}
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
          data={initialData.current}
          onChange={saveDraft}
          onPublish={(nextData: any) => persistNow(nextData, "Rascunho salvo neste navegador")}
          headerTitle={projectTitle}
          headerPath="Meu projeto"
          height="100%"
          viewports={[
            { width: 1440, height: "auto", label: "Desktop", icon: <Monitor size={16}/> },
            { width: 1024, height: "auto", label: "Notebook", icon: <Monitor size={16}/> },
            { width: 768, height: "auto", label: "Tablet", icon: <Tablet size={16}/> },
            { width: 390, height: "auto", label: "Celular", icon: <Smartphone size={16}/> }
          ]}
        />
      </section>
      <div className="puck-footnote">Salvamento automático neste navegador. Exporte o HTML para obter uma página estática; isso não publica nem atualiza outro domínio.</div>

      {previewOpen && (
        <div className="puck-preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewOpen(false); }}>
          <section className="puck-preview-window" role="dialog" aria-modal="true" aria-label="Pré-visualização da página">
            <header className="puck-preview-header">
              <div><strong>Pré-visualização</strong><span>{projectTitle}</span></div>
              <div className="puck-preview-controls">
                {[1440, 1024, 768, 390].map((width) => (
                  <button key={width} className={previewWidth === width ? "active" : ""} onClick={() => setPreviewWidth(width)}>{width === 390 ? "Celular" : width === 768 ? "Tablet" : width === 1024 ? "Notebook" : "Desktop"}</button>
                ))}
                <button className="puck-preview-close" onClick={() => setPreviewOpen(false)} aria-label="Fechar pré-visualização"><X size={17}/></button>
              </div>
            </header>
            <div className="puck-preview-canvas">
              <div className="puck-preview-page" style={{ width: `min(${previewWidth}px, 100%)` }}>
                <Render config={config} data={previewData} />
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
