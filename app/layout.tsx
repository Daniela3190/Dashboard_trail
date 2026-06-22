import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trail | IKÉ Asistencia",
  description: "Dashboard de gemelos digitales para IKÉ Asistencia",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body>{children}</body>
    </html>
  );
}
