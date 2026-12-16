import type { Metadata } from "next";
import { ServiceWorkerRegister } from "./service-worker-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sikaru — Little steps, strong foundations",
  description: "A playful learning garden for children. See it, make it, then solve it.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
    <body className="min-h-full flex flex-col" suppressHydrationWarning>
      <ServiceWorkerRegister />
      {children}
    </body>
    </html>
  );
}
