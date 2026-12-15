import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/species")({
  beforeLoad: () => {
    throw redirect({ to: "/guide" });
  },
});
