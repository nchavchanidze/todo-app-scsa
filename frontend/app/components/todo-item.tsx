"use client";

import { useEffect, useRef, useState } from "react";
import type { Priority, Todo } from "../lib/api";

export type { Priority, Todo };

interface TodoItemProps {
  todo: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, title: string) => void;
}

const PRIORITY_STYLES: Record<
  Priority,
  { badge: string; dot: string; label: string }
> = {
  high: {
    badge: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
    label: "High",
  },
  medium: {
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
    label: "Medium",
  },
  low: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    label: "Low",
  },
};

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isOverdue(dueDate: string | null, completed: boolean): boolean {
  if (completed || !dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = dueDate.split("-").map(Number);
  return new Date(year, month - 1, day) < today;
}

export function TodoItem({
  todo,
  onToggle,
  onDelete,
  onUpdate,
}: TodoItemProps) {
  const p = PRIORITY_STYLES[todo.priority];
  const overdue = isOverdue(todo.dueDate, todo.completed);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(todo.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function startEdit() {
    if (todo.completed) return;
    setEditValue(todo.title);
    setEditing(true);
  }

  function commitEdit() {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== todo.title) onUpdate(todo.id, trimmed);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") commitEdit();
    if (e.key === "Escape") setEditing(false);
  }

  return (
    <div
      className={`group flex items-start gap-3 rounded-xl border px-4 py-3.5 transition-all ${
        todo.completed
          ? "border-zinc-100 bg-zinc-50"
          : "border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-sm"
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(todo.id)}
        aria-label={todo.completed ? "Mark incomplete" : "Mark complete"}
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          todo.completed
            ? "border-zinc-400 bg-zinc-400"
            : "border-zinc-300 hover:border-zinc-500"
        }`}
      >
        {todo.completed && (
          <svg
            className="size-3 text-white"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={3}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
        )}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm font-medium leading-5 text-zinc-900 outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={startEdit}
            disabled={todo.completed}
            className={`w-full text-left text-sm font-medium leading-5 disabled:cursor-default ${
              todo.completed
                ? "text-zinc-400 line-through decoration-zinc-300"
                : "cursor-text text-zinc-900"
            }`}
          >
            {todo.title}
          </button>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${p.badge}`}
          >
            <span className={`size-1.5 rounded-full ${p.dot}`} />
            {p.label}
          </span>
          {todo.dueDate && (
            <span
              className={`flex items-center gap-1 text-xs ${
                overdue ? "font-medium text-red-600" : "text-zinc-400"
              }`}
            >
              <svg
                className="size-3.5 shrink-0"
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
              {overdue ? "Overdue · " : ""}
              {formatDate(todo.dueDate)}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDelete(todo.id)}
        aria-label="Delete task"
        className="mt-0.5 shrink-0 text-zinc-300 opacity-0 transition-all hover:text-red-400 group-hover:opacity-100"
      >
        <svg
          className="size-4"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}
