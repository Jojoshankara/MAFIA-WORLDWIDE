import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  POST_CATEGORIES,
  formatPostDate,
  postsIn,
  type PostCategory,
} from "../data/journal";
import { BRAND } from "../config/brand";
import { useStore } from "../store/useStore";

export default function Journal() {
  const [category, setCategory] = useState<PostCategory | "all">("all");
  const settings = useStore((s) => s.settings);

  useEffect(() => {
    document.title = `Journal — ${BRAND.fullName}`;
    window.scrollTo(0, 0);
  }, []);

  const posts = useMemo(() => postsIn(category), [category]);
  const [lead, ...rest] = posts;

  return (
    <div className="page-inner">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Journal</span>
      </div>

      <div className="page-head">
        <div>
          <h1 className="page-title">Journal</h1>
          <div className="page-subtitle">{settings.journalSubtitle}</div>
        </div>
      </div>

      <div className="toolbar">
        {POST_CATEGORIES.map((c) => (
          <button
            key={c.slug}
            className={`filter-key${category === c.slug ? " active" : ""}`}
            onClick={() => setCategory(c.slug)}
          >
            {c.label}
          </button>
        ))}
        <span className="toolbar-count">
          {posts.length} {posts.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {posts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-title">Nothing filed here yet</div>
          <div className="empty-sub">
            Try another section — or read everything.
          </div>
          <button className="btn-primary" style={{ width: 220 }} onClick={() => setCategory("all")}>
            Read everything
          </button>
        </div>
      ) : (
        <>
          <motion.article
            className="journal-lead"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link to={`/journal/${lead.slug}`} className="journal-lead-media">
              <span>{lead.title.split(" ")[0]}</span>
              <span className="journal-badge">{lead.category}</span>
            </Link>
            <div className="journal-lead-body">
              <div className="journal-meta">
                {formatPostDate(lead.date)} · {lead.readMinutes} min read
              </div>
              <h2 className="journal-lead-title">
                <Link to={`/journal/${lead.slug}`}>{lead.title}</Link>
              </h2>
              <p className="journal-excerpt">{lead.excerpt}</p>
              <Link to={`/journal/${lead.slug}`} className="journal-more">
                Read the story
              </Link>
            </div>
          </motion.article>

          {rest.length > 0 && (
            <div className="journal-grid">
              {rest.map((post, i) => (
                <motion.article
                  key={post.slug}
                  className="journal-card"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: Math.min(i * 0.05, 0.3),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <Link to={`/journal/${post.slug}`} className="journal-card-media">
                    <span>{post.title.split(" ")[0]}</span>
                    <span className="journal-badge">{post.category}</span>
                  </Link>
                  <div className="journal-meta">
                    {formatPostDate(post.date)} · {post.readMinutes} min
                  </div>
                  <h3 className="journal-card-title">
                    <Link to={`/journal/${post.slug}`}>{post.title}</Link>
                  </h3>
                  <p className="journal-excerpt">{post.excerpt}</p>
                </motion.article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
