import { createFileRoute } from "@tanstack/react-router";
import AppShell from "@/components/app-shell";
import { StructureFinder } from "@/components/structure-finder";

export const Route = createFileRoute("/structure-finder")({
  head: () => ({
    meta: [
      {
        title:
          "Find the Optimal Legal Structure for Your Business — Pvt Ltd, LLP & more | FoundersKite",
      },
      {
        name: "description",
        content:
          "A free 5-question tool that recommends the right Indian business structure — Private Limited, LLP, Proprietorship, Partnership, Trust, Society or HUF — with a side-by-side tax and compliance breakdown for TY 2026-27.",
      },
      { property: "og:title", content: "Find the Optimal Legal Structure | FoundersKite" },
      {
        property: "og:description",
        content:
          "Answer 5 quick questions and get a structure recommendation with a live India tax calculator across all 7 legal structures.",
      },
    ],
  }),
  component: StructureFinderRoute,
});

function StructureFinderRoute() {
  return (
    <AppShell>
      <StructureFinder />
    </AppShell>
  );
}
