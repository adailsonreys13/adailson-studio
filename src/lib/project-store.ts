export type PuckDocument = {
  content: Array<{ type: string; props: Record<string, unknown> }>;
  root: { props?: Record<string, unknown> };
  [key: string]: unknown;
};

export type StudioProject = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  data: PuckDocument;
};

const PROJECTS_KEY = "adailson-studio-projects-v2";
const LEGACY_DRAFT_KEY = "adailson-studio-puck-page";

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `project-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultProjectData(): PuckDocument {
  return {
    content: [
      {
        type: "SiteHeader",
        props: {
          id: "site-header",
          brand: "MINHA MARCA",
          links: "Início|#inicio\nServiços|#servicos\nSobre|#sobre\nContato|#contato",
          ctaText: "Fale conosco",
          ctaUrl: "#contato",
          background: "#111827",
          color: "#ffffff",
        },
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
            { type: "Eyebrow", props: { text: "BEM-VINDO", color: "#b9f36b", alignment: "center" } },
            { type: "Heading", props: { text: "Apresente sua marca com um site profissional.", size: 42, color: "#ffffff", alignment: "center" } },
            { type: "Paragraph", props: { text: "Edite este conteúdo, adicione imagens e personalize cada detalhe no editor visual.", size: 17, color: "#d9e3f2", alignment: "center" } },
            { type: "ButtonBlock", props: { label: "Entre em contato", url: "#contato", background: "#b9f36b", color: "#17220b", radius: 12, alignment: "center" } },
          ],
        },
      },
      {
        type: "Columns",
        props: {
          id: "feature-columns",
          gap: 18,
          background: "transparent",
          padding: 4,
          radius: 0,
          left: [
            { type: "InfoCard", props: { title: "Seu diferencial", description: "Explique o que torna sua empresa especial e por que o visitante deve escolher você.", eyebrow: "SOBRE", background: "#ffffff", color: "#172235", accent: "#78b936", padding: 24, radius: 16 } },
          ],
          right: [
            { type: "InfoCard", props: { title: "Seus serviços", description: "Apresente os principais serviços, produtos ou soluções oferecidas pela sua marca.", eyebrow: "SOLUÇÕES", background: "#ffffff", color: "#172235", accent: "#78b936", padding: 24, radius: 16 } },
          ],
        },
      },
      {
        type: "CalloutBanner",
        props: {
          id: "cta-banner",
          title: "Vamos conversar?",
          description: "Convide seus visitantes para entrar em contato e conhecer melhor seu trabalho.",
          buttonText: "Fale conosco",
          buttonUrl: "#contato",
          background: "linear-gradient(120deg, #17243a, #314e70)",
          color: "#ffffff",
        },
      },
      {
        type: "SiteFooter",
        props: {
          id: "site-footer",
          brand: "MINHA MARCA",
          description: "Uma frase curta sobre sua empresa ou seu projeto.",
          copyright: "© 2026 Minha Marca. Todos os direitos reservados.",
          background: "#101827",
          color: "#e7edf6",
        },
      },
    ],
    root: {
      props: {
        seoTitle: "Minha página | Adailson Studio",
        seoDescription: "Conheça nossos serviços e entre em contato.",
        pageSlug: "pagina-inicial",
        pageBackground: "#eef1f6",
        contentWidth: "1180px",
      },
    },
  };
}

export function makeProject(name = "Meu primeiro site", data = createDefaultProjectData()): StudioProject {
  const now = new Date().toISOString();
  return {
    id: makeId(),
    name: name.trim() || "Projeto sem nome",
    description: "Projeto visual criado no Adailson Studio",
    createdAt: now,
    updatedAt: now,
    data: JSON.parse(JSON.stringify(data)) as PuckDocument,
  };
}

function isPuckDocument(value: unknown): value is PuckDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return Array.isArray(candidate.content) && !!candidate.root && typeof candidate.root === "object";
}

function normalizeProject(value: unknown): StudioProject | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || typeof item.name !== "string" || !isPuckDocument(item.data)) return null;
  const now = new Date().toISOString();
  return {
    id: item.id,
    name: item.name.slice(0, 100),
    description: typeof item.description === "string" ? item.description : "Projeto visual criado no Adailson Studio",
    createdAt: typeof item.createdAt === "string" ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : now,
    data: item.data,
  };
}

export function loadProjects(): StudioProject[] {
  try {
    const saved = localStorage.getItem(PROJECTS_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const projects = parsed.map(normalizeProject).filter((item): item is StudioProject => item !== null);
        if (projects.length) return projects;
      }
    }

    // Migrate the previous single-document editor without discarding its work.
    const legacy = localStorage.getItem(LEGACY_DRAFT_KEY);
    if (legacy) {
      const data: unknown = JSON.parse(legacy);
      if (isPuckDocument(data)) {
        const migrated = makeProject("Projeto importado anteriormente", data);
        localStorage.setItem(PROJECTS_KEY, JSON.stringify([migrated]));
        return [migrated];
      }
    }
  } catch (error) {
    console.warn("Não foi possível recuperar os projetos salvos.", error);
  }

  const starter = makeProject("Meu primeiro site");
  return [starter];
}

export function persistProjects(projects: StudioProject[]): boolean {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    return true;
  } catch (error) {
    console.error("Falha ao salvar projetos no navegador.", error);
    return false;
  }
}

export function updateProject(projects: StudioProject[], updated: StudioProject): StudioProject[] {
  return projects.map((project) => (project.id === updated.id ? updated : project));
}

export function duplicateProject(project: StudioProject): StudioProject {
  return makeProject(`${project.name} (cópia)`, project.data);
}

export function parseProjectImport(raw: unknown): StudioProject {
  if (!raw || typeof raw !== "object") {
    throw new Error("O arquivo não contém um projeto válido.");
  }

  const candidate = raw as Record<string, unknown>;
  const wrappedProject = candidate.project && typeof candidate.project === "object"
    ? candidate.project as Record<string, unknown>
    : null;
  const dataCandidate = wrappedProject?.data ?? candidate.data ?? raw;

  if (!isPuckDocument(dataCandidate)) {
    throw new Error("Formato inválido. Importe um backup JSON do Adailson Studio ou um documento Puck.");
  }

  const suggestedName =
    (wrappedProject && typeof wrappedProject.name === "string" ? wrappedProject.name : undefined) ??
    (typeof candidate.name === "string" ? candidate.name : undefined) ??
    "Projeto importado";

  return makeProject(suggestedName, dataCandidate);
}

export function exportProjectJSON(project: StudioProject): void {
  const payload = {
    format: "adailson-studio-project",
    version: 2,
    exportedAt: new Date().toISOString(),
    project,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slugify(project.name) || "projeto"}-adailson-studio.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
