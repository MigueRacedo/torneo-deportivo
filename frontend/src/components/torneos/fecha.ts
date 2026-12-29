/** Fecha del torneo en formato largo ("12 de marzo de 2027"). La hora fija evita correrse un día por zona horaria. */
export function formatearFechaTorneo(fecha: string): string {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}
