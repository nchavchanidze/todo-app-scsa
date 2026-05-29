export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  title: string;
  dueDate: string | null;
  priority: Priority;
  completed: boolean;
}

interface ApiTodo {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

function normalizeTodo(raw: ApiTodo): Todo {
  return {
    id: raw.id,
    title: raw.title,
    completed: raw.completed,
    priority: raw.priority,
    dueDate: raw.dueDate ? raw.dueDate.slice(0, 10) : null,
  };
}

const BASE = "/api/todos";

export async function fetchTodos(): Promise<Todo[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const data: ApiTodo[] = await res.json();
  return data.map(normalizeTodo);
}

export async function createTodo(payload: {
  title: string;
  priority: Priority;
  dueDate: string | null;
}): Promise<Todo> {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: payload.title,
      priority: payload.priority,
      dueDate: payload.dueDate ? `${payload.dueDate}T00:00:00.000Z` : null,
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return normalizeTodo(await res.json());
}

export async function patchTodo(
  id: string,
  patch: Partial<Pick<Todo, "title" | "completed" | "priority" | "dueDate">>,
): Promise<Todo> {
  const body: Record<string, unknown> = {};
  if (patch.title !== undefined) body.title = patch.title;
  if (patch.completed !== undefined) body.completed = patch.completed;
  if (patch.priority !== undefined) body.priority = patch.priority;
  if ("dueDate" in patch) {
    body.dueDate = patch.dueDate ? `${patch.dueDate}T00:00:00.000Z` : null;
  }
  const res = await fetch(`${BASE}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return normalizeTodo(await res.json());
}

export async function deleteTodoById(id: string): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
}
