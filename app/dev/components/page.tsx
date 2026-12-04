// app/dev/components/page.tsx

import { notFound } from "next/navigation";
import { WorkbenchClient } from "./WorkbenchClient";

export const metadata = {
  title: "Hardware Kiln — Component Workbench",
  robots: { index: false, follow: false },
};

export default function DevComponentsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <WorkbenchClient />;
}
