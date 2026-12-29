import { TorneoForm } from '@/components/torneos/TorneoForm';
import { BackLink } from '@/components/ui/text-link';

export default function NuevoTorneoPage() {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <BackLink to="/torneos">Volver a torneos</BackLink>
        <h1 className="text-2xl leading-relaxed font-bold text-left">Nuevo torneo</h1>
      </header>
      <TorneoForm />
    </section>
  );
}
