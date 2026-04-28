import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { commentary } from "@/content/commentary";
import { CommentaryDetailClient } from "./commentary-detail-client";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return commentary.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = commentary.find((p) => p.slug === slug);
  if (!post) return { title: "Not Found" };
  return {
    title: `${post.title} | Meridian Capital Research`,
    description: post.summary,
  };
}

export default async function CommentaryDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = commentary.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = commentary
    .filter((p) => p.slug !== slug && p.category === post.category)
    .slice(0, 3);

  return <CommentaryDetailClient post={post} related={related} />;
}
