"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
  DragEndEvent, DragStartEvent, DragOverlay, useDroppable
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus, LayoutDashboard, CheckSquare, Users, BarChart3, Bell, Search,
  X, Calendar, TrendingUp, Clock, AlertCircle, Zap, Sun, Moon,
  Filter, Download, Activity, GripVertical, ChevronDown, Edit2, MessageSquare, Tag
} from "lucide-react";
import confetti from "canvas-confetti";

// ─── Types ───────────────────────────────────────────────────────────────────
type Priority = "high" | "medium" | "low";
type Task = {
  id: number; title: string; priority: Priority; assignee: string;
  avatar: string; due: string; tags: string[]; description?: string;
  comments?: string[]; createdAt: string;
};
type Column = { id: string; title: string; color: string; tasks: Task[] };
type ActivityItem = { id: number; text: string; time: string; color: string };

// ─── Initial Data ─────────────────────────────────────────────────────────────
const INITIAL_COLUMNS: Column[] = [
  {
    id: "todo", title: "To Do", color: "#6b7280",
    tasks: [
      { id: 1, title: "Set up CI/CD pipeline with GitHub Actions", priority: "high", assignee: "Aqsa", avatar: "AT", due: "Jun 20", tags: ["DevOps", "Backend"], description: "Configure automated testing and deployment pipeline using GitHub Actions. Include staging and production environments.", comments: ["Need to decide on self-hosted vs GitHub-hosted runners"], createdAt: "Jun 7" },
      { id: 2, title: "Design onboarding flow wireframes", priority: "medium", assignee: "Sara", avatar: "SJ", due: "Jun 22", tags: ["Design"], description: "Create wireframes for the user onboarding experience covering signup, workspace creation, and first task.", comments: [], createdAt: "Jun 7" },
      { id: 3, title: "Write API documentation", priority: "low", assignee: "Ali", avatar: "AK", due: "Jun 25", tags: ["Docs"], description: "Document all REST API endpoints with request/response examples using OpenAPI spec.", comments: [], createdAt: "Jun 8" },
    ]
  },
  {
    id: "inprogress", title: "In Progress", color: "#f59e0b",
    tasks: [
      { id: 4, title: "Build authentication with NextAuth.js", priority: "high", assignee: "Aqsa", avatar: "AT", due: "Jun 18", tags: ["Auth", "Frontend"], description: "Implement OAuth + credentials auth with session management and protected routes.", comments: ["Using Google and GitHub providers"], createdAt: "Jun 5" },
      { id: 5, title: "Integrate Stripe payment gateway", priority: "high", assignee: "Zara", avatar: "ZB", due: "Jun 19", tags: ["Payments"], description: "Set up Stripe subscriptions with webhook handling for plan upgrades and cancellations.", comments: [], createdAt: "Jun 6" },
    ]
  },
  {
    id: "review", title: "In Review", color: "#7c3aed",
    tasks: [
      { id: 6, title: "Dashboard analytics charts", priority: "medium", assignee: "Sara", avatar: "SJ", due: "Jun 17", tags: ["Frontend", "Charts"], description: "Build recharts-based analytics dashboard with task velocity, burndown, and member activity.", comments: ["Charts look good — need mobile responsiveness"], createdAt: "Jun 4" },
    ]
  },
  {
    id: "done", title: "Done", color: "#10b981",
    tasks: [
      { id: 7, title: "PostgreSQL schema design", priority: "high", assignee: "Ali", avatar: "AK", due: "Jun 1", tags: ["Database"], description: "Design normalized schema for tasks, users, workspaces, and activity logs.", comments: ["Schema approved by team"], createdAt: "Jun 1" },
      { id: 8, title: "Project setup and folder structure", priority: "low", assignee: "Aqsa", avatar: "AT", due: "May 28", tags: ["Setup"], description: "Initialize Next.js project with TypeScript, Tailwind, ESLint, and folder conventions.", comments: [], createdAt: "May 28" },
    ]
  },
];

const PRIORITY = {
  high: { color: "#f43f5e", bg: "#f43f5e15", label: "High" },
  medium: { color: "#f59e0b", bg: "#f59e0b15", label: "Medium" },
  low: { color: "#10b981", bg: "#10b98115", label: "Low" },
};

const TEAM = [
  { name: "Aqsa Tabassum", role: "Tech Lead", avatar: "AT", color: "#f43f5e" },
  { name: "Sara Johnson", role: "Designer", avatar: "SJ", color: "#7c3aed" },
  { name: "Ali Khan", role: "Backend Dev", avatar: "AK", color: "#f59e0b" },
  { name: "Zara Butt", role: "Frontend Dev", avatar: "ZB", color: "#06b6d4" },
];

const STORAGE_KEY = "taskflow_data";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function isOverdue(due: string) {
  if (due === "TBD") return false;
  const today = new Date();
  const dueDate = new Date(`${due} 2026`);
  return dueDate < today;
}

function fireConfetti() {
  confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ["#f43f5e", "#fb7185", "#fbbf24", "#10b981"] });
}

// ─── Draggable Task Card ───────────────────────────────────────────────────────
function SortableCard({ task, colId, onDelete, onOpen }: {
  task: Task; colId: string; onDelete: () => void; onOpen: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.3 : 1 };
  const overdue = isOverdue(task.due) && colId !== "done";

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className="glass"
        style={{
          borderRadius: 12, padding: "0.875rem", cursor: "pointer",
          transition: "all 0.15s", borderColor: overdue ? "#ef444440" : `${PRIORITY[task.priority].color}20`,
          position: "relative"
        }}
        onClick={onOpen}
        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)"; (e.currentTarget as HTMLDivElement).style.borderColor = overdue ? "#ef444460" : `${PRIORITY[task.priority].color}50`; }}
        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = ""; (e.currentTarget as HTMLDivElement).style.borderColor = overdue ? "#ef444440" : `${PRIORITY[task.priority].color}20`; }}
      >
        {/* Drag handle */}
        <div
          {...attributes} {...listeners}
          onClick={e => e.stopPropagation()}
          style={{ position: "absolute", top: 8, right: 8, color: "var(--muted)", cursor: "grab", opacity: 0.4, padding: 2 }}
        >
          <GripVertical size={14} />
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, paddingRight: 20 }}>
          <p style={{ fontSize: "0.825rem", fontWeight: 500, lineHeight: 1.5, flex: 1 }}>{task.title}</p>
        </div>

        {task.tags.length > 0 && (
          <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
            {task.tags.map(tag => <span key={tag} className="tag" style={{ fontSize: "0.65rem" }}>{tag}</span>)}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", background: TEAM.find(m => m.avatar === task.avatar)?.color ?? "#6b7280", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.55rem", fontWeight: 700, color: "white" }}>{task.avatar}</div>
            <span style={{ fontSize: "0.7rem", color: overdue ? "#ef4444" : "var(--muted)", display: "flex", alignItems: "center", gap: 3, fontWeight: overdue ? 600 : 400 }}>
              <Calendar size={10} />{task.due}{overdue ? " ⚠" : ""}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {task.comments && task.comments.length > 0 && (
              <span style={{ fontSize: "0.65rem", color: "var(--muted)", display: "flex", alignItems: "center", gap: 2 }}><MessageSquare size={10} />{task.comments.length}</span>
            )}
            <span style={{ fontSize: "0.65rem", fontWeight: 600, padding: "0.15rem 0.5rem", borderRadius: 9999, background: PRIORITY[task.priority].bg, color: PRIORITY[task.priority].color }}>{PRIORITY[task.priority].label}</span>
          </div>
        </div>

        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          style={{ position: "absolute", bottom: 8, right: 8, background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer", opacity: 0, transition: "opacity 0.2s", padding: 1 }}
          className="task-delete"
        ><X size={11} /></button>
      </div>
      <style>{`.task-delete { opacity: 0 !important; } div:hover > .task-delete { opacity: 1 !important; }`}</style>
    </div>
  );
}

// ─── Droppable Column ──────────────────────────────────────────────────────────
function DroppableColumn({ col, children, isOver }: { col: Column; children: React.ReactNode; isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: col.id });
  return (
    <div ref={setNodeRef} style={{
      background: isOver ? "rgba(244,63,94,0.04)" : "rgba(15,16,25,0.6)",
      borderRadius: 16,
      border: `1px solid ${isOver ? "#f43f5e60" : "var(--border)"}`,
      overflow: "hidden", transition: "border-color 0.2s, background 0.2s"
    }}>
      {children}
    </div>
  );
}

// ─── Task Detail Modal ─────────────────────────────────────────────────────────
function TaskModal({ task, colId, onClose, onUpdate, onDelete }: {
  task: Task; colId: string;
  onClose: () => void;
  onUpdate: (updated: Task) => void;
  onDelete: () => void;
}) {
  const [t, setT] = useState(task);
  const [newComment, setNewComment] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const overdue = isOverdue(t.due) && colId !== "done";

  const save = (patch: Partial<Task>) => {
    const updated = { ...t, ...patch };
    setT(updated);
    onUpdate(updated);
  };

  const addComment = () => {
    if (!newComment.trim()) return;
    const comments = [...(t.comments ?? []), newComment.trim()];
    save({ comments });
    setNewComment("");
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }} onClick={onClose}>
      <div className="glass" style={{ width: "100%", maxWidth: 560, borderRadius: 20, padding: "1.75rem", maxHeight: "90vh", overflow: "auto", borderColor: `${PRIORITY[t.priority].color}30` }} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
          <div style={{ flex: 1, paddingRight: 16 }}>
            {editingTitle ? (
              <input value={t.title} onChange={e => setT({ ...t, title: e.target.value })}
                onBlur={() => { save({ title: t.title }); setEditingTitle(false); }}
                onKeyDown={e => { if (e.key === "Enter") { save({ title: t.title }); setEditingTitle(false); } }}
                autoFocus style={{ fontSize: "1.05rem", fontWeight: 700, background: "transparent", border: "none", borderBottom: "2px solid #f43f5e", color: "var(--text)", outline: "none", width: "100%", fontFamily: "Inter, sans-serif" }} />
            ) : (
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, lineHeight: 1.4, cursor: "text", display: "flex", alignItems: "center", gap: 6 }}
                onClick={() => setEditingTitle(true)}>
                {t.title} <Edit2 size={13} color="var(--muted)" />
              </h2>
            )}
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer" }}><X size={18} /></button>
        </div>

        {/* Meta row */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
          {/* Priority */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Priority</label>
            <select value={t.priority} onChange={e => save({ priority: e.target.value as Priority })}
              style={{ background: PRIORITY[t.priority].bg, color: PRIORITY[t.priority].color, border: `1px solid ${PRIORITY[t.priority].color}40`, borderRadius: 8, padding: "0.35rem 0.6rem", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", outline: "none", fontFamily: "Inter, sans-serif" }}>
              <option value="high">🔴 High</option>
              <option value="medium">🟡 Medium</option>
              <option value="low">🟢 Low</option>
            </select>
          </div>

          {/* Assignee */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Assignee</label>
            <select value={t.avatar} onChange={e => { const m = TEAM.find(m => m.avatar === e.target.value); if (m) save({ avatar: m.avatar, assignee: m.name }); }}
              style={{ background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: "0.35rem 0.6rem", fontSize: "0.78rem", cursor: "pointer", outline: "none", fontFamily: "Inter, sans-serif" }}>
              {TEAM.map(m => <option key={m.avatar} value={m.avatar}>{m.name}</option>)}
            </select>
          </div>

          {/* Due */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Due Date</label>
            <span style={{ fontSize: "0.78rem", padding: "0.35rem 0.6rem", borderRadius: 8, background: overdue ? "#ef444415" : "var(--surface)", color: overdue ? "#ef4444" : "var(--text)", border: `1px solid ${overdue ? "#ef444440" : "var(--border)"}`, fontWeight: overdue ? 600 : 400 }}>
              <Calendar size={11} style={{ display: "inline", marginRight: 4 }} />{t.due}{overdue ? " — Overdue" : ""}
            </span>
          </div>
        </div>

        {/* Tags */}
        <div style={{ marginBottom: "1.25rem" }}>
          <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: 4, marginBottom: 6 }}><Tag size={10} />Tags</label>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {t.tags.map(tag => (
              <span key={tag} className="tag" style={{ cursor: "pointer" }} onClick={() => save({ tags: t.tags.filter(tg => tg !== tag) })}>
                {tag} <X size={9} style={{ display: "inline", marginLeft: 2 }} />
              </span>
            ))}
          </div>
        </div>

        {/* Description */}
        <div style={{ marginBottom: "1.25rem" }}>
          <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 6 }}>Description</label>
          <textarea value={t.description ?? ""} onChange={e => save({ description: e.target.value })} rows={3} placeholder="Add a description..."
            style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--text)", padding: "0.75rem", fontSize: "0.82rem", outline: "none", resize: "vertical", fontFamily: "Inter, sans-serif", lineHeight: 1.6 }} />
        </div>

        {/* Comments */}
        <div style={{ marginBottom: "1.25rem" }}>
          <label style={{ fontSize: "0.65rem", color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: 4, marginBottom: 8 }}><MessageSquare size={10} />Comments ({t.comments?.length ?? 0})</label>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "0.75rem" }}>
            {(t.comments ?? []).map((c, i) => (
              <div key={i} style={{ background: "var(--bg)", borderRadius: 8, padding: "0.625rem 0.75rem", fontSize: "0.82rem", lineHeight: 1.5, border: "1px solid var(--border)" }}>{c}</div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addComment(); }} placeholder="Add a comment..."
              style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "0.5rem 0.75rem", fontSize: "0.82rem", outline: "none", fontFamily: "Inter, sans-serif" }} />
            <button className="btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.78rem" }} onClick={addComment}>Post</button>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "1rem", borderTop: "1px solid var(--border)" }}>
          <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>Created {t.createdAt}</span>
          <button onClick={() => { onDelete(); onClose(); }} style={{ background: "#ef444415", border: "1px solid #ef444430", color: "#ef4444", padding: "0.4rem 0.875rem", borderRadius: 8, fontSize: "0.78rem", cursor: "pointer", fontWeight: 500 }}>Delete Task</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [columns, setColumns] = useState<Column[]>(INITIAL_COLUMNS);
  const [activeTab, setActiveTab] = useState<"board" | "analytics" | "team" | "activity">("board");
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [filterPriority, setFilterPriority] = useState<Priority | "all">("all");
  const [filterAssignee, setFilterAssignee] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [modalTask, setModalTask] = useState<{ task: Task; colId: string } | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [overColId, setOverColId] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([
    { id: 1, text: "Ali Khan completed PostgreSQL schema design", time: "Jun 1", color: "#10b981" },
    { id: 2, text: "Aqsa Tabassum added Build authentication task", time: "Jun 5", color: "#f43f5e" },
    { id: 3, text: "Sara Johnson moved Dashboard analytics to In Review", time: "Jun 6", color: "#7c3aed" },
  ]);

  // Persistence
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) { const d = JSON.parse(saved); setColumns(d.columns); if (d.theme) setTheme(d.theme); }
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ columns, theme })); } catch {}
  }, [columns, theme]);

  // Theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); document.getElementById("search-input")?.focus(); }
      if (e.key === "Escape") { setModalTask(null); setAddingTo(null); setShowFilters(false); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const logActivity = (text: string, color = "#f43f5e") => {
    const now = new Date();
    const time = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    setActivity(prev => [{ id: Date.now(), text, time, color }, ...prev.slice(0, 19)]);
  };

  const filterTasks = (tasks: Task[]) => tasks.filter(t => {
    const matchSearch = !searchQ || t.title.toLowerCase().includes(searchQ.toLowerCase()) || t.tags.some(tg => tg.toLowerCase().includes(searchQ.toLowerCase()));
    const matchPriority = filterPriority === "all" || t.priority === filterPriority;
    const matchAssignee = filterAssignee === "all" || t.avatar === filterAssignee;
    return matchSearch && matchPriority && matchAssignee;
  });

  const addTask = (colId: string) => {
    if (!newTaskTitle.trim()) return;
    const task: Task = {
      id: Date.now(), title: newTaskTitle, priority: "medium",
      assignee: "Aqsa", avatar: "AT", due: "TBD", tags: [], description: "", comments: [],
      createdAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })
    };
    setColumns(prev => prev.map(c => c.id === colId ? { ...c, tasks: [...c.tasks, task] } : c));
    logActivity(`Aqsa Tabassum added "${newTaskTitle}"`, "#f43f5e");
    setNewTaskTitle(""); setAddingTo(null);
  };

  const deleteTask = (colId: string, taskId: number) => {
    const task = columns.find(c => c.id === colId)?.tasks.find(t => t.id === taskId);
    setColumns(prev => prev.map(c => c.id === colId ? { ...c, tasks: c.tasks.filter(t => t.id !== taskId) } : c));
    if (task) logActivity(`Deleted "${task.title}"`, "#ef4444");
  };

  const updateTask = (colId: string, updated: Task) => {
    setColumns(prev => prev.map(c => c.id === colId ? { ...c, tasks: c.tasks.map(t => t.id === updated.id ? updated : t) } : c));
  };

  // DnD handlers
  const handleDragStart = (e: DragStartEvent) => setActiveId(e.active.id as number);

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    setActiveId(null); setOverColId(null);
    if (!over) return;
    const activeTaskId = active.id as number;
    const overId = over.id;
    let sourceCol = columns.find(c => c.tasks.some(t => t.id === activeTaskId));
    if (!sourceCol) return;
    // Destination: column id or task id
    let destColId = columns.find(c => c.id === overId)?.id ?? columns.find(c => c.tasks.some(t => t.id === overId))?.id;
    if (!destColId) return;
    const destCol = columns.find(c => c.id === destColId)!;
    const task = sourceCol.tasks.find(t => t.id === activeTaskId)!;

    if (sourceCol.id === destColId) {
      // Reorder within same column
      const oldIdx = sourceCol.tasks.findIndex(t => t.id === activeTaskId);
      const newIdx = destCol.tasks.findIndex(t => t.id === overId);
      if (oldIdx !== newIdx && newIdx !== -1) {
        setColumns(prev => prev.map(c => c.id === sourceCol!.id ? { ...c, tasks: arrayMove(c.tasks, oldIdx, newIdx) } : c));
      }
    } else {
      // Move to different column
      const wasNotDone = sourceCol.id !== "done";
      const isNowDone = destColId === "done";
      setColumns(prev => prev.map(c => {
        if (c.id === sourceCol!.id) return { ...c, tasks: c.tasks.filter(t => t.id !== activeTaskId) };
        if (c.id === destColId) {
          const overIdx = c.tasks.findIndex(t => t.id === overId);
          const newTasks = [...c.tasks];
          newTasks.splice(overIdx >= 0 ? overIdx : newTasks.length, 0, task);
          return { ...c, tasks: newTasks };
        }
        return c;
      }));
      logActivity(`Moved "${task.title}" → ${destCol.title}`, destCol.color);
      if (wasNotDone && isNowDone) { setTimeout(fireConfetti, 100); }
    }
  };

  const handleDragOver = (e: any) => {
    const overId = e.over?.id;
    if (!overId) { setOverColId(null); return; }
    const col = columns.find(c => c.id === overId) ?? columns.find(c => c.tasks.some(t => t.id === overId));
    setOverColId(col?.id ?? null);
  };

  // Stats
  const totalTasks = columns.reduce((s, c) => s + c.tasks.length, 0);
  const doneTasks = columns.find(c => c.id === "done")?.tasks.length ?? 0;
  const progress = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const overdueTasks = columns.flatMap(c => c.id !== "done" ? c.tasks.filter(t => isOverdue(t.due)) : []).length;

  const exportData = () => {
    const data = columns.flatMap(col => col.tasks.map(t => ({ ...t, status: col.title })));
    const csv = ["Title,Status,Priority,Assignee,Due,Tags", ...data.map(t => `"${t.title}",${t.status},${t.priority},${t.assignee},${t.due},"${t.tags.join(",")}"`)]
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "taskflow-export.csv"; a.click();
  };

  const activeTask = activeId ? columns.flatMap(c => c.tasks).find(t => t.id === activeId) : null;

  const STATS = [
    { label: "Total Tasks", value: String(totalTasks), icon: CheckSquare, color: "#f43f5e", trend: "Active sprint" },
    { label: "In Progress", value: String(columns.find(c => c.id === "inprogress")?.tasks.length ?? 0), icon: Zap, color: "#f59e0b", trend: "Active now" },
    { label: "Completed", value: String(doneTasks), icon: TrendingUp, color: "#10b981", trend: `${progress}% done` },
    { label: "Overdue", value: String(overdueTasks), icon: AlertCircle, color: "#ef4444", trend: overdueTasks > 0 ? "Needs attention" : "All on track" },
  ];

  return (
    <main style={{ minHeight: "100vh", background: "var(--bg)", display: "flex" }}>

      {/* Sidebar */}
      <aside style={{ width: 220, borderRight: "1px solid var(--border)", padding: "1.25rem 0.75rem", display: "flex", flexDirection: "column", gap: "0.25rem", flexShrink: 0, background: "var(--surface)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 0.75rem", marginBottom: "1.5rem" }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#f43f5e,#fb7185)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LayoutDashboard size={14} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>TaskFlow</span>
        </div>

        {[
          { icon: LayoutDashboard, label: "Board", tab: "board" as const },
          { icon: BarChart3, label: "Analytics", tab: "analytics" as const },
          { icon: Users, label: "Team", tab: "team" as const },
          { icon: Activity, label: "Activity", tab: "activity" as const },
        ].map(({ icon: Icon, label, tab }) => (
          <button key={label} onClick={() => setActiveTab(tab)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "0.625rem 0.75rem", borderRadius: 10, background: activeTab === tab ? "#f43f5e15" : "transparent", border: "none", color: activeTab === tab ? "#fb7185" : "var(--muted)", cursor: "pointer", fontWeight: activeTab === tab ? 600 : 400, fontSize: "0.875rem", transition: "all 0.15s" }}>
            <Icon size={16} />{label}
          </button>
        ))}

        <div style={{ flex: 1 }} />

        {/* Progress */}
        <div style={{ padding: "0.875rem", borderRadius: 12, background: "#f43f5e0a", border: "1px solid #f43f5e20" }}>
          <p style={{ fontSize: "0.75rem", color: "var(--muted)", marginBottom: "0.5rem" }}>Sprint Progress</p>
          <div style={{ height: 6, background: "var(--border)", borderRadius: 999, marginBottom: "0.5rem" }}>
            <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg,#f43f5e,#fb7185)", borderRadius: 999, transition: "width 0.5s ease" }} />
          </div>
          <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "#fb7185" }}>{progress}% complete</p>
        </div>
      </aside>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <header style={{ borderBottom: "1px solid var(--border)", padding: "0.875rem 1.5rem", display: "flex", alignItems: "center", gap: "1rem", background: "var(--surface)", flexShrink: 0 }}>
          <h1 style={{ fontWeight: 700, fontSize: "1rem", flex: 1 }}>Sprint 4 · {activeTab === "board" ? "Kanban Board" : activeTab === "analytics" ? "Analytics" : activeTab === "team" ? "Team" : "Activity Log"}</h1>

          {/* Search */}
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input id="search-input" value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search… (Ctrl+K)" style={{ paddingLeft: "2rem", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "0.4rem 0.75rem 0.4rem 2rem", fontSize: "0.8rem", outline: "none", width: 190 }} />
          </div>

          {/* Filter */}
          <button onClick={() => setShowFilters(f => !f)} style={{ background: showFilters ? "#f43f5e15" : "transparent", border: `1px solid ${showFilters ? "#f43f5e40" : "var(--border)"}`, borderRadius: 8, padding: "0.375rem 0.625rem", cursor: "pointer", color: showFilters ? "#fb7185" : "var(--muted)", display: "flex", alignItems: "center", gap: 4, fontSize: "0.8rem" }}>
            <Filter size={14} /> Filters
          </button>

          {/* Export */}
          <button onClick={exportData} title="Export CSV" style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 8, padding: "0.375rem", cursor: "pointer", color: "var(--muted)" }}><Download size={16} /></button>

          {/* Theme */}
          <button onClick={() => setTheme(t => t === "dark" ? "light" : "dark")} title="Toggle theme" style={{ background: "transparent", border: "1px solid var(--border)", borderRadius: 8, padding: "0.375rem", cursor: "pointer", color: "var(--muted)" }}>
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Avatars */}
          <div style={{ display: "flex" }}>
            {TEAM.slice(0, 3).map(m => (
              <div key={m.name} title={m.name} style={{ width: 30, height: 30, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, color: "white", border: "2px solid var(--bg)", marginLeft: -4 }}>{m.avatar}</div>
            ))}
          </div>

          {/* Bell */}
          <button style={{ position: "relative", background: "transparent", border: "1px solid var(--border)", borderRadius: 8, padding: "0.375rem", cursor: "pointer", color: "var(--muted)" }}>
            <Bell size={16} />
            {overdueTasks > 0 && <span style={{ position: "absolute", top: -2, right: -2, width: 8, height: 8, borderRadius: "50%", background: "#f43f5e", border: "2px solid var(--surface)" }} />}
          </button>
        </header>

        {/* Filter bar */}
        {showFilters && (
          <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "0.75rem 1.5rem", display: "flex", gap: "1rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 600 }}>Filter by:</span>
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value as any)}
              style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "0.35rem 0.625rem", fontSize: "0.78rem", outline: "none", cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
              <option value="all">All Priorities</option>
              <option value="high">🔴 High</option>
              <option value="medium">🟡 Medium</option>
              <option value="low">🟢 Low</option>
            </select>
            <select value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}
              style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "0.35rem 0.625rem", fontSize: "0.78rem", outline: "none", cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
              <option value="all">All Members</option>
              {TEAM.map(m => <option key={m.avatar} value={m.avatar}>{m.name}</option>)}
            </select>
            {(filterPriority !== "all" || filterAssignee !== "all") && (
              <button onClick={() => { setFilterPriority("all"); setFilterAssignee("all"); }} style={{ fontSize: "0.75rem", color: "#fb7185", background: "transparent", border: "none", cursor: "pointer", textDecoration: "underline" }}>Clear filters</button>
            )}
          </div>
        )}

        <div style={{ flex: 1, overflow: "auto", padding: "1.5rem" }}>

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            {STATS.map(s => (
              <div key={s.label} className="glass" style={{ borderRadius: 14, padding: "1.1rem", borderColor: `${s.color}30` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <p style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{s.label}</p>
                  <div style={{ width: 30, height: 30, borderRadius: 8, background: `${s.color}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <s.icon size={14} color={s.color} />
                  </div>
                </div>
                <p style={{ fontSize: "1.75rem", fontWeight: 700 }}>{s.value}</p>
                <p style={{ fontSize: "0.7rem", color: s.color, marginTop: 2 }}>{s.trend}</p>
              </div>
            ))}
          </div>

          {/* ── BOARD ── */}
          {activeTab === "board" && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragOver={handleDragOver}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(255px,1fr))", gap: "1.25rem", alignItems: "start" }}>
                {columns.map(col => {
                  const filtered = filterTasks(col.tasks);
                  return (
                    <DroppableColumn key={col.id} col={col} isOver={overColId === col.id}>
                      <div style={{ padding: "0.875rem 1rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: col.color }} />
                          <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>{col.title}</span>
                          <span style={{ background: "var(--border)", color: "var(--muted)", fontSize: "0.7rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: 9999 }}>{filtered.length}</span>
                        </div>
                        <button onClick={() => setAddingTo(addingTo === col.id ? null : col.id)} style={{ background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer", padding: 2 }}><Plus size={16} /></button>
                      </div>
                      <div style={{ padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                        <SortableContext items={col.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                          {filtered.map(task => (
                            <SortableCard key={task.id} task={task} colId={col.id}
                              onDelete={() => deleteTask(col.id, task.id)}
                              onOpen={() => setModalTask({ task, colId: col.id })} />
                          ))}
                        </SortableContext>

                        {filtered.length === 0 && (
                          <div style={{ textAlign: "center", padding: "1.5rem 0", color: "var(--muted)", fontSize: "0.8rem" }}>
                            {searchQ || filterPriority !== "all" || filterAssignee !== "all" ? "No matching tasks" : "No tasks yet"}
                          </div>
                        )}

                        {addingTo === col.id ? (
                          <div style={{ background: "var(--border)", borderRadius: 10, padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            <input autoFocus value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)}
                              onKeyDown={e => { if (e.key === "Enter") addTask(col.id); if (e.key === "Escape") setAddingTo(null); }}
                              placeholder="Task name... (Enter to add)" style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", padding: "0.5rem 0.75rem", fontSize: "0.825rem", outline: "none", width: "100%", fontFamily: "Inter, sans-serif" }} />
                            <div style={{ display: "flex", gap: "0.375rem" }}>
                              <button className="btn-primary" style={{ flex: 1, padding: "0.5rem", fontSize: "0.775rem" }} onClick={() => addTask(col.id)}>Add Task</button>
                              <button className="btn-outline" style={{ padding: "0.5rem 0.75rem", fontSize: "0.775rem" }} onClick={() => setAddingTo(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => setAddingTo(col.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "0.5rem", borderRadius: 8, background: "transparent", border: "1px dashed var(--border)", color: "var(--muted)", cursor: "pointer", fontSize: "0.8rem", transition: "all 0.15s", width: "100%" }}
                            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#f43f5e40"; (e.currentTarget as HTMLButtonElement).style.color = "#fb7185"; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--muted)"; }}>
                            <Plus size={14} /> Add task
                          </button>
                        )}
                      </div>
                    </DroppableColumn>
                  );
                })}
              </div>

              <DragOverlay>
                {activeTask && (
                  <div className="glass" style={{ borderRadius: 12, padding: "0.875rem", borderColor: `${PRIORITY[activeTask.priority].color}40`, boxShadow: "0 20px 40px rgba(0,0,0,0.4)", cursor: "grabbing", transform: "rotate(2deg)" }}>
                    <p style={{ fontSize: "0.825rem", fontWeight: 500 }}>{activeTask.title}</p>
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          )}

          {/* ── ANALYTICS ── */}
          {activeTab === "analytics" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: "1.5rem" }}>
              <div className="glass" style={{ borderRadius: 16, padding: "1.5rem" }}>
                <h3 style={{ fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}><BarChart3 size={16} color="#fb7185" />Tasks by Status</h3>
                {columns.map(c => (
                  <div key={c.id} style={{ marginBottom: "0.875rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: "0.8rem" }}>
                      <span style={{ color: "var(--muted)" }}>{c.title}</span><span style={{ fontWeight: 600 }}>{c.tasks.length}</span>
                    </div>
                    <div style={{ height: 8, background: "var(--border)", borderRadius: 999 }}>
                      <div style={{ height: "100%", width: `${totalTasks ? (c.tasks.length / totalTasks) * 100 : 0}%`, background: c.color, borderRadius: 999, transition: "width 0.6s ease" }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="glass" style={{ borderRadius: 16, padding: "1.5rem" }}>
                <h3 style={{ fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}><TrendingUp size={16} color="#fb7185" />Priority Breakdown</h3>
                {(["high", "medium", "low"] as Priority[]).map(p => {
                  const count = columns.reduce((s, c) => s + c.tasks.filter(t => t.priority === p).length, 0);
                  return (
                    <div key={p} style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.875rem" }}>
                      <span style={{ width: 56, fontSize: "0.75rem", fontWeight: 600, color: PRIORITY[p].color, textTransform: "capitalize" }}>{p}</span>
                      <div style={{ flex: 1, height: 8, background: "var(--border)", borderRadius: 999 }}>
                        <div style={{ height: "100%", width: `${totalTasks ? (count / totalTasks) * 100 : 0}%`, background: PRIORITY[p].color, borderRadius: 999 }} />
                      </div>
                      <span style={{ fontSize: "0.8rem", fontWeight: 600, minWidth: 20 }}>{count}</span>
                    </div>
                  );
                })}
              </div>

              <div className="glass" style={{ borderRadius: 16, padding: "1.5rem" }}>
                <h3 style={{ fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}><Clock size={16} color="#fb7185" />Upcoming Deadlines</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {columns.flatMap(c => c.tasks).filter(t => t.due !== "TBD").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5).map(t => {
                    const over = isOverdue(t.due) && !columns.find(c => c.id === "done")?.tasks.some(dt => dt.id === t.id);
                    return (
                      <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.625rem", borderRadius: 10, background: over ? "#ef444408" : "var(--bg)", border: `1px solid ${over ? "#ef444430" : "transparent"}` }}>
                        <div style={{ width: 24, height: 24, borderRadius: "50%", background: TEAM.find(m => m.avatar === t.avatar)?.color ?? "#6b7280", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.55rem", fontWeight: 700, color: "white", flexShrink: 0 }}>{t.avatar}</div>
                        <p style={{ fontSize: "0.8rem", flex: 1 }}>{t.title}</p>
                        <span style={{ fontSize: "0.7rem", color: over ? "#ef4444" : "#fb7185", fontFamily: "JetBrains Mono, monospace", flexShrink: 0, fontWeight: over ? 700 : 400 }}>{t.due}{over ? " ⚠" : ""}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Member workload */}
              <div className="glass" style={{ borderRadius: 16, padding: "1.5rem" }}>
                <h3 style={{ fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}><Users size={16} color="#fb7185" />Member Workload</h3>
                {TEAM.map(m => {
                  const active = columns.filter(c => c.id !== "done").reduce((s, c) => s + c.tasks.filter(t => t.avatar === m.avatar).length, 0);
                  const done = columns.find(c => c.id === "done")?.tasks.filter(t => t.avatar === m.avatar).length ?? 0;
                  const total = active + done;
                  return (
                    <div key={m.avatar} style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "0.875rem" }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.6rem", fontWeight: 700, color: "white", flexShrink: 0 }}>{m.avatar}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", marginBottom: 4 }}>
                          <span style={{ fontWeight: 500 }}>{m.name}</span>
                          <span style={{ color: "var(--muted)" }}>{done}/{total}</span>
                        </div>
                        <div style={{ height: 6, background: "var(--border)", borderRadius: 999 }}>
                          <div style={{ height: "100%", width: `${total ? (done / total) * 100 : 0}%`, background: m.color, borderRadius: 999 }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── TEAM ── */}
          {activeTab === "team" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: "1.25rem" }}>
              {TEAM.map(m => (
                <div key={m.name} className="glass" style={{ borderRadius: 16, padding: "1.5rem", transition: "all 0.2s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = `${m.color}40`; (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLDivElement).style.transform = ""; }}>
                  <div style={{ width: 52, height: 52, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem", fontWeight: 700, color: "white", margin: "0 auto 1rem" }}>{m.avatar}</div>
                  <p style={{ fontWeight: 700, textAlign: "center", fontSize: "0.95rem" }}>{m.name}</p>
                  <p style={{ color: "var(--muted)", fontSize: "0.8rem", textAlign: "center", marginBottom: "1rem" }}>{m.role}</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                    <div style={{ textAlign: "center", padding: "0.625rem", background: "var(--bg)", borderRadius: 10 }}>
                      <p style={{ fontWeight: 700, fontSize: "1.25rem", color: m.color }}>{columns.filter(c => c.id !== "done").reduce((s, c) => s + c.tasks.filter(t => t.avatar === m.avatar).length, 0)}</p>
                      <p style={{ fontSize: "0.7rem", color: "var(--muted)" }}>Active</p>
                    </div>
                    <div style={{ textAlign: "center", padding: "0.625rem", background: "var(--bg)", borderRadius: 10 }}>
                      <p style={{ fontWeight: 700, fontSize: "1.25rem", color: "#10b981" }}>{columns.find(c => c.id === "done")?.tasks.filter(t => t.avatar === m.avatar).length ?? 0}</p>
                      <p style={{ fontSize: "0.7rem", color: "var(--muted)" }}>Done</p>
                    </div>
                  </div>
                </div>
              ))}
              <div className="glass" style={{ borderRadius: 16, padding: "1.5rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.75rem", cursor: "pointer", border: "1px dashed var(--border)", transition: "all 0.2s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "#f43f5e40"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)"; }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#f43f5e15", border: "2px dashed #f43f5e40", display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={20} color="#fb7185" /></div>
                <p style={{ fontWeight: 600, color: "#fb7185", fontSize: "0.875rem" }}>Invite Member</p>
                <p style={{ color: "var(--muted)", fontSize: "0.75rem", textAlign: "center" }}>Add a teammate to collaborate</p>
              </div>
            </div>
          )}

          {/* ── ACTIVITY ── */}
          {activeTab === "activity" && (
            <div className="glass" style={{ borderRadius: 16, padding: "1.5rem", maxWidth: 600 }}>
              <h3 style={{ fontWeight: 600, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}><Activity size={16} color="#fb7185" />Activity Log</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {activity.map((a, i) => (
                  <div key={a.id} style={{ display: "flex", gap: "0.875rem", paddingBottom: "1rem", position: "relative" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: a.color, flexShrink: 0, marginTop: 3 }} />
                      {i < activity.length - 1 && <div style={{ width: 1, flex: 1, background: "var(--border)", marginTop: 4 }} />}
                    </div>
                    <div>
                      <p style={{ fontSize: "0.82rem", lineHeight: 1.5 }}>{a.text}</p>
                      <p style={{ fontSize: "0.7rem", color: "var(--muted)", marginTop: 2 }}>{a.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Task Modal */}
      {modalTask && (
        <TaskModal
          task={modalTask.task}
          colId={modalTask.colId}
          onClose={() => setModalTask(null)}
          onUpdate={updated => { updateTask(modalTask.colId, updated); setModalTask({ ...modalTask, task: updated }); }}
          onDelete={() => deleteTask(modalTask.colId, modalTask.task.id)}
        />
      )}
    </main>
  );
}
