import type { Metadata } from "next";
import { DeskPage } from "@/components/desk";

export const metadata: Metadata = { title: "The maker's desk", robots: { index: false } };

export default function Page() {
  return <DeskPage />;
}
