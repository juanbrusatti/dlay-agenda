import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  jidDecode,
  makeCacheableSignalKeyStore,
  type WASocket,
} from "baileys";
import pino from "pino";
import type { SupabaseClient } from "@supabase/supabase-js";
import { clearAuthState, useSupabaseAuthState } from "./auth-supabase.js";

/**
 * Una conexión de WhatsApp por negocio.
 *
 * El estado que ve el panel vive en `baileys_sessions` y lo escribe sólo este
 * servidor: el panel pide «vinculá» o «desvinculá» y después mira la tabla.
 * Así el QR —que WhatsApp cambia cada veinte segundos— llega solo a la
 * pantalla, y si el servidor se reinicia, lo que dice la tabla sigue siendo
 * verdad.
 */

type Status = "connecting" | "connected" | "disconnected" | "error";

type Entry = {
  socket: WASocket;
  /** Ya escaneó el QR alguna vez. Sin esto, un corte es «venció el QR». */
  paired: boolean;
  /** Quien desvincula a propósito no quiere que lo reconectemos. */
  closing: boolean;
  retries: number;
  /**
   * La conexión viene de un escaneo. Justo después de escanear, WhatsApp pide
   * reiniciar la conexión, y la nueva ya arranca emparejada: sin esto no se
   * enteraba de que el escaneo acababa de pasar y nunca anotaba la fecha.
   */
  recienVinculado: boolean;
};

const logger = pino({ level: process.env.LOG_LEVEL ?? "warn" });

/** WhatsApp corta el QR sólo después de varias vueltas; esto le pone techo. */
const MAX_QR = 6;

/**
 * Shown on the panel while a linked number is cut off and the server keeps
 * trying to bring it back. The status stays «connected» on purpose: the
 * dispatcher picks the channel from it, and flipping it would send the
 * reminders down a channel the business doesn't have. The message is what
 * tells the truth (and what the database turns into a notification).
 */
export const MENSAJE_CORTE =
  "Se cortó la conexión con WhatsApp. La estamos recuperando sola; los recordatorios salen apenas vuelva.";

/** How long a cut can last before the panel and the team are told. */
const AVISAR_CORTE_MS = 3 * 60_000;

/** Every how often the server compares the table with what it has open. */
const REVISAR_MS = 5 * 60_000;

/** How long a replaced session waits to see whether the new server took over. */
const RELEVO_MS = 20_000;

/** Longest wait between two reconnection attempts. */
const ESPERA_MAXIMA_MS = 5 * 60_000;

export class Sessions {
  private entries = new Map<string, Entry>();
  private qrCount = new Map<string, number>();
  /** Reconnections already scheduled, so two paths never start the same one. */
  private reintentos = new Map<string, ReturnType<typeof setTimeout>>();
  /** Since when each linked number has been cut off. */
  private caidaDesde = new Map<string, number>();

  constructor(private supabase: SupabaseClient) {}

  /** Al arrancar, vuelve a levantar lo que estaba conectado. */
  async restore() {
    const { data, error } = await this.supabase
      .from("baileys_sessions")
      .select("tenant_id, status");
    if (error) throw error;

    for (const row of data ?? []) {
      if (row.status === "connected") {
        // Que un negocio con problemas no deje sin levantar a los demás.
        await this.start(row.tenant_id).catch((e) => {
          logger.error({ e, tenantId: row.tenant_id }, "no se pudo restaurar");
          this.reintentar(row.tenant_id, 1);
        });
      } else if (row.status === "connecting") {
        // Se reinició con un QR en pantalla: ese QR ya no sirve.
        await this.update(row.tenant_id, {
          status: "disconnected",
          qr_code: null,
          error_message: "El código venció. Generá uno nuevo.",
        });
      }
    }
  }

  isConnected(tenantId: string) {
    const entry = this.entries.get(tenantId);
    return Boolean(entry?.socket.user && entry.paired);
  }

  /**
   * Every few minutes: whatever the table says is linked must be open here.
   * Brings back a number that fell through every retry (the server went to
   * sleep, an attempt threw), and tells the panel about long cuts. One small
   * read every five minutes: well inside the free plans.
   */
  vigilar() {
    const revisar = async () => {
      const { data, error } = await this.supabase
        .from("baileys_sessions")
        .select("tenant_id, status, error_message")
        .eq("status", "connected");
      if (error) {
        logger.error({ error }, "no se pudo revisar las sesiones");
        return;
      }
      for (const row of data ?? []) {
        const tenantId = row.tenant_id as string;
        if (this.isConnected(tenantId)) continue;
        if (!this.caidaDesde.has(tenantId)) this.caidaDesde.set(tenantId, Date.now());
        await this.avisarSiSigueCortado(tenantId, row.error_message as string | null);
        // Not open and nothing on its way: start it now.
        if (!this.entries.has(tenantId) && !this.reintentos.has(tenantId)) {
          this.reintentar(tenantId, 1, 0);
        }
      }
    };
    setInterval(() => {
      revisar().catch((e) => logger.error({ e }, "falló la revisión de sesiones"));
    }, REVISAR_MS);
  }

  /** Schedules one reconnection, with a growing wait, and never gives up. */
  private reintentar(tenantId: string, intento: number, espera?: number) {
    if (this.reintentos.has(tenantId)) return;
    const wait = espera ?? Math.min(ESPERA_MAXIMA_MS, 2_000 * 2 ** Math.min(intento, 8));
    const t = setTimeout(() => {
      this.reintentos.delete(tenantId);
      this.start(tenantId, intento).catch((e) => {
        logger.error({ e, tenantId }, "no se pudo reconectar");
        this.reintentar(tenantId, intento + 1);
      });
    }, wait);
    this.reintentos.set(tenantId, t);
  }

  /** After a few minutes cut off, the panel shows it (and the team is notified). */
  private async avisarSiSigueCortado(tenantId: string, mensajeActual: string | null) {
    const desde = this.caidaDesde.get(tenantId);
    if (!desde || Date.now() - desde < AVISAR_CORTE_MS) return;
    if (mensajeActual === MENSAJE_CORTE) return;
    await this.update(tenantId, { error_message: MENSAJE_CORTE });
  }

  /** Empieza de cero: borra lo anterior y deja que llegue un QR nuevo. */
  async link(tenantId: string) {
    if (this.isConnected(tenantId)) return;

    await this.stop(tenantId);
    await clearAuthState(this.supabase, tenantId);
    this.qrCount.set(tenantId, 0);

    await this.supabase.from("baileys_sessions").upsert(
      {
        tenant_id: tenantId,
        status: "connecting",
        qr_code: null,
        phone_number: null,
        error_message: null,
        linked_at: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "tenant_id" },
    );

    await this.start(tenantId);
  }

  async unlink(tenantId: string) {
    this.cancelarReintento(tenantId);
    const entry = this.entries.get(tenantId);
    if (entry) {
      entry.closing = true;
      // `logout` le avisa al teléfono, que saca el dispositivo de su lista.
      await entry.socket.logout().catch(() => entry.socket.end(undefined));
      this.entries.delete(tenantId);
    }
    await clearAuthState(this.supabase, tenantId);
    await this.update(tenantId, {
      status: "disconnected",
      qr_code: null,
      error_message: null,
    });
  }

  /**
   * Manda un texto. Devuelve `permanent` cuando reintentar no cambia nada,
   * con la misma idea que el emisor usa para Meta.
   */
  async send(
    tenantId: string,
    phone: string,
    text: string,
  ): Promise<{ ok: boolean; messageId?: string; error?: string; permanent?: boolean }> {
    const entry = this.entries.get(tenantId);
    if (!entry || !this.isConnected(tenantId)) {
      // Linked but not open here: try to bring it back now, not in five minutes.
      if (!entry && !this.reintentos.has(tenantId)) {
        const { data } = await this.supabase
          .from("baileys_sessions")
          .select("status")
          .eq("tenant_id", tenantId)
          .maybeSingle();
        if (data?.status === "connected") this.reintentar(tenantId, 1, 0);
      }
      return { ok: false, error: "El WhatsApp del negocio no está conectado." };
    }

    const digits = phone.replace(/\D/g, "");
    // Preguntarle a WhatsApp por el número resuelve solo el 9 de los
    // celulares argentinos: devuelve la dirección real, con o sin él.
    const [found] = (await entry.socket.onWhatsApp(digits)) ?? [];
    if (!found?.exists) {
      return { ok: false, error: "Ese número no tiene WhatsApp.", permanent: true };
    }

    // «Escribiendo…» un par de segundos, como una persona.
    await entry.socket.presenceSubscribe(found.jid).catch(() => {});
    await entry.socket.sendPresenceUpdate("composing", found.jid).catch(() => {});
    await new Promise((r) => setTimeout(r, 1200 + Math.random() * 1800));
    await entry.socket.sendPresenceUpdate("paused", found.jid).catch(() => {});

    const sent = await entry.socket.sendMessage(found.jid, { text });

    await this.update(tenantId, { last_message_sent_at: new Date().toISOString() });
    return { ok: true, messageId: sent?.key.id ?? undefined };
  }

  private async stop(tenantId: string) {
    this.cancelarReintento(tenantId);
    const entry = this.entries.get(tenantId);
    if (!entry) return;
    entry.closing = true;
    entry.socket.end(undefined);
    this.entries.delete(tenantId);
  }

  private async start(tenantId: string, retries = 0, recienVinculado = false) {
    const { state, saveCreds } = await useSupabaseAuthState(this.supabase, tenantId);
    const { version } = await fetchLatestBaileysVersion().catch(() => ({
      version: undefined,
    }));

    const socket = makeWASocket({
      version,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger),
      },
      logger,
      // Es el nombre que aparece en «Dispositivos vinculados» del teléfono.
      browser: Browsers.macOS("Dlay Agenda"),
      // Si figuramos «en línea», el teléfono deja de sonar con los mensajes
      // que le llegan al negocio. Tiene que seguir sonando.
      markOnlineOnConnect: false,
      // No pedimos el historial completo: sólo mandamos recordatorios. Lo
      // mínimo sí hay que dejarlo pasar, porque de ahí Baileys aprende a qué
      // dirección interna (LID) corresponde cada número; cortarlo del todo
      // deja la sesión inestable, y lo avisa con un DANGER en los logs.
      syncFullHistory: false,
    });

    const entry: Entry = {
      socket,
      // `creds.me` aparece cuando el teléfono aprobó el vínculo. Ojo: NO es
      // `creds.registered`, que Baileys sólo marca al vincular con código
      // numérico. Con QR queda en false para siempre, y usarlo hacía que
      // después de cada reinicio un corte se tomara por «venció el código».
      paired: Boolean(state.creds.me?.id),
      closing: false,
      retries,
      recienVinculado,
    };
    this.entries.set(tenantId, entry);

    socket.ev.on("creds.update", () => {
      saveCreds().catch((e) => logger.error({ e, tenantId }, "no se guardaron las credenciales"));
    });

    socket.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        const count = (this.qrCount.get(tenantId) ?? 0) + 1;
        this.qrCount.set(tenantId, count);
        if (count > MAX_QR) {
          entry.closing = true;
          socket.end(undefined);
          this.entries.delete(tenantId);
          await this.update(tenantId, {
            status: "disconnected",
            qr_code: null,
            error_message: "Nadie escaneó el código a tiempo. Generá uno nuevo.",
          });
          return;
        }
        await this.update(tenantId, { status: "connecting", qr_code: qr });
      }

      if (connection === "open") {
        // Si todavía no estaba emparejado, esto es el escaneo: queda la fecha.
        // Las reconexiones posteriores no la tocan.
        const recienEscaneado = !entry.paired || entry.recienVinculado;
        entry.paired = true;
        entry.recienVinculado = false;
        entry.retries = 0;
        this.qrCount.delete(tenantId);
        this.caidaDesde.delete(tenantId);
        await this.update(tenantId, {
          status: "connected",
          qr_code: null,
          error_message: null,
          phone_number: socket.user ? `+${jidDecode(socket.user.id)?.user ?? ""}` : null,
          last_connected_at: new Date().toISOString(),
          ...(recienEscaneado && { linked_at: new Date().toISOString() }),
        });
      }

      if (connection === "close") {
        if (this.entries.get(tenantId) === entry) this.entries.delete(tenantId);
        if (entry.closing) return;

        const code = (lastDisconnect?.error as { output?: { statusCode?: number } })
          ?.output?.statusCode;

        if (code === DisconnectReason.loggedOut) {
          // Lo sacaron desde el teléfono. Las llaves ya no sirven.
          await clearAuthState(this.supabase, tenantId);
          await this.update(tenantId, {
            status: "disconnected",
            qr_code: null,
            error_message: "Se desvinculó desde el teléfono. Vinculalo de nuevo.",
          });
          await this.avisarCaida(tenantId, "se desvinculó desde el teléfono");
          return;
        }

        if (code === DisconnectReason.connectionReplaced) {
          // Otra copia del servidor tomó la sesión. Pelear por ella hace que
          // WhatsApp las corte a las dos.
          //
          // Almost always it's the new copy of this same server taking over
          // during an update: it connects a second later. So wait a little
          // and only report it if nobody took over; otherwise the business
          // gets a «your WhatsApp disconnected» for nothing (2026-12-07).
          const corte = Date.now();
          await new Promise((r) => setTimeout(r, RELEVO_MS));
          const { data: fila } = await this.supabase
            .from("baileys_sessions")
            .select("status, last_connected_at")
            .eq("tenant_id", tenantId)
            .maybeSingle();
          const relevado =
            fila?.status === "connected" &&
            fila.last_connected_at &&
            new Date(fila.last_connected_at as string).getTime() > corte - 5_000;
          if (relevado) return;

          await this.update(tenantId, {
            status: "error",
            error_message: "La sesión se abrió en otro servidor.",
          });
          await this.avisarCaida(tenantId, "la sesión se abrió en otro servidor");
          return;
        }

        if (!entry.paired && code !== DisconnectReason.restartRequired) {
          await this.update(tenantId, {
            status: "disconnected",
            qr_code: null,
            error_message: "El código venció. Generá uno nuevo.",
          });
          return;
        }

        // `restartRequired` llega siempre justo después de escanear: es
        // normal. Cualquier otro corte, se reintenta con espera creciente.
        const reinicio = code === DisconnectReason.restartRequired;
        const next = reinicio ? 0 : entry.retries + 1;
        if (!reinicio && !this.caidaDesde.has(tenantId)) this.caidaDesde.set(tenantId, Date.now());
        // Si el reinicio llega antes de haber abierto nunca, es el del escaneo.
        const vieneDeEscaneo = reinicio && (!entry.paired || entry.recienVinculado);
        if (vieneDeEscaneo) {
          setTimeout(() => {
            this.start(tenantId, 0, true).catch((e) => {
              logger.error({ e, tenantId }, "no se pudo reconectar");
              this.reintentar(tenantId, 1);
            });
          }, 0);
        } else {
          // Before, an attempt that threw (the database didn't answer, the
          // network blinked) was logged and never tried again, while the panel
          // kept saying «Conectado». Now it keeps trying, with a growing wait.
          this.reintentar(tenantId, next, next === 0 ? 0 : undefined);
        }
      }
    });
  }

  /**
   * Avisa por WhatsApp, desde el número de Dlay, que un negocio se quedó sin
   * conexión: al número del negocio y, si está cargado, al de quien atiende
   * Dlay. La notificación de la app sólo le llega a quien la activó; un
   * WhatsApp lo lee cualquiera.
   *
   * Nunca rompe nada: si Dlay mismo es el que se cayó, o no está conectado,
   * no hay desde dónde mandarlo y queda el aviso del panel.
   */
  private async avisarCaida(tenantId: string, motivo: string) {
    const desde = process.env.DLAY_TENANT_ID;
    if (!desde || desde === tenantId || !this.isConnected(desde)) return;

    try {
      const [{ data: negocio }, { data: sesion }] = await Promise.all([
        this.supabase.from("tenants").select("name").eq("id", tenantId).maybeSingle(),
        this.supabase.from("baileys_sessions").select("phone_number").eq("tenant_id", tenantId).maybeSingle(),
      ]);
      const nombre = negocio?.name ?? "tu negocio";

      if (sesion?.phone_number) {
        await this.send(
          desde,
          sesion.phone_number,
          `Hola! Te escribimos de Dlay Agenda. El WhatsApp de ${nombre} se desconectó ` +
            "de la agenda, así que los recordatorios no están saliendo. Para volver a " +
            "conectarlo entrá a Ajustes → WhatsApp y escaneá el código, como en WhatsApp " +
            "Web. Si lo desvinculaste a propósito, ignorá este mensaje.",
        );
      }

      // Se carga como se dicta, «3584123456»: el 549 lo ponemos acá.
      const soporte = process.env.AVISOS_TELEFONO?.replace(/\D/g, "");
      if (soporte) {
        await this.send(
          desde,
          soporte.startsWith("54") ? soporte : `549${soporte}`,
          `Se cayó el WhatsApp de ${nombre} (${sesion?.phone_number ?? "sin número"}): ${motivo}.`,
        );
      }
    } catch (e) {
      logger.error({ e, tenantId }, "no se pudo avisar la caída");
    }
  }

  private cancelarReintento(tenantId: string) {
    const t = this.reintentos.get(tenantId);
    if (t) clearTimeout(t);
    this.reintentos.delete(tenantId);
    this.caidaDesde.delete(tenantId);
  }

  private async update(tenantId: string, fields: Record<string, unknown>) {
    const { error } = await this.supabase
      .from("baileys_sessions")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("tenant_id", tenantId);
    if (error) logger.error({ error, tenantId }, "no se actualizó la sesión");
  }
}
