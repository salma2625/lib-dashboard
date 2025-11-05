// src/components/BookDetail.jsx
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

export default function BookDetail() {
  const { workId } = useParams(); // e.g., OL8479867W
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let dead = false;
    const load = async () => {
      setLoading(true); setErr("");
      try {
        const res = await fetch(`https://openlibrary.org/works/${workId}.json`);
        if (!res.ok) throw new Error(`status ${res.status}`);
        const json = await res.json();
        if (!dead) setData(json);
      } catch (e) {
        if (!dead) setErr("Could not load work details.");
      } finally { if (!dead) setLoading(false); }
    };
    load(); return () => { dead = true; };
  }, [workId]);

  const cover = data?.covers?.length
    ? `https://covers.openlibrary.org/b/id/${data.covers[0]}-L.jpg`
    : null;

  const title = data?.title || "(untitled)";
  const description =
    typeof data?.description === "string"
      ? data.description
      : data?.description?.value || "(no description)";
  const subjects = Array.isArray(data?.subjects) ? data.subjects.slice(0, 12) : [];
  const excerpts = Array.isArray(data?.excerpts) ? data.excerpts : [];

  return (
    <div className="detail container">
      <Link to="/" className="backlink">← Back to dashboard</Link>

      {loading && <div className="loading">Loading…</div>}
      {err && <div className="error">{err}</div>}

      {data && (
        <div className="detail-grid">
          <div className="detail-cover">
            {cover ? <img src={cover} alt="" /> : <div className="no-cover big">No cover</div>}
          </div>
          <div className="detail-main">
            <h2 className="detail-title">{title}</h2>
            <div className="detail-line">
              <span className="muted">Work ID:</span> {workId}
            </div>
            {data.first_publish_date && (
              <div className="detail-line">
                <span className="muted">First publish date:</span> {data.first_publish_date}
              </div>
            )}
            <div className="detail-section">
              <h3>Description</h3>
              <p className="desc">{description}</p>
            </div>

            {!!subjects.length && (
              <div className="detail-section">
                <h3>Subjects</h3>
                <div className="chips">
                  {subjects.map((s, i) => <span key={i} className="chip">{s}</span>)}
                </div>
              </div>
            )}

            {!!excerpts.length && (
              <div className="detail-section">
                <h3>Excerpts</h3>
                <ul className="excerpts">
                  {excerpts.slice(0,3).map((ex,i)=>(
                    <li key={i}><em>{ex?.comment || "—"}</em><br/>{ex?.excerpt}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="detail-links">
              <a
                className="book-link"
                href={`https://openlibrary.org/works/${workId}`}
                target="_blank" rel="noreferrer"
              >
                View on Open Library
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
