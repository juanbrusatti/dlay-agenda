import { z } from "zod";

/**
 * Las variables de entorno se validan al arrancar, no cuando alguien las usa.
 * Un deploy sin configurar tiene que fallar en el build con un mensaje claro,
 * no a las tres semanas con un `undefined` en medio de un envío.
 */

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url({
    message: "NEXT_PUBLIC_SUPABASE_URL tiene que ser la URL del proyecto Supabase.",
  }),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20, {
    message:
      "Falta la clave pública del proyecto: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY " +
      "(la que el panel de Supabase muestra como «publishable») o, en su " +
      "defecto, NEXT_PUBLIC_SUPABASE_ANON_KEY.",
  }),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  // Clave pública de las notificaciones. Es pública por diseño: el navegador
  // la necesita para armar la suscripción. La privada vive en el emisor.
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().default(""),
});

const serverSchema = publicSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  /**
   * La clave de Mercado Pago de Dlay, no la del negocio: los cobros van a
   * nuestra cuenta. Es opcional porque el sistema funciona entero sin ella;
   * lo único que no anda es el botón de pagar, y la pantalla lo dice.
   */
  MERCADOPAGO_ACCESS_TOKEN: z.string().optional(),
  /**
   * URL del servidor Baileys para conexiones tipo WhatsApp Web.
   * Baileys permite conectar un número como dispositivo vinculado sin la
   * ventana de 24 horas de la API oficial de Meta.
   */
  BAILEYS_SERVER_URL: z.string().url().optional(),
  /** El secreto compartido con ese servidor. Sin él, no atiende a nadie. */
  BAILEYS_SECRET: z.string().min(16).optional(),
  /**
   * The Google Cloud OAuth client that connects a business's Google Calendar.
   * Optional: without them the system works the same and the Google Calendar
   * screen says it isn't available yet.
   */
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  /**
   * 32 random bytes in base64: encrypts the Google refresh tokens before they
   * reach the database. The same value goes to the Supabase functions.
   */
  GOOGLE_TOKEN_KEY: z.string().optional(),
});

/**
 * Next.js reemplaza `process.env.NEXT_PUBLIC_*` en tiempo de compilación sólo
 * si se escriben literales, así que no se puede iterar sobre process.env.
 */
const rawPublic = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  /**
   * Supabase renombró la clave pública: los proyectos nuevos muestran
   * `sb_publishable_…` y ya no un JWT llamado «anon». Las dos funcionan y la
   * biblioteca las trata igual, así que se aceptan los dos nombres y gana el
   * nuevo. Sin esto, quien copia lo que ve en el panel de un proyecto nuevo
   * pega la clave correcta con el nombre que el código no busca, y el build
   * falla diciendo que falta.
   */
  NEXT_PUBLIC_SUPABASE_ANON_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
};

function parse<T extends z.ZodTypeAny>(schema: T, raw: unknown): z.infer<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const detail = result.error.issues
      .map((i) => `  · ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(
      `Faltan variables de entorno o están mal.\n${detail}\n` +
        `Copiá .env.example a .env.local y completalo. Ver docs/variables-de-entorno.md`,
    );
  }
  return result.data;
}

export const publicEnv = parse(publicSchema, rawPublic);

/** Sólo se puede llamar desde el servidor. */
export function serverEnv() {
  return parse(serverSchema, {
    ...rawPublic,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    MERCADOPAGO_ACCESS_TOKEN: process.env.MERCADOPAGO_ACCESS_TOKEN,
    BAILEYS_SERVER_URL: process.env.BAILEYS_SERVER_URL || undefined,
    BAILEYS_SECRET: process.env.BAILEYS_SECRET || undefined,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || undefined,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || undefined,
    GOOGLE_TOKEN_KEY: process.env.GOOGLE_TOKEN_KEY || undefined,
  });
}
