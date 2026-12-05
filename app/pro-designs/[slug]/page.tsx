import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DESIGNS, DESIGN_BY_SLUG, isDesignSlug } from "@/app/lib/pro-designs/schemas";
import EditorLoader from "./EditorLoader";

export const dynamicParams = false;

export function generateStaticParams() {
  return DESIGNS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isDesignSlug(slug)) return {};
  const design = DESIGN_BY_SLUG[slug];
  const title = `${design.title} editor — Pro Designs — MEGA Devs`;
  const description = `${design.description} Edit every option live, then copy the code or share a link.`;
  return {
    title,
    description,
    alternates: { canonical: `/pro-designs/${slug}` },
    openGraph: {
      title,
      description,
      url: `https://www.megadevs.site/pro-designs/${slug}`,
      siteName: "MEGA Devs",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProDesignEditorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isDesignSlug(slug)) notFound();
  return <EditorLoader slug={slug} />;
}
