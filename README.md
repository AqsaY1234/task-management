# TaskFlow — Task Management SaaS

A production-ready Kanban board built with Next.js 15, TypeScript, and Tailwind CSS.

## ✨ Features

- **Drag & Drop** — Move tasks across columns with smooth animations (@dnd-kit)
- **Task Detail Modal** — Click any task to edit title, description, priority, assignee, comments
- **Dark / Light Mode** — One-click theme toggle, persists across sessions
- **Filters** — Filter by priority and assignee
- **Search** — Live search with Ctrl+K shortcut
- **Local Storage** — All changes saved automatically
- **Due Date Warnings** — Overdue tasks highlighted in red
- **Confetti** — Celebration animation when a task moves to Done ✅
- **Activity Log** — Track every action in the Activity tab
- **Export CSV** — Download all tasks as a spreadsheet
- **Keyboard Shortcuts** — Ctrl+K (search), Escape (close modals)
- **Analytics** — Status breakdown, priority chart, deadlines, member workload
- **Team View** — Member cards with active/completed task counts

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📦 Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Or push to GitHub and import at [vercel.com/new](https://vercel.com/new) — no environment variables needed.

## 🛠 Tech Stack

- **Frontend:** Next.js 15, TypeScript, Tailwind CSS
- **Drag & Drop:** @dnd-kit/core + @dnd-kit/sortable
- **Animations:** canvas-confetti
- **Icons:** lucide-react
- **Persistence:** localStorage

---
Built by **Aqsa Tabassum** — Full Stack Developer
