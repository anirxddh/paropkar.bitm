import { BackToTop } from "@/components/landing/BackToTop";
import { CampusStrip } from "@/components/landing/CampusStrip";
import { FeatureBento } from "@/components/landing/FeatureBento";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { Nav } from "@/components/landing/Nav";
import { OpenSource } from "@/components/landing/OpenSource";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <CampusStrip />
        <FeatureBento />
        <OpenSource />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
