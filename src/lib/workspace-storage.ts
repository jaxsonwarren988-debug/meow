export interface StoredNote { id: string; title: string; body: string; tags: string[]; updatedAt: number }
export interface StoredTask { id: string; title: string; priority: "low" | "normal" | "high"; due: string; done: boolean; createdAt: number }

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isNote = (value: unknown): value is StoredNote => {
  if (!isObject(value)) return false;
  return typeof value.id === "string" && value.id.length <= 100 && typeof value.title === "string" && value.title.length <= 500 && typeof value.body === "string" && value.body.length <= 1_000_000 && Array.isArray(value.tags) && value.tags.length <= 100 && value.tags.every((tag) => typeof tag === "string" && tag.length <= 100) && typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt);
};
const isTask = (value: unknown): value is StoredTask => {
  if (!isObject(value)) return false;
  return typeof value.id === "string" && value.id.length <= 100 && typeof value.title === "string" && value.title.length <= 2000 && (value.priority === "low" || value.priority === "normal" || value.priority === "high") && typeof value.due === "string" && value.due.length <= 30 && typeof value.done === "boolean" && typeof value.createdAt === "number" && Number.isFinite(value.createdAt);
};

/** Validate locally stored values before handing them to app components. */
export function isValidWorkspaceData(key: string, data: unknown): boolean {
  if (key === "notes") return Array.isArray(data) && data.length <= 5000 && data.every(isNote);
  if (key === "tasks") return Array.isArray(data) && data.length <= 20_000 && data.every(isTask);
  if (key === "json-studio" || key === "markdown") return typeof data === "string" && data.length <= 1_000_000;
  return false;
}
