import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ComWatch - SNSブラックリストデータベース",
  description: "SNS上の悪質コメントアカウントを記録・参照できるデータベースサービス",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
