import { createFileRoute, redirect } from "@tanstack/react-router";

/** Rruga e vjetër e asistentit AI — ridrejton në kreu */
export const Route = createFileRoute("/assistant")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
