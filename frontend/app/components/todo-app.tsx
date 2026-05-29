"use client";

import { useCallback, useEffect, useState } from "react";
import type { Priority, Todo } from "../lib/api";
import { createTodo, deleteTodoById, fetchTodos, patchTodo } from "../lib/api";
import { TodoItem } from "./todo-item";

type Filter = "all" | "active" | "completed";

const todayStr = () => new Date().toISOString().split("T")[0];

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
];

const PRIORITIES: { value: Priority; label: string; active: string }[] = [
  { value: "low", label: "Low", active: "bg-emerald-100 text-emerald-700" },
  { value: "medium", label: "Medium", active: "bg-amber-100 text-amber-700" },
  { value: "high", label: "High", active: "bg-red-100 text-red-700" },
];

export function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(todayStr());
  const [priority, setPriority] = useState<Priority>("medium");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    fetchTodos()
      .then(setTodos)
      .catch(() => setLoadError("Could not load tasks. Is the server running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = {
    all: todos.length,
    active: todos.filter((t) => !t.completed).length,
    completed: todos.filter((t) => t.completed).length,
  };

  const filtered = todos
    .filter((t) => {
      if (filter === "active") return !t.completed;
      if (filter === "completed") return t.completed;
      return true;
    })
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    const payload = {
      title: title.trim(),
      priority,
      dueDate: dueDate || null,
    };

    const tempId = `temp-${Date.now()}`;
    const tempTodo: Todo = { id: tempId, completed: false, ...payload };
    setTodos((prev) => [tempTodo, ...prev]);
    setTitle("");
    setDueDate(todayStr());
    setPriority("medium");
    setSubmitting(true);

    try {
      const created = await createTodo(payload);
      setTodos((prev) => prev.map((t) => (t.id === tempId ? created : t)));
    } catch {
      setTodos((prev) => prev.filter((t) => t.id !== tempId));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(id: string) {
    const original = todos.find((t) => t.id === id);
    if (!original) return;

    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );

    try {
      const updated = await patchTodo(id, { completed: !original.completed });
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      setTodos((prev) => prev.map((t) => (t.id === id ? original : t)));
    }
  }

  async function handleUpdate(id: string, title: string) {
    const original = todos.find((t) => t.id === id);
    if (!original) return;

    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)));

    try {
      const updated = await patchTodo(id, { title });
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      setTodos((prev) => prev.map((t) => (t.id === id ? original : t)));
    }
  }

  async function handleDelete(id: string) {
    const idx = todos.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const removed = todos[idx];

    setTodos((prev) => prev.filter((t) => t.id !== id));

    try {
      await deleteTodoById(id);
    } catch {
      setTodos((prev) => {
        const next = [...prev];
        next.splice(idx, 0, removed);
        return next;
      });
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-3">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading tasks…</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-red-50">
            <svg
              className="size-6 text-red-500"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-800">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={load}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-12">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            My Tasks
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {counts.active} remaining &middot; {counts.completed} completed
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="mb-5 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
        >
          <input
            type="text"
            placeholder="What needs to be done?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-transparent text-sm text-zinc-900 placeholder-zinc-400 outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 transition-colors hover:border-zinc-300">
              <svg
                className="size-3.5 shrink-0 text-zinc-400"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 9v7.5"
                />
              </svg>
              <input
                type="date"
                value={dueDate}
                min={todayStr()}
                onChange={(e) => setDueDate(e.target.value)}
                className="bg-transparent text-xs text-zinc-700 outline-none"
              />
            </label>

            <fieldset className="flex items-center gap-0.5 rounded-lg border border-zinc-200 p-1">
              <legend className="sr-only">Priority</legend>
              {PRIORITIES.map(({ value, label, active }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPriority(value)}
                  className={`rounded-md px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    priority === value
                      ? active
                      : "text-zinc-400 hover:text-zinc-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </fieldset>

            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="ml-auto rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add task
            </button>
          </div>
        </form>

        <div
          className="mb-4 flex gap-1 rounded-xl bg-zinc-100 p-1"
          role="tablist"
          aria-label="Filter tasks"
        >
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              {label}
              <span className="ml-1 text-zinc-400">({counts[key]})</span>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="flex size-12 items-center justify-center rounded-full bg-zinc-100">
                <svg
                  className="size-6 text-zinc-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="mt-3 text-sm font-medium text-zinc-500">
                {filter === "completed"
                  ? "Nothing completed yet"
                  : "All clear!"}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {filter === "active" || filter === "all"
                  ? "Add a task above to get started."
                  : "Complete some tasks to see them here."}
              </p>
            </div>
          ) : (
            filtered.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onUpdate={handleUpdate}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
