import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Git Roast — Get Your GitHub Profile Roasted",
  description: "Enter a GitHub username. Get brutally roasted based on your repos, languages, and commit history.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
