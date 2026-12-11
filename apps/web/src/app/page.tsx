import { ClosingCta } from "@/components/home/closing-cta";
import { Faq } from "@/components/home/faq";
import { Features } from "@/components/home/features";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { LawBand } from "@/components/home/law-band";
import { Sectors } from "@/components/home/sectors";
import { SectorsStrip } from "@/components/home/sectors-strip";
import { TryIt } from "@/components/home/try-it";
import { PageShell } from "@/components/page-shell";

export default function HomePage() {
  return (
    <PageShell>
      <Hero />
      <SectorsStrip />
      <HowItWorks />
      <TryIt />
      <Features />
      <Sectors />
      <LawBand />
      <Faq />
      <ClosingCta />
    </PageShell>
  );
}
