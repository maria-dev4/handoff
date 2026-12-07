import { Plus_Jakarta_Sans } from "next/font/google";
import ToastProvider from "@/components/ui/ToastProvider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Handoff — Parcels delivered, simply.",
    template: "%s · Handoff",
  },
  description:
    "Book, track and manage courier deliveries across Bangladesh with Bangla Express Courier Ltd.",
  applicationName: "Handoff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-page font-sans text-body antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
