import { useEffect, useState } from "react";
import { obtenerImagenTela, type OpcionTelaConsumo } from "../api/client";

/** Foto y colores de la tela escogida en un consumo (solo presentación). */
export default function VistaTelaElegida({
  tela,
}: {
  tela: OpcionTelaConsumo;
}) {
  const [imagen, setImagen] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vigente = true;
    setImagen(null);
    setFallo(false);
    if (!tela.tiene_imagen) return;
    obtenerImagenTela(tela.id)
      .then((datos) => {
        if (vigente) setImagen(datos);
      })
      .catch(() => {
        if (vigente) setFallo(true);
      });
    return () => {
      vigente = false;
    };
  }, [tela.id, tela.tiene_imagen, tela.imagen_actualizada_en]);

  return (
    <div className="fc-tela-elegida">
      <div className="fc-tela-elegida__foto">
        {imagen ? (
          <img src={imagen} alt={`Tela ${tela.nombre}`} />
        ) : (
          <span className="fc-small">
            {!tela.tiene_imagen
              ? "Sin imagen"
              : fallo
                ? "No se pudo cargar la imagen"
                : "Cargando imagen…"}
          </span>
        )}
      </div>
      <div className="fc-tela-elegida__datos">
        <strong>
          {tela.nombre} · {tela.color}
        </strong>
        <small className="fc-small">
          {tela.metros_disponibles} m disponibles
        </small>
        {tela.colores_disponibles.length > 0 && (
          <ul className="fc-colores" aria-label="Colores disponibles">
            {tela.colores_disponibles.map((color) => (
              <li key={color} className="fc-tag fc-colores__item">
                {color}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
