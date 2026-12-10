import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ULTRON — Personal AI Command Center",
  description:
    "Futuristic personal AI assistant command center interface with Midnight Aurora design, voice control, local demo chat, and modular integration readiness.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#0b1020] text-[#f1f5f9] selection:bg-violet-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
