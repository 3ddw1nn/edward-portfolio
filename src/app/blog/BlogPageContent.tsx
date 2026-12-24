"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Heart, MessageCircle, Search, X } from "lucide-react";
import type { PostMeta } from "@/lib/blog";
import type { PostEngagement } from "@/lib/engagement";

import { formatPostDate, formatPostDateTime } from "@/lib/format-date";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pagination } from "@/components/ui/Pagination";

const BLOG_PAGE_SIZE = 10;

function matchesQuery(p: PostMeta, qLower: string): boolean {
  if (!qLower) return true;
  if (p.title.toLowerCase().includes(qLower)) return true;
  return p.tags.some((tag) => tag.toLowerCase().includes(qLower));
}

/** Mutates the URL without navigating, so no server refetch / animation replay. */
function syncUrl(query: string, page: number, sort: SortKey) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (page > 1) params.set("page", String(page));
  if (sort !== "recent") params.set("sort", sort);
  const qs = params.toString();
  const next = qs ? `/blog?${qs}` : "/blog";
  window.history.replaceState(window.history.state, "", next);
}

type SortKey = "recent" | "popular";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "recent", label: "Most recent" },
  { value: "popular", label: "Most popular" },
];

function isSortKey(v: string | null | undefined): v is SortKey {
  return v === "recent" || v === "popular";
}

export function BlogPageContent({
  posts: allPosts,
  engagement,
  initialQuery,
  initialPage,
  initialSort,
}: {
  posts: PostMeta[];
  engagement: Record<string, PostEngagement>;
  initialQuery: string;
  initialPage: number;
  initialSort: SortKey;
}) {
  // `query` is the committed search (drives filtering); `draft` is what's in the input.
  // Typing updates both immediately so filtering feels live.
  const [query, setQuery] = useState(initialQuery);
  const [draft, setDraft] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [sort, setSort] = useState<SortKey>(initialSort);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const base = qLower ? allPosts.filter((p) => matchesQuery(p, qLower)) : allPosts;

    if (sort === "popular") {
      // Rank by combined engagement; keep the updated_at order (which is already
      // how `allPosts` arrives from the server) as a stable tiebreaker.
      const indexOf = new Map(allPosts.map((p, i) => [p.slug, i]));
      return [...base].sort((a, b) => {
        const ea = engagement[a.slug] ?? { commentCount: 0, likeCount: 0, liked: false };
        const eb = engagement[b.slug] ?? { commentCount: 0, likeCount: 0, liked: false };
        const scoreA = ea.likeCount + ea.commentCount;
        const scoreB = eb.likeCount + eb.commentCount;
        if (scoreA !== scoreB) return scoreB - scoreA;
        return (indexOf.get(a.slug) ?? 0) - (indexOf.get(b.slug) ?? 0);
      });
    }
    return base;
  }, [allPosts, engagement, query, sort]);

  const totalFiltered = filtered.length;
  const pageCount = Math.max(1, Math.ceil(totalFiltered / BLOG_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * BLOG_PAGE_SIZE;
  const pagePosts = filtered.slice(start, start + BLOG_PAGE_SIZE);

  // Keep the URL in sync whenever the committed query, page, or sort changes.
  useEffect(() => {
    syncUrl(query, safePage, sort);
  }, [query, safePage, sort]);

  const commitSearch = useCallback((nextQuery: string) => {
    setQuery(nextQuery);
    setPage(1);
  }, []);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    commitSearch(draft.trim());
  }

  function handleClearInput() {
    setDraft("");
    commitSearch("");
  }

  function handleShowAll() {
    setDraft("");
    commitSearch("");
    setSort("recent");
    setPage(1);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSortChange(next: SortKey) {
    setSort(next);
    setPage(1);
  }

  function handlePageChange(p: number) {
    setPage(p);
    if (typeof window !== "undefined") {
      // Scroll back up to the top of the list area when paging.
      const el = document.getElementById("posts-list");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const hasQuery = query.trim().length > 0;

  return (
    <div className="min-h-screen bg-pitch text-tan">
      <PageHeader title="Blog" scene="machine" color="text-verdigris">
        Notes on engineering, design systems, mobile development, and the overlap between code and craft.
      </PageHeader>

      {/* Search bar */}
      <div hidden={allPosts.length === 0} className="px-4 pt-12 md:px-14 md:pt-16">
        <form
          onSubmit={handleSubmit}
          role="search"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tan/70"
              aria-hidden
            />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search by title or tag…"
              aria-label="Search posts"
              className="w-full border-2 border-tan bg-transparent py-3 pl-10 pr-9 text-base text-tan placeholder:text-tan/65 focus:border-verdigris"
            />
            {draft && (
              <button
                type="button"
                onClick={handleClearInput}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-tan transition hover:text-verdigris"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="relative inline-flex items-center">
              <span className="sr-only">Sort posts</span>
              <select
                value={sort}
                onChange={(e) => {
                  if (isSortKey(e.target.value)) handleSortChange(e.target.value);
                }}
                aria-label="Sort posts"
                className="appearance-none border-2 border-tan bg-pitch py-3 pl-4 pr-10 text-base font-semibold text-tan focus:border-verdigris"
                style={{ colorScheme: "dark" }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-tan"
              />
            </label>
            <p className="text-base text-tan/80">
              {hasQuery
                ? `${totalFiltered} match${totalFiltered === 1 ? "" : "es"} for “${query}”`
                : `${totalFiltered} post${totalFiltered === 1 ? "" : "s"}`}
            </p>
            {hasQuery && (
              <button
                type="button"
                onClick={handleShowAll}
                className="font-semibold text-verdigris underline underline-offset-4 hover:text-tan"
              >
                Show all posts
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Posts list */}
      <div id="posts-list" className="scroll-mt-20 px-4 pt-6 md:px-14">
        {pagePosts.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-lg">
              {hasQuery ? `No posts match “${query}”.` : "No posts yet."}
            </p>
            {hasQuery && (
            <button
              type="button"
              onClick={handleShowAll}
              className="mt-4 font-semibold text-verdigris underline underline-offset-4 hover:text-tan"
            >
              Show all posts
            </button>
            )}
          </div>
        ) : (
          pagePosts.map((post) => (
            <div key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="group -mx-4 grid items-center gap-6 border-b-2 border-tan/25 px-4 py-10 transition-colors duration-200 hover:bg-verdigris hover:text-pitch md:-mx-14 md:grid-cols-[16rem_1fr] md:gap-10 md:px-14"
              >
                <div className="aspect-[16/10] overflow-hidden bg-tan/15 max-md:empty:hidden">
                  {post.coverImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.coverImage} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="max-w-[28ch] font-display text-3xl leading-none tracking-[-0.02em] md:text-5xl">{post.title}</h2>
                  <p className="mt-3 max-w-[65ch] text-lg leading-relaxed">{post.excerpt}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-tan/75 group-hover:text-pitch">
                    <span title={`Last updated ${formatPostDateTime(post.updatedAt)}`}>{formatPostDate(post.updatedAt)}</span>
                    <span>{post.readTime}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      {engagement[post.slug]?.commentCount ?? 0}
                      <span className="sr-only">comments</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="h-4 w-4" aria-hidden />
                      {engagement[post.slug]?.likeCount ?? 0}
                      <span className="sr-only">likes</span>
                    </span>
                    {post.tags.length > 0 && <span>{post.tags.join(", ")}</span>}
                  </div>
                </div>
              </Link>
            </div>
          ))
        )}

        <Pagination
          mode="button"
          page={safePage}
          pageCount={pageCount}
          onPageChange={handlePageChange}
          className="pb-16 pt-8"
        />
      </div>
    </div>
  );
}
