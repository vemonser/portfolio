import PrismaticHero from "@/features/lab/PrismaticHero";

export const metadata = {
  title: "Lab — Prismatic hero",
  robots: { index: false, follow: false },
};

/**
 * Review surface for the Prismatic Slats hero: the home hero's exact layout
 * with the fluted-glass clone behind the text. Unlinked and noindexed via the
 * lab layout.
 */
export default function PrismaticHeroLabPage() {
  return <PrismaticHero />;
}