import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogArticle, faqLd } from "@/components/BlogArticle";
import { renderBlocks } from "@/components/BlogMarkdown";
import { blogMetadata } from "@/lib/blog";
import { contentPosts, findContentPost } from "@/lib/blog-content";
import { parseMarkdown, plainText } from "@/lib/blog-markdown";
import { currentPortal } from "@/lib/portal";

export const revalidate = 86400;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await contentPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findContentPost((await params).slug);
  return post ? blogMetadata(post) : { title: "Nie ma takiego wpisu", robots: { index: false } };
}

export default async function ContentPostPage({ params }: Props) {
  const post = await findContentPost((await params).slug);
  if (!post) notFound();
  const blocks = parseMarkdown(post.body, { lenient: true });
  const faq = blocks.flatMap((b) => (b.type === "faq" ? b.items.map((x) => ({ q: plainText(x.q), a: plainText(x.a) })) : []));
  return (
    <BlogArticle post={post} live={false} cover={post.image} showCover={Boolean(post.image) || currentPortal().features.blogLive} extraLd={faq.length ? [faqLd(faq)] : []}>
      {await renderBlocks(blocks)}
    </BlogArticle>
  );
}
