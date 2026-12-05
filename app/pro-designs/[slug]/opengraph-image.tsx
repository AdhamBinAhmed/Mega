import { DESIGNS, DESIGN_BY_SLUG, isDesignSlug } from "@/app/lib/pro-designs/schemas";
import { OG_SIZE, renderProDesignsOg } from "../og";

export const alt = "MEGA Devs Pro Designs editor";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return DESIGNS.map((d) => ({ slug: d.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const design = isDesignSlug(slug) ? DESIGN_BY_SLUG[slug] : null;
  return renderProDesignsOg(design?.title ?? "Pro Designs", design ? `${design.tagline} — edit every option live.` : "");
}
