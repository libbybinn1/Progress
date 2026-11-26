import type { Metadata } from "next";
import { Heebo } from "next/font/google";
import { DirectionProvider } from "@/components/ui/direction";
import { Toaster } from "@/components/ui/sonner";
import { StoreSync } from "@/components/StoreSync";
import "./globals.css";

const heebo = Heebo({
  variable: "--font-sans",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: { default: "ScopeGuard", template: "%s · ScopeGuard" },
  description: "ניהול חוזי ליווי עסקי — מכסות, שלבים ומשימות לשני הצדדים",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Keep heebo.variable on <html>: globals.css resolves --font-sans from here.
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DirectionProvider direction="rtl">
          <StoreSync />
          {children}
          <Toaster dir="rtl" theme="light" position="top-center" richColors containerAriaLabel="התראות" />
        </DirectionProvider>
      </body>
    </html>
  );
}
