import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import type { Uso } from "@/modules/homologacion/costo";

/**
 * Llamadas a Claude con salida estructurada (Zod) y registro de consumo por llamada (A2).
 * Se usa el SDK oficial de Anthropic y no AI Gateway porque el procesamiento por lotes (50 % menos)
 * y los documentos PDF nativos solo están en la API directa.
 */

export const MODELOS = {
  extraerNotas: "claude-sonnet-5-5",     // precisión en notas: un error aquí se arrastra a todo
  extraerContenidos: "claude-haiku-5-5", // volumen alto, tarea de transcripción
  preseleccion: "claude-haiku-5-5",
  juez: "claude-sonnet-5-5",             // reservar Opus 5.5 para baja confianza cuando la evaluación lo justifique
} as const;

export const iaConfigurada = () => Boolean(process.env.ANTHROPIC_API_KEY);

let cliente: Anthropic | null = null;
const obtenerCliente = () => (cliente ??= new Anthropic());

export class ErrorIA extends Error {}

export type Adjunto =
  | { tipo: "pdf"; base64: string }
  | { tipo: "imagen"; base64: string; mime: "image/png" | "image/jpeg" | "image/webp" | "image/gif" }
  | { tipo: "texto"; texto: string; titulo?: string };

type Opciones<T extends z.ZodType> = {
  modelo: string;
  sistema: string;
  instruccion: string;
  adjuntos?: Adjunto[];
  esquema: T;
  esfuerzo?: "low" | "medium" | "high";
  maxTokens?: number;
  /** Se llama con el consumo real de la llamada, para guardarlo en consumo_ia. */
  alConsumir?: (uso: Uso) => Promise<void> | void;
};

function bloque(a: Adjunto): Anthropic.Beta.BetaContentBlockParam {
  if (a.tipo === "pdf") return { type: "document", source: { type: "base64", media_type: "application/pdf", data: a.base64 } };
  if (a.tipo === "imagen") return { type: "image", source: { type: "base64", media_type: a.mime, data: a.base64 } };
  return { type: "document", source: { type: "text", media_type: "text/plain", data: a.texto }, title: a.titulo };
}

export async function llamarConEsquema<T extends z.ZodType>(o: Opciones<T>): Promise<z.infer<T>> {
  const conFallback = o.modelo === "claude-sonnet-5-5" || o.modelo === "claude-opus-5-5";
  const respuesta = await obtenerCliente().beta.messages.parse({
    model: o.modelo,
    // < 21.000 para no exigir streaming; un documento que no cabe se reporta y se divide.
    max_tokens: o.maxTokens ?? 16000,
    system: [{ type: "text", text: o.sistema, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: [...(o.adjuntos ?? []).map(bloque), { type: "text", text: o.instruccion }] }],
    output_config: { effort: o.esfuerzo ?? "medium", format: betaZodOutputFormat(o.esquema) },
    // Si un clasificador de seguridad rechaza la petición, la API la reintenta en otro modelo.
    ...(conFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
  });

  await o.alConsumir?.({
    modelo: respuesta.model,
    tokens_entrada: (respuesta.usage.input_tokens ?? 0) + (respuesta.usage.cache_creation_input_tokens ?? 0),
    tokens_salida: respuesta.usage.output_tokens ?? 0,
    tokens_cache_lectura: respuesta.usage.cache_read_input_tokens ?? 0,
  });

  if (respuesta.stop_reason === "refusal") throw new ErrorIA("El modelo no procesó este documento (rechazo de seguridad).");
  if (respuesta.stop_reason === "max_tokens") throw new ErrorIA("El documento es demasiado largo para leerlo en una sola pasada. Divídelo en partes.");
  if (!respuesta.parsed_output) throw new ErrorIA("La respuesta del modelo no tuvo el formato esperado.");
  return respuesta.parsed_output as z.infer<T>;
}
