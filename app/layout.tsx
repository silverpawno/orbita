import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { OrbitaProvider } from "@/components/provider";

export const metadata: Metadata = {
  title: "ORBITA — стартап за 28 дней",
  description: "Бесплатный 28-дневный онлайн-инкубатор для школьников и студентов.",
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body><OrbitaProvider>{children}</OrbitaProvider></body></html>;
}
