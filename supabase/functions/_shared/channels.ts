import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { sinNueveArgentino } from "./plantillas.ts";
import { render, templateParameters, type RenderContext } from "./render.ts";

export type Job = {
  job_id: string;
  tenant_id: string;
  channel: "push" | "email" | "whatsapp";
  test_mode: boolean;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  template_subject: string | null;
  template_body: string | null;
  provider_name: string | null;
  provider_language: string | null;
  quick_replies: string[] | null;
  appointment_id: string | null;
  client_id: string;
  tenant_name: string;
  tenant_timezone: string;
  appointment_at: string | null;
  service_names: string | null;
  /** Las indicaciones de los servicios del turno, ya encadenadas. */
  preparation: string | null;
  manage_url: string | null;
  phone_number_id: string | null;
  access_token: string | null;
};

export type SendResult = {
  ok: boolean;
  providerId?: string;
  error?: string;
  subject?: string;
  body?: string;
  wasTest: boolean;
  /**
   * True cuando reintentar no va a cambiar nada: falta un dato de la ficha o
   * una configuración de la estética. Estos van directo a "falló" con el
   * motivo escrito para que alguien lo resuelva.
   */
  permanent?: boolean;
  /**
   * The business's WhatsApp isn't connected right now. The reminder waits for
   * it to come back instead of spending its attempts (see app.finish_job).
   */
  esperar?: boolean;
};

/** Cliente del sistema, sólo para buscar las suscripciones de una persona. */
function createSupabaseClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

function contextOf(job: Job): RenderContext {
  return {
    clientName: job.client_name,
    tenantName: job.tenant_name,
    tenantTimezone: job.tenant_timezone,
    appointmentAt: job.appointment_at,
    serviceNames: job.service_names,
    manageUrl: job.manage_url,
    preparation: job.preparation,
  };
}

/**
 * Entrega un mensaje por el canal que le corresponde.
 *
 * En modo de prueba se hace todo el recorrido —se arma el texto, se valida que
 * haya destinatario y credenciales— pero no sale nada. Es lo que permite mirar
 * una semana entera de recordatorios antes de que lleguen a alguien de verdad.
 */
export async function send(job: Job): Promise<SendResult> {
  if (!job.template_body) {
    return {
      ok: false,
      error: "La regla no tiene un mensaje cargado para este canal.",
      wasTest: job.test_mode,
      permanent: true,
    };
  }

  const ctx = contextOf(job);
  const subject = job.template_subject
    ? render(job.template_subject, ctx)
    : undefined;

  // Si el negocio vinculó su número con QR, WhatsApp sale por ahí: gratis y
  // como texto común. Manda sobre la Cloud API aunque las dos estén cargadas.
  const porQr = job.channel === "whatsapp" && (await baileysConectado(job.tenant_id));
  const body = porQr
    ? textoPorQr(job.template_body, ctx)
    : render(job.template_body, ctx);

  if (job.test_mode) {
    // Se valida igual todo lo que haría falta para enviar de verdad: así el
    // modo de prueba sirve para detectar problemas, no sólo para no molestar.
    const problema = porQr ? validateQr(job) : validate(job);
    return problema
      ? {
          ok: false,
          error: `${problema} (detectado en modo de prueba)`,
          wasTest: true,
          permanent: true,
        }
      : { ok: true, providerId: "prueba", subject, body, wasTest: true };
  }

  switch (job.channel) {
    case "email":
      return await sendEmail(job, subject, body);
    case "whatsapp":
      if (porQr) return await sendWhatsAppQr(job, body);
      // Ni QR ni Meta: se reintenta en vez de darlo por perdido. Si el negocio
      // vincula el número en la próxima hora, el recordatorio sale igual.
      if (!job.phone_number_id || !job.access_token) {
        return { ok: false, error: SIN_WHATSAPP, wasTest: false, permanent: false, esperar: true };
      }
      return await sendWhatsApp(job, ctx, body);
    case "push":
      return await sendPush(job, subject, body);
  }
}

/** Lo que ve el negocio cuando un aviso no sale porque no vinculó su número. */
const SIN_WHATSAPP =
  "Tu WhatsApp no está conectado. Conectalo en Ajustes → WhatsApp escaneando el código.";

/** Qué falta para poder enviar. Null si está todo. */
function validate(job: Job): string | null {
  if (job.channel === "email" && !job.client_email) {
    return "La ficha no tiene correo.";
  }
  if (job.channel === "push" && !Deno.env.get("VAPID_PRIVATE_KEY")) {
    return "Faltan configurar las claves de notificaciones en el servidor.";
  }
  if (job.channel === "whatsapp") {
    if (!job.client_phone) return "La ficha no tiene teléfono.";
    if (!job.phone_number_id || !job.access_token) {
      return SIN_WHATSAPP;
    }
    if (!job.provider_name) {
      return "El mensaje no tiene el nombre con el que Meta lo aprobó.";
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Correo · Brevo
// ---------------------------------------------------------------------------
async function sendEmail(
  job: Job,
  subject: string | undefined,
  body: string,
): Promise<SendResult> {
  const apiKey = Deno.env.get("BREVO_API_KEY");
  const fromEmail = Deno.env.get("MAIL_FROM") ?? "turnos@dlay.app";

  if (!job.client_email) {
    return {
      ok: false,
      error: "La ficha no tiene correo.",
      wasTest: false,
      permanent: true,
    };
  }
  if (!apiKey) {
    return {
      ok: false,
      error: "Falta configurar BREVO_API_KEY en el servidor.",
      wasTest: false,
      permanent: true,
    };
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      // El nombre que se ve es el de la estética, no el nuestro: la clienta
      // conoce a Asusalud, no a Dlay.
      sender: { name: job.tenant_name, email: fromEmail },
      to: [{ email: job.client_email, name: job.client_name }],
      subject: subject ?? `Tu turno en ${job.tenant_name}`,
      textContent: body,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    return {
      ok: false,
      error: `Brevo respondió ${response.status}: ${detail.slice(0, 200)}`,
      wasTest: false,
      // 4xx es un pedido mal armado o una credencial mala: no se arregla solo.
      permanent: response.status >= 400 && response.status < 500,
    };
  }

  const data = await response.json();
  return {
    ok: true,
    providerId: data.messageId ?? undefined,
    subject,
    body,
    wasTest: false,
  };
}

// ---------------------------------------------------------------------------
// WhatsApp · vinculado con QR (servidor Baileys, carpeta whatsapp-server/)
// ---------------------------------------------------------------------------
// Un emisor atiende a varios negocios en la misma corrida: se pregunta una
// vez por negocio y no una vez por mensaje.
const conectados = new Map<string, Promise<boolean>>();

function baileysConectado(tenantId: string): Promise<boolean> {
  if (!Deno.env.get("BAILEYS_SERVER_URL") || !Deno.env.get("BAILEYS_SECRET")) {
    return Promise.resolve(false);
  }
  let pendiente = conectados.get(tenantId);
  if (!pendiente) {
    pendiente = (async () => {
      const { data } = await createSupabaseClient()
        .from("baileys_sessions")
        .select("status")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      return data?.status === "connected";
    })();
    conectados.set(tenantId, pendiente);
    // Que la respuesta no quede vieja si el emisor vive varios minutos.
    setTimeout(() => conectados.delete(tenantId), 60_000);
  }
  return pendiente;
}

/**
 * El texto que sale por QR.
 *
 * Por QR no hay botones de respuesta rápida, así que si la plantilla no trae
 * el enlace del turno se le agrega al final: con ese enlace el cliente
 * confirma, cancela o cambia el turno sin escribirle a nadie.
 */
function textoPorQr(template: string, ctx: RenderContext): string {
  const texto = render(template, ctx).trim();
  if (!ctx.manageUrl || /\{\{\s*link\s*\}\}/.test(template)) return texto;
  return `${texto}\n\nPara confirmar, cancelar o cambiar el turno: ${ctx.manageUrl}`;
}

function validateQr(job: Job): string | null {
  return job.client_phone ? null : "La ficha no tiene teléfono.";
}

async function sendWhatsAppQr(job: Job, body: string): Promise<SendResult> {
  const problema = validateQr(job);
  if (problema) {
    return { ok: false, error: problema, wasTest: false, permanent: true };
  }

  const url = Deno.env.get("BAILEYS_SERVER_URL")!.replace(/\/$/, "");
  const response = await fetch(`${url}/whatsapp/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-dlay-secret": Deno.env.get("BAILEYS_SECRET")!,
    },
    body: JSON.stringify({
      tenantId: job.tenant_id,
      to: job.client_phone,
      text: body,
    }),
    // Un servidor gratis que se estaba despertando puede tardar en contestar.
    signal: AbortSignal.timeout(45_000),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data?.ok) {
    return {
      ok: false,
      error: `WhatsApp por QR (${response.status}): ${data?.error ?? "sin detalle"}`,
      wasTest: false,
      // 422 es «ese número no tiene WhatsApp»: reintentar no lo arregla. Un
      // servidor caído o desconectado sí puede volver, así que se reintenta.
      permanent: response.status === 422 || response.status === 400,
      // 503: the linked number isn't connected on the server right now.
      esperar: response.status === 503,
    };
  }

  // Por QR no se le paga nada a Meta: el mensaje no gasta del tope del mes.
  await createSupabaseClient()
    .from("message_jobs")
    .update({ cost_cents: 0 })
    .eq("id", job.job_id);

  return { ok: true, providerId: data.messageId, body, wasTest: false };
}

// ---------------------------------------------------------------------------
// WhatsApp · Cloud API de Meta
// ---------------------------------------------------------------------------
const GRAPH_VERSION = "v21.0";

async function sendWhatsApp(
  job: Job,
  ctx: RenderContext,
  body: string,
): Promise<SendResult> {
  const problema = validate(job);
  if (problema) {
    return { ok: false, error: problema, wasTest: false, permanent: true };
  }

  // Meta no recibe el texto: recibe el nombre de la plantilla aprobada y sus
  // parámetros. El cuerpo que guardamos sirve para saber qué decía y para
  // mostrarlo en la bitácora.
  const parameters = templateParameters(job.template_body!, ctx).map((v) => ({
    type: "text",
    text: v,
  }));

  const components: Array<Record<string, unknown>> = [];
  if (parameters.length > 0) {
    components.push({ type: "body", parameters });
  }

  // Los botones van con el turno adentro del payload: es lo que permite que
  // "Confirmar" actualice la agenda sola cuando vuelve por el webhook.
  (job.quick_replies ?? []).forEach((accion, index) => {
    components.push({
      type: "button",
      sub_type: "quick_reply",
      index: String(index),
      parameters: [
        {
          type: "payload",
          payload: job.appointment_id
            ? `${accion}:${job.appointment_id}`
            : accion,
        },
      ],
    });
  });

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${job.phone_number_id}/messages`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${job.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: job.client_phone,
        type: "template",
        template: {
          name: job.provider_name,
          language: { code: job.provider_language ?? "es_AR" },
          components: components.length > 0 ? components : undefined,
        },
      }),
    },
  );

  let data = await response.json().catch(() => ({}));

  // El 9 de los móviles argentinos: con el número de prueba de Meta, la lista
  // de permitidos compara SIN el 9, aunque para entregar haga falta CON el 9.
  // En producción esto no pasa —no hay lista— así que este reintento no se
  // ejecuta nunca y no cambia lo que se manda de verdad.
  if (!response.ok && data?.error?.code === 131030) {
    const alternativo = sinNueveArgentino(job.client_phone ?? "");
    if (alternativo) {
      const segundo = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${job.phone_number_id}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${job.access_token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: alternativo,
            type: "template",
            template: {
              name: job.provider_name,
              language: { code: job.provider_language ?? "es_AR" },
              components: components.length > 0 ? components : undefined,
            },
          }),
        },
      );

      if (segundo.ok) {
        const datos = await segundo.json().catch(() => ({}));
        return {
          ok: true,
          providerId: datos?.messages?.[0]?.id,
          body,
          wasTest: false,
        };
      }
      data = await segundo.json().catch(() => data);
    }
  }

  if (!response.ok) {
    const meta = data?.error;
    // 131026 y 131047 son del lado de la clienta (número inválido, ventana
    // cerrada): reintentar no cambia nada. 130429 es límite de velocidad y sí
    // conviene volver a intentarlo más tarde.
    const permanentes = [131026, 131047, 131051, 132000, 132001, 132015];
    return {
      ok: false,
      error: `Meta ${response.status} (${meta?.code ?? "?"}): ${
        meta?.error_user_msg ?? meta?.message ?? "sin detalle"
      }`,
      wasTest: false,
      permanent:
        permanentes.includes(meta?.code) ||
        (response.status >= 400 && response.status < 500 && response.status !== 429),
    };
  }

  return {
    ok: true,
    providerId: data?.messages?.[0]?.id,
    body,
    wasTest: false,
  };
}

// ---------------------------------------------------------------------------
// Notificación · Web Push
// ---------------------------------------------------------------------------
/**
 * El canal gratis. Una persona puede tener el sistema instalado en el teléfono
 * y en la computadora, así que se le manda a todas sus suscripciones y alcanza
 * con que una llegue.
 *
 * Las que el navegador ya no reconoce (410 o 404) se borran: son de alguien
 * que desinstaló la aplicación o limpió los datos, y guardarlas ensucia las
 * métricas y hace más lento cada envío.
 */
export type PushTarget = { endpoint: string; p256dh: string; auth: string };

/** Si el servidor tiene con qué firmar los envíos. */
export function vapidReady(): boolean {
  return Boolean(
    Deno.env.get("VAPID_PUBLIC_KEY") && Deno.env.get("VAPID_PRIVATE_KEY"),
  );
}

/**
 * Manda una notificación a varias suscripciones y limpia las muertas.
 *
 * Lo usan los dos tipos de aviso —el recordatorio a la clienta y el aviso al
 * equipo— porque el mecanismo es idéntico: cifrar con las claves de cada
 * suscripción, mandar, y borrar la que el navegador ya no reconoce.
 */
export async function pushToTargets(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  targets: PushTarget[],
  payload: string,
): Promise<{ delivered: number; lastError: string }> {
  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") ?? "mailto:hola@dlay.app",
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );

  let delivered = 0;
  let lastError = "";

  for (const destino of targets) {
    try {
      await webpush.sendNotification(
        {
          endpoint: destino.endpoint,
          keys: { p256dh: destino.p256dh, auth: destino.auth },
        },
        payload,
      );
      delivered += 1;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      lastError = `push ${status ?? "?"}`;

      // 410 o 404: alguien desinstaló la aplicación o limpió sus datos.
      // Guardar suscripciones muertas ensucia las métricas y hace más lento
      // cada envío.
      if (status === 404 || status === 410) {
        await supabase.rpc("rpc_drop_push_subscription", {
          p_endpoint: destino.endpoint,
        });
      }
    }
  }

  return { delivered, lastError };
}

async function sendPush(
  job: Job,
  subject: string | undefined,
  body: string,
): Promise<SendResult> {
  if (!vapidReady()) {
    return {
      ok: false,
      error: "Faltan configurar las claves de notificaciones en el servidor.",
      wasTest: false,
      permanent: true,
    };
  }

  const supabase = createSupabaseClient();
  const { data: destinos } = await supabase.rpc("rpc_push_targets", {
    p_client: job.client_id,
  });

  if (!destinos || destinos.length === 0) {
    return {
      ok: false,
      error: "Esta persona no tiene la aplicación instalada.",
      wasTest: false,
      permanent: true,
    };
  }

  const { delivered, lastError } = await pushToTargets(
    supabase,
    destinos as PushTarget[],
    JSON.stringify({
      title: subject ?? job.tenant_name,
      body,
      url: job.manage_url ?? "/",
      tag: job.appointment_id ?? undefined,
    }),
  );

  return delivered > 0
    ? { ok: true, providerId: `push:${delivered}`, subject, body, wasTest: false }
    : {
        ok: false,
        error: `No se pudo entregar la notificación (${lastError}).`,
        wasTest: false,
        // Si todas las suscripciones estaban muertas ya se borraron: volver a
        // intentar no va a encontrar ninguna.
        permanent: true,
      };
}
