export interface GitHubCatalogRepository {
  fullName: string;
  description: string;
  url: string;
  owner: string;
  language: string | null;
  stars: number;
  pushedAt: string | null;
  license: string | null;
  defaultBranch: string;
  topics: string[];
}

export function mapGitHubRepository(input: unknown): GitHubCatalogRepository | null {
  if (!input || typeof input !== "object") return null;
  const value = input as Record<string, unknown>;
  const fullName = typeof value.full_name === "string" ? value.full_name : "";
  let url: URL;
  try { url = new URL(typeof value.html_url === "string" ? value.html_url : ""); } catch { return null; }
  const [ownerName, repositoryName, extraName] = fullName.split("/");
  if (url.protocol !== "https:" || url.hostname !== "github.com" || extraName !== undefined || !/^[A-Za-z0-9-]{1,39}$/.test(ownerName || "") || !/^[A-Za-z0-9_.-]{1,100}$/.test(repositoryName || "") || repositoryName === "." || repositoryName === ".." || url.pathname.toLowerCase() !== `/${fullName}`.toLowerCase()) return null;
  const stars = typeof value.stargazers_count === "number" && Number.isFinite(value.stargazers_count) ? Math.max(0, Math.floor(value.stargazers_count)) : 0;
  const ownerValue = value.owner && typeof value.owner === "object" ? (value.owner as Record<string, unknown>).login : null;
  const licenseValue = value.license && typeof value.license === "object" ? (value.license as Record<string, unknown>).spdx_id : null;
  const description = typeof value.description === "string" ? value.description.trim().slice(0, 320) : "No description supplied by this repository.";
  const language = typeof value.language === "string" ? value.language.slice(0, 60) : null;
  const updatedRaw = typeof value.pushed_at === "string" ? value.pushed_at : "";
  const pushedAt = updatedRaw && Number.isFinite(Date.parse(updatedRaw)) ? new Date(updatedRaw).toISOString() : null;
  const defaultBranch = typeof value.default_branch === "string" && /^[\w./-]{1,100}$/.test(value.default_branch) ? value.default_branch : "unknown";
  const topics = Array.isArray(value.topics) ? value.topics.filter((topic): topic is string => typeof topic === "string" && /^[\w-]{1,40}$/.test(topic)).slice(0, 8) : [];
  return {
    fullName,
    description,
    url: url.href,
    owner: typeof ownerValue === "string" ? ownerValue.slice(0, 100) : fullName.split("/")[0],
    language,
    stars,
    pushedAt,
    license: typeof licenseValue === "string" && licenseValue !== "NOASSERTION" ? licenseValue.slice(0, 80) : null,
    defaultBranch,
    topics,
  };
}
