export type GitHubSession = {
  connected: boolean;
  user?: { login: string; avatarUrl: string; htmlUrl: string };
  vercelConfigured?: boolean;
  vercelTeamConfigured?: boolean;
};

export type GitHubRepository = {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  private: boolean;
  defaultBranch: string;
  language: string | null;
  description: string | null;
  htmlUrl: string;
  canWrite: boolean;
};

export type GitHubSite = {
  id: string;
  owner: string;
  repo: string;
  fullName: string;
  defaultBranch: string;
  branch: string;
  indexPath: string;
  framework: "html" | "next-app-router" | "tanstack-start";
  assetDir: string;
  htmlUrl: string;
  private: boolean;
  commitSha: string;
  previewUrl: string | null;
  previewCommitSha?: string;
  vercelProjectId?: string;
  vercelProjectName?: string;
  vercelDeploymentId?: string;
  vercelProjectUrl?: string;
  createdAt: string;
};

export type RemotePreview = {
  ready: boolean;
  url?: string;
  state: string;
  description?: string;
  commitSha?: string;
  deploymentId?: string;
  vercelProjectId?: string;
  vercelProjectName?: string;
  vercelProjectUrl?: string;
  updatedAt?: number;
};

export type VisualOverride = {
  selector: string;
  style?: Record<string, string>;
  text?: string;
  src?: string;
  alt?: string;
  href?: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/github/${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof result.error === "string" ? result.error : "Não foi possível concluir a operação no GitHub.");
  }
  return result as T;
}

export function startGitHubLogin(): void {
  window.location.assign("/api/github/login");
}

export function getGitHubStatus(): Promise<GitHubSession> {
  return request<GitHubSession>("status");
}

export function getGitHubRepositories(): Promise<{ repositories: GitHubRepository[] }> {
  return request("repos");
}

export function importGitHubRepository(owner: string, repo: string): Promise<{
  owner: string;
  repo: string;
  fullName: string;
  private: boolean;
  defaultBranch: string;
  branch: string;
  indexPath: string;
  framework: "html" | "next-app-router" | "tanstack-start";
  assetDir: string;
  commitSha: string;
  htmlUrl: string;
  vercelProjectId: string;
  vercelProjectName: string;
  vercelProjectUrl?: string;
  vercelDeploymentId: string;
  preview: RemotePreview;
}> {
  return request("import", { method: "POST", body: JSON.stringify({ owner, repo }) });
}

export function getGitHubPreview(site: GitHubSite, commitSha?: string): Promise<RemotePreview> {
  const params = new URLSearchParams({
    owner: site.owner,
    repo: site.repo,
    branch: site.branch,
  });
  if (commitSha) params.set("sha", commitSha);
  if (site.vercelDeploymentId) params.set("deploymentId", site.vercelDeploymentId);
  return request(`preview?${params.toString()}`);
}

export function saveGitHubOverrides(site: GitHubSite, overrides: VisualOverride[]): Promise<{
  commitSha: string;
  branch: string;
  vercelProjectId: string;
  vercelProjectName: string;
  vercelDeploymentId: string;
  preview: RemotePreview;
}> {
  return request("save", {
    method: "POST",
    body: JSON.stringify({
      owner: site.owner,
      repo: site.repo,
      branch: site.branch,
      assetDir: site.assetDir,
      overrides,
      message: "chore(adailson-studio): update visual layout",
    }),
  });
}

export function createGitHubPullRequest(site: GitHubSite): Promise<{
  htmlUrl: string;
  number: number;
  existing: boolean;
}> {
  return request("pull-request", {
    method: "POST",
    body: JSON.stringify({ owner: site.owner, repo: site.repo, branch: site.branch }),
  });
}

export function logoutGitHub(): Promise<{ ok: boolean }> {
  return request("logout", { method: "POST" });
}

export type GitHubProjectFile = {
  path: string;
  name: string;
  size: number;
  sha: string;
  kind: "route" | "component" | "style" | "asset" | "database" | "server" | "config" | "code" | "document" | "other" | "protected";
  protected: boolean;
  readable: boolean;
};

export type GitHubProjectTree = {
  branch: string;
  treeSha: string;
  truncated: boolean;
  totalFiles: number;
  totalDirectories: number;
  counts: Record<string, number>;
  files: GitHubProjectFile[];
};

export type GitHubFileContent = {
  path: string;
  name: string;
  size: number;
  sha: string;
  content?: string;
  binary?: boolean;
  dataUrl?: string;
  kind: string;
  htmlUrl: string;
};

export function getGitHubProjectTree(site: GitHubSite): Promise<GitHubProjectTree> {
  const params = new URLSearchParams({ owner: site.owner, repo: site.repo, branch: site.branch });
  return request(`tree?${params.toString()}`);
}

export function readGitHubProjectFile(site: GitHubSite, path: string): Promise<GitHubFileContent> {
  const params = new URLSearchParams({ owner: site.owner, repo: site.repo, branch: site.branch, path });
  return request(`file?${params.toString()}`);
}

export function saveGitHubProjectFile(site: GitHubSite, path: string, content: string): Promise<{
  path: string;
  commitSha: string;
  vercelProjectId: string;
  vercelProjectName: string;
  vercelDeploymentId: string;
  preview: RemotePreview;
}> {
  return request("file-save", {
    method: "POST",
    body: JSON.stringify({
      owner: site.owner,
      repo: site.repo,
      branch: site.branch,
      path,
      content,
      message: "chore(adailson-studio): edit " + path,
    }),
  });
}

export type GitHubProjectScan = {
  tree: GitHubProjectTree;
  scan: {
    scannedTextFiles: number;
    candidateTextFiles: number;
    skippedTextFiles: number;
    readErrors: string[];
    scannedBytes: number;
    contents: Record<string, string>;
  };
};

export function scanGitHubProject(site: GitHubSite): Promise<GitHubProjectScan> {
  const params = new URLSearchParams({ owner: site.owner, repo: site.repo, branch: site.branch });
  return request(`scan?${params.toString()}`);
}
