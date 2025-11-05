
import React from "react";
import { Routes, Route, NavLink, Outlet } from "react-router-dom";
import Dashboard from "./components/Dashboard.jsx";
import BookDetail from "./components/BookDetail.jsx";
import "./App.css";

export default function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1 className="brand">Lib Dashboard</h1>
        <nav className="nav">
          <NavLink to="/" end className="navlink">Dashboard</NavLink>
        </nav>
      </aside>

      <main className="main">
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="/book/:workId" element={<BookDetail />} />
            <Route path="*" element={<div style={{ padding: 16 }}>Not found.</div>} />
          </Route>
        </Routes>
      </main>
    </div>
  );
}

function Layout() {
  // Shared header remains visible on all routes (dashboard + detail)
  return (
    <div>
      <header className="header">
        <div className="title">Open Library — Reading Log</div>
        <div className="subtitle">Part 2 • Routing + Detail + Charts</div>
      </header>
      <Outlet />
    </div>
  );
}

