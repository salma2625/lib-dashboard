import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

function median(nums) {
  if (!nums.length) return null;
  const arr = [...nums].sort((a, b) => a - b);
  const m = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[m] : Math.round((arr[m - 1] + arr[m]) / 2);
}
function mode(arr) {
  const f = new Map();
  arr.forEach(a => a && f.set(a, (f.get(a) || 0) + 1));
  let best=null, cnt=0; for (const [k,v] of f) if (v>cnt){best=k;cnt=v;}
  return best;
}
function byDecade(years) {
  const m = new Map();
  years.forEach(y => { if(!y) return; const d = Math.floor(y/10)*10; m.set(d,(m.get(d)||0)+1); });
  return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(([dec,count])=>({decade:`${dec}s`, count}));
}
function topAuthors(books, k=6) {
  const m = new Map();
  books.forEach(b => (b.authors||[]).forEach(a => m.set(a,(m.get(a)||0)+1)));
  const arr = [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([name, value])=>({name, value}));
  return arr.length ? arr : [{name:"(none)", value:1}];
}

export default function Dashboard() {
  // Controls
  const [username, setUsername] = useState("mekBot");
  const [shelf, setShelf] = useState("currently-reading"); // want-to-read | already-read
  const [query, setQuery] = useState("");
  const [decade, setDecade] = useState("all");

  // Data
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");

  const buildEndpoint = (name, which) => {
    const b = "https://openlibrary.org/people";
    const map = {
      "currently-reading": `${b}/${encodeURIComponent(name)}/books/currently-reading.json`,
      "want-to-read": `${b}/${encodeURIComponent(name)}/books/want-to-read.json`,
      "already-read": `${b}/${encodeURIComponent(name)}/books/already-read.json`,
    };
    return map[which];
  };

  useEffect(() => {
    let dead = false;
    const load = async () => {
      const n = username.trim();
      if (!n) { setEntries([]); setErrorText(""); return; }
      setLoading(true); setErrorText("");
      try {
        const res = await fetch(buildEndpoint(n, shelf));
        if (!res.ok) throw new Error(`bad status ${res.status}`);
        const json = await res.json();
        if (!dead) setEntries(Array.isArray(json?.reading_log_entries) ? json.reading_log_entries : []);
      } catch {
        if (!dead) { setEntries([]); setErrorText("Could not fetch reading log. Check the username/shelf and try again."); }
      } finally { if (!dead) setLoading(false); }
    };
    load(); return () => { dead = true; };
  }, [username, shelf]);

  const books = useMemo(() => {
    return entries.map(e => {
      const w = e.work || {};
      const title = w.title || "Untitled";
      const authors = Array.isArray(w.author_names) ? w.author_names : [];
      const firstYear = Number(w.first_publish_year) || null;
      const workKey = w.key || "";               // "/works/OL8479867W"
      const workId = workKey.split("/").pop();    // "OL8479867W"
      const cover = w.cover_id ? `https://covers.openlibrary.org/b/id/${w.cover_id}-M.jpg` : null;
      const loggedDate = e.logged_date || null;
      return { title, authors, firstYear, workKey, workId, cover, loggedDate };
    });
  }, [entries]);

  const decadeOptions = useMemo(() => {
    const years = books.map(b=>b.firstYear).filter(Boolean);
    const decs = new Set(years.map(y => Math.floor(y/10)*10));
    return ["all", ...[...decs].sort((a,b)=>a-b).map(String)];
  }, [books]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter(b => {
      const matchesQuery = !q || b.title.toLowerCase().includes(q) || (b.authors||[]).some(a=>a.toLowerCase().includes(q));
      const matchesDecade = decade === "all" ? true : (b.firstYear ? Math.floor(b.firstYear/10)*10 === Number(decade) : false);
      return matchesQuery && matchesDecade;
    });
  }, [books, query, decade]);

  const stats = useMemo(() => {
    const total = books.length;
    const uniqueAuthors = new Set(books.flatMap(b=>b.authors||[])).size;
    const years = books.map(b=>b.firstYear).filter(Boolean);
    const medYear = median(years);
    const commonAuthor = mode(books.flatMap(b=>b.authors||[]));
    const decRange = years.length
      ? `${Math.floor(Math.min(...years)/10)*10}s–${Math.floor(Math.max(...years)/10)*10}s`
      : "—";
    return { total, uniqueAuthors, medYear, commonAuthor, decRange };
  }, [books]);

  // Chart data
  const decadeData = useMemo(() => byDecade(books.map(b=>b.firstYear).filter(Boolean)), [books]);
  const authorData = useMemo(() => topAuthors(books, 6), [books]);

  return (
    <div className="container">
      {/* Controls */}
      <section className="controls">
        <label className="control">
          <div className="label">Open Library Username</div>
          <input className="input" value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g., mekBot" />
        </label>
        <label className="control">
          <div className="label">Shelf</div>
          <select className="select" value={shelf} onChange={e=>setShelf(e.target.value)}>
            <option value="currently-reading">Currently Reading</option>
            <option value="want-to-read">Want to Read</option>
            <option value="already-read">Already Read</option>
          </select>
        </label>
        <label className="control control-wide">
          <div className="label">Search (title or author)</div>
          <input className="input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Type to filter…" />
        </label>
        <label className="control control-wide">
          <div className="label">Decade Filter</div>
          <select className="select" value={decade} onChange={e=>setDecade(e.target.value)}>
            {decadeOptions.map(opt=> <option key={opt} value={opt}>{opt==="all"?"All":`${opt}s`}</option>)}
          </select>
        </label>
      </section>

      {/* Stats */}
      <section className="stats">
        <Stat label="Total Books" value={stats.total} />
        <Stat label="Unique Authors" value={stats.uniqueAuthors} />
        <Stat label="Median First Pub." value={stats.medYear ?? "—"} />
        <Stat label="Most Common Author" value={stats.commonAuthor ?? "—"} />
        <Stat label="Decade Range" value={stats.decRange} />
      </section>

      {/* Charts */}
      <section className="charts">
        <div className="chart-card">
          <div className="chart-title">Books by Decade</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={decadeData}>
              <XAxis dataKey="decade" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-title">Top Authors</div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={authorData} dataKey="value" nameKey="name" outerRadius={90} label>
                {authorData.map((_, i) => <Cell key={i} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Data states */}
      {loading && <div className="loading">Loading…</div>}
      {errorText && <div className="error">{errorText}</div>}

      {/* List (each item links to detail) */}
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
                  <Link to={`/book/${b.workId}`} className="row-link" title="View details">
                    <div className="cover">
                      {b.cover ? <img src={b.cover} alt="" loading="lazy" /> : <span className="no-cover">No cover</span>}
                    </div>
                    <div className="details">
                      <div className="book-title">{b.title}</div>
                      <div className="authors">{(b.authors && b.authors.length) ? b.authors.join(", ") : "Unknown author"}</div>
                      {b.loggedDate && <div className="logged">Logged: {b.loggedDate}</div>}
                    </div>
                    <div className="right year">{b.firstYear ?? "—"}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="hint">
        Routing uses BrowserRouter/Routes/Route/Link and useParams (Week 7). :contentReference[oaicite:0]{index=0}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
