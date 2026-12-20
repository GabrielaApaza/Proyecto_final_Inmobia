import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ErrorApi } from "@/lib/http";
import { useAuth } from "@/lib/auth/AuthContext";
import { convertirCliente, type ClienteApi } from "@/types/crm";

/** GET autenticado con caché compartida entre pantallas. */
export function useApi<T>(ruta: string | null) {
  const { usuario } = useAuth();
  return useQuery({
    queryKey: [ruta, usuario?.email],
    queryFn: () => apiFetch<T>(ruta as string),
    enabled: Boolean(ruta && usuario?.token),
    staleTime: 60_000,
    retry: (intentos, error) => intentos < 1 && !(error instanceof ErrorApi && [401, 403, 404].includes(error.status)),
  });
}

/** POST autenticado que refresca las consultas indicadas al terminar. */
export function useApiPost<TRespuesta = unknown>(invalidar: string[] = []) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ ruta, cuerpo }: { ruta: string; cuerpo?: unknown }) =>
      apiFetch<TRespuesta>(ruta, { method: "POST", body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }),
    onSuccess: () => {
      invalidar.forEach((ruta) => cliente.invalidateQueries({ queryKey: [ruta] }));
    },
  });
}

/** Cartera de clientes con etiquetas en español (para el copiloto y los resúmenes). */
export function useCartera() {
  const consulta = useApi<ClienteApi[]>("/api/v1/clientes");
  const clientes = useMemo(() => (consulta.data ?? []).map(convertirCliente), [consulta.data]);
  return { ...consulta, clientes };
}
