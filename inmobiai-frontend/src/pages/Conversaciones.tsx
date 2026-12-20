import { PageHeader } from "@/components/ui";
import WhatsAppInbox from "@/components/whatsapp/WhatsAppInbox";

export default function Conversaciones() {
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Seguimiento comercial"
        title="Conversaciones"
        subtitle="Revisa lo importante de cada contacto y decide a quién dar seguimiento hoy."
      />

      <WhatsAppInbox />

    </div>
  );
}
