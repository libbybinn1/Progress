import type { Metadata } from "next";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { TwoSides } from "@/components/landing/TwoSides";

export const metadata: Metadata = {
  // absolute: skip the layout's "%s · ScopeGuard" template on the home page.
  title: { absolute: "ScopeGuard — החוזה הופך ללוח בקרה חי" },
  description:
    "ליועצות, מנטוריות ומאמנות על ריטיינר: ה-AI הופך את חוזה הליווי למכסות, שלבים ומשימות, הפגישות נספרות אוטומטית, והלקוח רואה הכול בפורטל חי.",
};

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-clip bg-slate-50">
      <LandingHeader />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Features />
        <TwoSides />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
