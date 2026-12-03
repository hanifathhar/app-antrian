import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Queue SIMRS — Pemanggilan Antrian Rumah Sakit",
  description: "Sistem Pemanggilan Antrian Terintegrasi SIMRS UPT RSUD Pintu Padang",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-slate-950 text-slate-100 min-h-screen"
      >
        {children}
      </body>
    </html>
  );
}
