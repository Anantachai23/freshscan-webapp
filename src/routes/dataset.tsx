import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/dataset")({
  beforeLoad: () => {
    throw redirect({ to: "/about" });
  },
});
