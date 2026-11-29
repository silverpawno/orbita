import { Suspense } from "react";
import { ProjectPage } from "@/components/projects";

export default function Page() {
  return <Suspense><ProjectPage /></Suspense>;
}
