import { empresa } from "@/data/mockData";

export function enlaceWhatsAppAraca(mensaje: string): string {
  const numero = empresa.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
