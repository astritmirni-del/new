import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { ArrowLeft, Shield } from "lucide-react";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({
    meta: [
      { title: "Politika e Privatësisë — UPIO" },
      { name: "description", content: "Si i mbledhim, përdorim dhe mbrojmë të dhënat tuaja në UPIO." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <MobileShell>
      <div className="px-5 pt-4 pb-6 pb-safe-bottom" style={{ paddingTop: "var(--app-safe-top)" }}>
        <div className="flex items-center gap-3 mb-6">
          <Link to="/profile" className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Politika e Privatësisë</h1>
            <p className="text-[11px] text-muted-foreground">Përditësuar: Prill 2026</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary/5 to-card border border-border rounded-2xl p-4 mb-5 flex gap-3">
          <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Të dhënat tuaja janë tuajat. Ne mbledhim vetëm atë që na duhet për të bërë rezervimin të funksionojë dhe nuk i shesim kurrë informacionet e juaja palëve të treta.
          </p>
        </div>

        <article className="prose-sm space-y-5 text-sm leading-relaxed">
          <Section title="1. Të dhënat që mbledhim">
            <ul className="list-disc pl-5 space-y-1.5">
              <li><b>Llogaria:</b> emër, email, telefon, foto profili (opsionale).</li>
              <li><b>Përdorimi:</b> rezervimet, vlerësimet, mesazhet me biznese.</li>
              <li><b>Pajisja:</b> tipi i pajisjes, sistemi operativ, gjuha — për stabilitet.</li>
              <li><b>Vendndodhja (opsionale):</b> përdoret vetëm për të treguar bizneset pranë jush. Mund ta çaktivizoni në çdo moment.</li>
            </ul>
          </Section>
          <Section title="2. Si i përdorim">
            Të dhënat përdoren për të krijuar dhe konfirmuar rezervimet, dërguar njoftime për statusin e tyre, ofruar mbështetje, dhe përmirësuar përvojën. Nuk i përdorim për reklama të personalizuara nga palë të treta.
          </Section>
          <Section title="3. Ndarja me bizneset">
            Kur rezervoni, biznesi që pranon rezervimin sheh emrin tuaj, kontaktin dhe detajet e rezervimit. Asgjë më shumë.
          </Section>
          <Section title="4. Ruajtja & siguria">
            Të dhënat ruhen në serverë të mbrojtur me enkriptim në tranzit (TLS) dhe në qetësi. Aksesi është i kufizuar vetëm për personelin teknik të nevojshëm.
          </Section>
          <Section title="5. Të drejtat tuaja">
            Mund të:
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li>Eksportoni të dhënat tuaja (na shkruani te <a className="text-primary font-bold" href="mailto:privacy@upio.app">privacy@upio.app</a>).</li>
              <li>Korrigjoni informacionet e gabuara nga Profili.</li>
              <li>Fshini llogarinë në çdo moment nga <Link to="/profile/delete" className="text-primary font-bold">Profili → Fshi llogarinë</Link>.</li>
            </ul>
          </Section>
          <Section title="6. Cookies & analitikë">
            Përdorim cookies vetëm për të ruajtur sesionin tuaj dhe preferencat (gjuha, tema). Pa gjurmim agresiv.
          </Section>
          <Section title="7. Ndryshimet">
            Çdo ndryshim i rëndësishëm do t'ju njoftohet brenda aplikacionit përpara se të hyjë në fuqi.
          </Section>
          <Section title="8. Kontakt">
            Pyetje? Shkruani te <a className="text-primary font-bold" href="mailto:privacy@upio.app">privacy@upio.app</a>.
          </Section>
        </article>
      </div>
    </MobileShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-extrabold mb-1.5">{title}</h2>
      <div className="text-xs text-muted-foreground">{children}</div>
    </section>
  );
}
