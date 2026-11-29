import { Suspense } from "react";
import { Messages } from "@/components/messages";

export default function Page() {
  return <Suspense><Messages /></Suspense>;
}
