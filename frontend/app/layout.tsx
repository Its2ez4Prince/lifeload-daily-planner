import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", style: ['normal', 'italic'] });

export const metadata: Metadata = {
  title: "LifeLoad — Less in your head. More in your life.",
  description: "Meet your family's personal AI assistant, built to handle the mental load.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} dark`}>
      <body className="font-sans antialiased text-white selection:bg-brandOrange/30">
        <div className="fixed inset-0 z-[-1] bg-brandDark overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop')] bg-cover bg-center opacity-40 mix-blend-screen animate-slow-pan"></div>
          {/* Default dark gradient overlay to ensure text readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-brandDark/80 via-brandDark/90 to-brandDark"></div>
        </div>
        {children}
      </body>
    </html>
  );
}
