// src/App.jsx
import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

/**
 * WEB102 – Week 6: Project 5 (Part 1)
 * Open Library "My Books" API dashboard (no Tailwind)
 * Endpoints used (explicit):
 * - https://openlibrary.org/people/<username>/books/currently-reading.json
 * - https://openlibrary.org/people/<username>/books/want-to-read.json
 * - https://openlibrary.org/people/<username>/books/already-read.json
 */

function median(nums) {
  if (!nums.length) return null;
  const arr = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 === 0 ? Math.round((arr[mid - 1] + arr[mid]) / 2) : arr[mid];
}

function mode(arr) {
  if (!arr.length) return null;
  const freq = new Map();
  for (const x of arr) {
    if (!x) continue;
    freq.set(x, (freq.get(x) || 0) + 1);
  }
  let best = null, count = 0;
  for (const [k, v] of freq.entries()) {
    if (v > count) { best = k; count = v; }
  }
  return best;
}

function byDecade(years) {
  const map = new Map();
  years.forEach((y) => {
    if (!y) return;
    const d = Math.floor(y / 10) * 10;
    map.set(d, (map.get(d) || 0) + 1);
  });
  return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
}

export default function App() {
  // Controls
  const [username, setUsername] = useState("mekBot");
  const [shelf, setShelf] = useState("currently-reading"); // "want-to-read" | "already-read"
  const [query, setQuery] = useState("");
  const [decade, setDecade] = useState("all");

  // Data state
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");

  // Build explicit endpoints from username + shelf
  const buildEndpoint = (name, which) => {
    const base = "https://openlibrary.org/people";
    const map = {
      "currently-reading": `${base}/${encodeURIComponent(name)}/books/currently-reading.json`,
      "want-to-read": `${base}/${encodeURIComponent(name)}/books/want-to-read.json`,
      "already-read": `${base}/${encodeURIComponent(name)}/books/already-read.json`,
    };
    return map[which];
  };

  // Fetch when username/shelf change (NOT when search changes)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const name = username.trim();

      // Guard: if username empty, don't fetch and don't show an error
      if (!name) {
        setEntries([]);
        setErrorText("");
        return;
      }

      setLoading(true);
      setErrorText("");

      try {
        const url = buildEndpoint(name, shelf);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const json = await res.json();

        if (!cancelled) {
          const list = Array.isArray(json?.reading_log_entries)
            ? json.reading_log_entries
            : [];
          setEntries(list);
        }
      } catch (err) {
        if (!cancelled) {
          setEntries([]);
          // Friendly message, not triggered by typing in search bar anymore
          setErrorText("Could not fetch reading log. Check the username/shelf and try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [username, shelf]); // <-- NOT dependent on query/decade

  // Normalize entries
  const books = useMemo(() => {
    return entries.map((e) => {
      const w = e.work || {};
      const title = w.title || "Untitled";
      const authors = Array.isArray(w.author_names) ? w.author_names : [];
      const firstYear = Number(w.first_publish_year) || null;
      const workKey = w.key || "";
      const coverId = w.cover_id;
      const cover = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
      const loggedDate = e.logged_date || null;
      return { title, authors, firstYear, workKey, cover, loggedDate };
    });
  }, [entries]);

  // Decade options
  const decadeOptions = useMemo(() => {
    const years = books.map((b) => b.firstYear).filter(Boolean);
    const grouped = byDecade(years);
    return ["all", ...grouped.map(([d]) => String(d))];
  }, [books]);

  // Apply search + decade filter (purely client-side, no fetching)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      const matchesQuery =
        q.length === 0 ||
        b.title.toLowerCase().includes(q) ||
        (b.authors || []).some((a) => a.toLowerCase().includes(q));

      const matchesDecade =
        decade === "all"
          ? true
          : b.firstYear
          ? Math.floor(b.firstYear / 10) * 10 === Number(decade)
          : false;

      return matchesQuery && matchesDecade;
    });
  }, [books, query, decade]);

 
  const stats = useMemo(() => {
    const total = books.length;
    const uniqueAuthors = new Set(books.flatMap((b) => b.authors || [])).size;
    const years = books.map((b) => b.firstYear).filter(Boolean);
    const medYear = median(years);
    const commonAuthor = mode(books.flatMap((b) => b.authors || []));
    const decades = byDecade(years);
    const decadeRange = decades.length ? `${decades[0][0]}s–${decades[decades.length - 1][0]}s` : "—";
    return { total, uniqueAuthors, medYear, commonAuthor, decadeRange };
  }, [books]);

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <div className="title">Open Library — Reading Log Dashboard</div>
          <div className="subtitle"></div>
        </header>

       
        <section className="controls">
          <label className="control">
            <div className="label">Open Library Username</div>
            <input
              type="text"
              className="input"
              placeholder="e.g., mekBot"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="control">
            <div className="label">Shelf</div>
            <select
              className="select"
              value={shelf}
              onChange={(e) => setShelf(e.target.value)}
            >
              <option value="currently-reading">Currently Reading</option>
              <option value="want-to-read">Want to Read</option>
              <option value="already-read">Already Read</option>
            </select>
          </label>

          <label className="control control-wide">
            <div className="label">Search (title or author)</div>
            <input
              type="text"
              className="input"
              placeholder="Type to filter…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <label className="control control-wide">
            <div className="label">Decade Filter</div>
            <select
              className="select"
              value={decade}
              onChange={(e) => setDecade(e.target.value)}
            >
              {decadeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "all" ? "All" : `${opt}s`}
                </option>
              ))}
            </select>
          </label>
        </section>

       
        <section className="stats">
          <StatCard label="Total Books" value={stats.total} />
          <StatCard label="Unique Authors" value={stats.uniqueAuthors} />
          <StatCard label="Median First Pub." value={stats.medYear ?? "—"} />
          <StatCard label="Most Common Author" value={stats.commonAuthor ?? "—"} />
          <StatCard label="Decade Range" value={stats.decadeRange} />
        </section>

        
        {loading && <div className="loading">Loading…</div>}
        {errorText && <div className="error">{errorText}</div>}

       
        {!loading && (
          <section className="list">
            <div className="list-head">
              <div>Cover</div>
              <div>Title & Author</div>
              <div className="right">Year</div>
            </div>

            {filtered.length === 0 ? (
              <div className="list-empty">No matches.</div>
            ) : (
              <ul className="items">
                {filtered.map((b, i) => (
                  <li key={`${b.workKey}-${i}`} className="item">
                    <div className="cover">
                      {b.cover ? (
                        <img
                          src={b.cover}
                          alt={`Cover for ${b.title}`}
                          loading="lazy"
                        />
                      ) : (
                        <span className="no-cover">No cover</span>
                      )}
                    </div>

                    <div className="details">
                      {b.workKey ? (
                        <a
                          href={`https://openlibrary.org${b.workKey}`}
                          target="_blank"
                          rel="noreferrer"
                          className="book-link"
                          title={b.title}
                        >
                          {b.title}
                        </a>
                      ) : (
                        <span className="book-title">{b.title}</span>
                      )}
                      <div className="authors">
                        {(b.authors && b.authors.length > 0)
                          ? b.authors.join(", ")
                          : "Unknown author"}
                      </div>
                      {b.loggedDate && (
                        <div className="logged">Logged: {b.loggedDate}</div>
                      )}
                    </div>

                    <div className="right year">
                      {b.firstYear ?? "—"}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <div className="hint">
          Tip: Try your own Open Library username, or test with <code>mekBot</code>.
          Switch shelves and decade to see stats & list update.
        </div>

        <footer className="footer">
          
        </footer>
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

