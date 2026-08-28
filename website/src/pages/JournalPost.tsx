import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { POSTS, findPost, formatPostDate } from "../data/journal";
import { BRAND, SOCIALS } from "../config/brand";
import { useStore } from "../store/useStore";
import ProductCard from "../components/ProductCard";

export default function JournalPost() {
  const { slug = "" } = useParams();
  const post = findPost(slug);
  const catalog = useStore((s) => s.catalog);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (post) document.title = `${post.title} — ${BRAND.fullName}`;
  }, [post]);

  const featured = useMemo(
    () =>
      post
        ? post.featured
            .map((s) => catalog.find((p) => p.slug === s))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
        : [],
    [post, catalog]
  );

  const more = useMemo(
    () => POSTS.filter((p) => p.slug !== slug).slice(0, 3),
    [slug]
  );

  if (!post) {
    return (
      <div className="page-inner">
        <div className="empty-state">
          <div className="empty-title">Story not found</div>
          <div className="empty-sub">That entry may have been filed elsewhere.</div>
          <Link
            to="/journal"
            className="btn-primary"
            style={{ width: 220, lineHeight: "48px", textAlign: "center" }}
          >
            Back to journal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-inner">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/journal">Journal</Link>
        <span>/</span>
        <span>{post.category}</span>
      </div>

      <motion.article
        className="article"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <header className="article-head">
          <div className="journal-meta">
            {post.category} · {formatPostDate(post.date)} · {post.readMinutes} min read
          </div>
          <h1 className="article-title">{post.title}</h1>
          <p className="article-standfirst">{post.excerpt}</p>
        </header>

        <div className="article-hero">
          <span>{post.title.split(" ")[0]}</span>
        </div>

        <div className="article-body">
          {post.body.map((block, i) =>
            block.startsWith("## ") ? (
              <h2 key={i}>{block.replace("## ", "")}</h2>
            ) : (
              <p key={i}>{block}</p>
            )
          )}
        </div>

        <footer className="article-foot">
          <span className="journal-meta">Share this</span>
          <div className="share-row" style={{ marginTop: 12 }}>
            <a
              className="share-btn"
              href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                post.title
              )}&url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noreferrer"
            >
              Post on X
            </a>
            {SOCIALS.filter((s) => s.label === "Instagram").map((s) => (
              <a
                key={s.label}
                className="share-btn"
                href={s.href}
                target="_blank"
                rel="noreferrer"
              >
                {s.handle}
              </a>
            ))}
          </div>
        </footer>
      </motion.article>

      {featured.length > 0 && (
        <>
          <h2 className="section-heading">Featured in this story</h2>
          <div className="product-grid">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </>
      )}

      <h2 className="section-heading">Keep reading</h2>
      <div className="journal-grid">
        {more.map((p) => (
          <article key={p.slug} className="journal-card">
            <Link to={`/journal/${p.slug}`} className="journal-card-media">
              <span>{p.title.split(" ")[0]}</span>
              <span className="journal-badge">{p.category}</span>
            </Link>
            <div className="journal-meta">{formatPostDate(p.date)}</div>
            <h3 className="journal-card-title">
              <Link to={`/journal/${p.slug}`}>{p.title}</Link>
            </h3>
          </article>
        ))}
      </div>
    </div>
  );
}
