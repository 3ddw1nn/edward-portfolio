import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPostBySlug } from "@/lib/blog";
import { renderMarkdown } from "@/lib/render-markdown";
import { getSinglePostEngagement } from "@/lib/engagement";
import { notFound } from "next/navigation";
import { CommentSectionLoader } from "@/components/blog/CommentSectionLoader";
import { BlogPostAdminToolbar } from "@/components/blog/BlogPostAdminToolbar";
import { PostLikeButton } from "@/components/blog/PostLikeButton";
import { formatPostDate, formatPostDateTime } from "@/lib/format-date";

// Render server-side on every request so engagement counts (comments, likes)
// and the `updated_at` timestamp reflect the latest DB state after admin
// deletes / edits, instead of being frozen at build time. Edge runtime can't
// coexist with `generateStaticParams`, so no pre-rendering here.
export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);
  if (!post) return { title: "Post not found" };
  const url = `/blog/${slug}`;
  const images = post.coverImage ? [post.coverImage] : undefined;
  return {
    title: `${post.title} — Edward Lee`,
    description: post.excerpt,
    alternates: { canonical: url },
    openGraph: { type: "article", title: post.title, description: post.excerpt, url, images, modifiedTime: post.updatedAt },
    twitter: { card: images ? "summary_large_image" : "summary" },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const post = await getPostBySlug(slug).catch(() => null);
  if (!post) notFound();

  const engagement = await getSinglePostEngagement(slug, null).catch(() => ({
    commentCount: 0,
    likeCount: 0,
    liked: false,
  }));

  return (
    <div className="min-h-screen bg-pitch">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt,
            datePublished: post.date,
            dateModified: post.updatedAt,
            image: post.coverImage && new URL(post.coverImage, "https://www.edwardleedev.com").href,
            author: { "@type": "Person", name: "Edward Lee", url: "https://www.edwardleedev.com" },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <header className="border-b border-tan/20 px-4 pb-14 pt-28 md:px-14 md:pb-20 md:pt-36">
        <div className="flex items-center justify-between gap-4">
          <Link href="/blog" className="inline-flex items-center gap-2 text-lg font-semibold underline-offset-4 hover:underline">
            <ArrowLeft className="h-5 w-5" aria-hidden />
            All posts
          </Link>
          <BlogPostAdminToolbar slug={slug} />
        </div>
        <h1 className="mt-10 max-w-[22ch] text-balance font-display text-[clamp(2.6rem,7.5vw,7.5rem)] leading-none tracking-[-0.03em]">{post.title}</h1>
        {post.excerpt && <p className="mt-6 max-w-[60ch] text-xl leading-relaxed">{post.excerpt}</p>}
        <p className="mt-8 flex flex-wrap gap-x-6 gap-y-1 text-lg text-verdigris">
          <span title={`Last updated ${formatPostDateTime(post.updatedAt)}`}>{formatPostDate(post.updatedAt)}</span>
          <span>{post.readTime}</span>
          <span>
            {engagement.commentCount} comment{engagement.commentCount === 1 ? "" : "s"}
          </span>
          {post.tags.length > 0 && <span>{post.tags.join(", ")}</span>}
        </p>
      </header>

      {/* Article body */}
      <div className="mx-auto max-w-3xl px-4 py-16 md:px-8 md:py-24">
        <div
          className="prose-blog"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }}
        />

        <section className="mt-12 border-t border-white/[0.06] pt-8" aria-label="Post reactions">
          <p className="text-lg font-semibold">
            Enjoyed this post?
          </p>
          <div className="mt-2.5">
            <PostLikeButton slug={slug} initialLikeCount={engagement.likeCount} size="hero" />
          </div>
        </section>

        {/* Comments */}
        <CommentSectionLoader postSlug={slug} />
      </div>
    </div>
  );
}
