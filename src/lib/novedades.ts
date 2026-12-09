/**
 * The «what's new» notice shown once after an update.
 *
 * To announce something new, change `clave` (any new string) and the texts.
 * People who closed the previous one see this one once; accounts created
 * after `desde` never see it, since everything is new to them anyway.
 */
export const NOVEDADES: {
  clave: string;
  desde: string;
  titulo: string;
  items: ReadonlyArray<{ titulo: string; texto: string }>;
  /** A button next to «Entendido» that takes you to try it. */
  accion?: { texto: string; href: string };
  /** Only for owners and admins, when it is about something only they can change. */
  soloAdmin?: boolean;
} = {
  clave: "2026-12-google-calendar",
  desde: "2026-12-09T15:00:00Z",
  titulo: "Tus turnos, también en Google Calendar",
  items: [
    {
      titulo: "Todo junto, en el celular y en la compu",
      texto:
        "Conectá tu Google Calendar y vas a ver tus turnos de Dlay al lado de tus otras cosas. Cada turno que cargás, movés o cancelás acá aparece allá solo, en uno o dos minutos.",
    },
    {
      titulo: "Cómo activarlo",
      texto:
        "Entrá a Ajustes → Google Calendar y tocá «Conectar con Google». Elegí tu cuenta y tocá «Continuar». Listo: aparece un calendario «Dlay · Turnos» con tus próximos turnos.",
    },
    {
      titulo: "Tus otros eventos no se tocan",
      texto:
        "Dlay solo puede escribir en ese calendario: no ve ni cambia nada más de tu Google. Si algún día no lo querés, lo desconectás desde el mismo lugar.",
    },
  ],
  accion: { texto: "Conectar Google Calendar", href: "/configuracion/google-calendar" },
  soloAdmin: true,
};
