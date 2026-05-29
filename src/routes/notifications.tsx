import { createFileRoute } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { NotificationsPageContent } from "@/components/upio/NotificationsPageContent";

export const Route = createFileRoute("/notifications")({
  head: () => ({ meta: [{ title: "Njoftimet — UPIO" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  return (
    <MobileShell hideBell hideTabBar>
      <NotificationsPageContent />
    </MobileShell>
  );
}
