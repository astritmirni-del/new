import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/upio/MobileShell";
import { ArrowLeft, ScrollText } from "lucide-react";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({
    meta: [
      { title: "Kushtet e Përdorimit — UPIO" },
      { name: "description", content: "Kushtet e përdorimit të aplikacionit UPIO." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <MobileShell>
      <div className="px-5 pt-4 pb-6 pb-safe-bottom" style={{ paddingTop: "var(--app-safe-top)" }}>
        <div className="flex items-center gap-3 mb-6">
          <Link to="/profile" className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center press-scale">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Kushtet e Përdorimit</h1>
            <p className="text-[11px] text-muted-foreground">Përditësuar: Prill 2026</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary/5 to-card border border-border rounded-2xl p-4 mb-5 flex gap-3">
          <ScrollText className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Duke përdorur UPIO, ju pranoni kushtet e mëposhtme. Lexoni me kujdes.
          </p>
        </div>

        <article className="space-y-5 text-sm leading-relaxed">
          <Section title="1. Pranimi i kushteve">
            Krijimi i një llogarie ose përdorimi i shërbimit nënkupton pranimin e këtyre kushteve dhe të Politikës së Privatësisë.
          </Section>
          <Section title="2. Përshkrimi i shërbimit">
            UPIO është një platformë që lidh klientët me bizneset për rezervime online. Ne lehtësojmë rezervimin — biznesi është përgjegjës për shërbimin e ofruar.
          </Section>
          <Section title="3. Llogaria e përdoruesit">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Duhet të jeni mbi 16 vjeç.</li>
              <li>Informacioni duhet të jetë i saktë dhe i përditësuar.</li>
              <li>Mbani sekret fjalëkalimin tuaj. Aktivitetet nga llogaria juaj janë përgjegjësia juaj.</li>
            </ul>
          </Section>
          <Section title="4. Rezervimet">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Rezervimet janë angazhime me biznesin. Anulimi duhet të bëhet brenda dritares së lejuar (cancellation window).</li>
              <li>Mospraqitja e përsëritur (no-show) mund të zvogëlojë "trust score" dhe të kufizojë aksesin tuaj te disa biznese.</li>
              <li>Çmimi përfundimtar përcaktohet nga biznesi dhe mund të ndryshojë sipas shërbimit.</li>
            </ul>
          </Section>
          <Section title="5. Sjellja e ndaluar">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Krijim llogarish të rreme ose me identitet të vjedhur.</li>
              <li>Vlerësime të rreme, shpifëse ose të paguara.</li>
              <li>Mesazhe spam, fyese ose ngacmuese ndaj bizneseve apo përdoruesve të tjerë.</li>
              <li>Tentativa për të anashkaluar masat e sigurisë.</li>
            </ul>
          </Section>
          <Section title="6. Përmbajtja e përdoruesit">
            Vlerësimet, fotot dhe komentet që publikoni ngelen tuajat, por na jepni të drejtën t'i shfaqim brenda aplikacionit. Ne mund të heqim përmbajtje që shkel këto kushte.
          </Section>
          <Section title="7. Pezullimi i llogarisë">
            Mund të pezullojmë ose mbyllim llogarinë në rast shkeljeje të këtyre kushteve, mashtrimi ose kërcënimi për sigurinë e platformës.
          </Section>
          <Section title="8. Përgjegjësia">
            UPIO nuk është palë e drejtpërdrejtë në shërbimin e ofruar nga biznesi. Mosmarrëveshjet duhen zgjidhur fillimisht me biznesin. Ne ofrojmë mbështetje dhe ndërmjetësim aty ku është e mundur.
          </Section>
          <Section title="9. Ndryshimet">
            Mund t'i përditësojmë këto kushte. Ndryshimet kryesore do t'ju njoftohen 14 ditë para se të hyjnë në fuqi.
          </Section>
          <Section title="10. Kontakt">
            <a className="text-primary font-bold" href="mailto:legal@upio.app">legal@upio.app</a>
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
