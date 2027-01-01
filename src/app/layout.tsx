import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata: Metadata = {
  title: "Step Study | 教科別学習ポータル (study.hirogeru.net)",
  description:
    "Googleアカウント1つで英語・社会などの教科アプリを横断学習できる小中学生向け学習ポータル。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
