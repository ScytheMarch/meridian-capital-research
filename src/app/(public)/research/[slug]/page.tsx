import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { research } from "@/content/research";
import { ResearchDetailClient } from "./research-detail-client";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return research.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const report = research.find((r) => r.slug === slug);
  if (!report) return { title: "Not Found" };
  return {
    title: `${report.title} | Meridian Capital Research`,
    description: report.summary,
  };
}

export default async function ResearchDetailPage({ params }: Props) {
  const { slug } = await params;
  const report = research.find((r) => r.slug === slug);
  if (!report) notFound();

  const related = research
    .filter((r) => r.slug !== slug && r.category === report.category)
    .slice(0, 3);

  return <ResearchDetailClient report={report} related={related} />;
}
