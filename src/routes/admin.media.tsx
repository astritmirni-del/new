import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import AdminMediaManager from "@/components/upio/AdminMediaManager";

export const Route = createFileRoute("/admin/media")({
  head: () => ({ meta: [{ title: "UPIO — Super Admin Media" }] }),
  component: function AdminMediaPage() {
    return (
      <MobileShell>
        <header className="px-5 py-4 border-b">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold">Super Admin — Media</h1>
            <Link to="/" className="text-sm text-primary">Back</Link>
          </div>
        </header>
        <main>
          <AdminMediaManager />
        </main>
      </MobileShell>
    );
  },
});
