import { empresa } from "@/lib/catalogo";

export function enlaceWhatsAppAraca(mensaje: string): string {
  const numero = empresa.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function contextoConversacionParaContacto(
  mensajes: { role: "usuario" | "asistente"; content: string }[]
): string {
  return mensajes
    .slice(-12)
    .map((mensaje) => `${mensaje.role === "usuario" ? "Cliente" : "Asistente"}: ${mensaje.content}`)
    .join("\n")
    .slice(-1800);
}
