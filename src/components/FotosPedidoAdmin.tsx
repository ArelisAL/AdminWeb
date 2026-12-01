import { useEffect, useState } from "react";
import {
  listarFotosPedido,
  mensajeError,
  obtenerFotoPedido,
  type FotoPedido,
} from "../api/client";

const ETIQUETA_ESTADO: Record<string, string> = {
  EN_PROCESO: "En proceso",
  TERMINADO: "Terminado",
};

/**
 * Fotos del trabajo que la costurera tomó desde la app (01/12/2026).
 * Solo consulta; cada foto se pide aparte porque no es pública.
 */
export default function FotosPedidoAdmin({ codigo }: { codigo: string }) {
  const [fotos, setFotos] = useState<FotoPedido[] | null>(null);
  const [imagenes, setImagenes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setFotos(null);
    setImagenes({});
    setError(null);
    listarFotosPedido(codigo)
      .then(async (lista) => {
        if (!vigente) return;
        setFotos(lista);
        for (const foto of lista) {
          const imagen = await obtenerFotoPedido(codigo, foto.id);
          if (!vigente) return;
          setImagenes((actuales) => ({ ...actuales, [foto.id]: imagen }));
        }
      })
      .catch((e: unknown) => {
        if (vigente) setError(mensajeError(e));
      });
    return () => {
      vigente = false;
    };
  }, [codigo]);

  if (error)
    return (
      <p className="fc-small" role="alert">
        {error}
      </p>
    );
  if (fotos === null) return <p aria-live="polite">Cargando fotos…</p>;
  if (fotos.length === 0)
    return (
      <p className="fc-small">
        La costurera todavía no agregó fotos del trabajo de {codigo}.
      </p>
    );
  return (
    <ul className="fc-fotos-color" aria-label={`Fotos del pedido ${codigo}`}>
      {fotos.map((foto) => (
        <li key={foto.id} className="fc-foto-color">
          <div className="fc-foto-color__foto">
            {imagenes[foto.id] ? (
              <img
                src={imagenes[foto.id]}
                alt={`Foto del pedido ${codigo} tomada por ${foto.subida_por_nombre}`}
              />
            ) : (
              <span className="fc-small">Cargando…</span>
            )}
          </div>
          <span className="fc-small">
            {ETIQUETA_ESTADO[foto.estado_pedido] ?? foto.estado_pedido} ·{" "}
            {new Date(foto.creada_en).toLocaleDateString("es-EC")} ·{" "}
            {foto.subida_por_nombre}
          </span>
          {foto.nota && <span className="fc-small">{foto.nota}</span>}
        </li>
      ))}
    </ul>
  );
}
