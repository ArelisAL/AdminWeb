import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  editarTela,
  mensajeError,
  obtenerImagenColor,
  obtenerImagenTela,
  quitarImagenColor,
  quitarImagenTela,
  subirImagenColor,
  subirImagenTela,
  type ColorTela,
  type Tela,
} from "../api/client";
import IconoFC from "../components/IconoFC";

const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;
const LADO_MAXIMO = 1600;

/**
 * Ayuda de presentación: si la foto pesa más de 2 MB la reduce en el
 * navegador (JPG, lado mayor 1600 px) antes de subirla. La API vuelve a
 * validar el tipo y el tamaño.
 */
async function prepararImagen(archivo: File): Promise<Blob> {
  if (archivo.size <= MAX_BYTES) return archivo;
  const mapa = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(mapa.width * escala);
  lienzo.height = Math.round(mapa.height * escala);
  lienzo.getContext("2d")?.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob(
      (blob) =>
        blob
          ? resolver(blob)
          : rechazar(new Error("No se pudo leer la imagen.")),
      "image/jpeg",
      0.85,
    ),
  );
}

/** Foto de un color ya guardado de la tela (pedido de la cliente, 01/12/2026). */
function FotoColor({
  tela,
  color,
  guardando,
  alGuardar,
}: {
  tela: Tela;
  color: ColorTela;
  guardando: boolean;
  alGuardar: (accion: () => Promise<Tela>, mensaje: string) => Promise<void>;
}) {
  const [imagen, setImagen] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setImagen(null);
    if (!color.tiene_imagen) return;
    obtenerImagenColor(tela.id, color.id)
      .then((datos) => {
        if (vigente) setImagen(datos);
      })
      .catch(() => {
        if (vigente) setImagen(null);
      });
    return () => {
      vigente = false;
    };
  }, [tela.id, color.id, color.tiene_imagen, color.imagen_actualizada_en]);

  async function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    if (!TIPOS_IMAGEN.includes(archivo.type)) {
      await alGuardar(
        () => Promise.reject(new Error("La imagen debe ser JPG, PNG o WebP.")),
        "",
      );
      return;
    }
    await alGuardar(
      async () =>
        subirImagenColor(tela.id, color.id, await prepararImagen(archivo)),
      `Foto de «${color.nombre}» guardada.`,
    );
  }

  const idEntrada = `imagen-color-${tela.id}-${color.id}`;
  return (
    <li className="fc-foto-color">
      <div className="fc-foto-color__foto">
        {imagen ? (
          <img
            src={imagen}
            alt={`Tela ${tela.nombre} en color ${color.nombre}`}
          />
        ) : (
          <span className="fc-small">
            {color.tiene_imagen ? "Cargando…" : "Sin foto"}
          </span>
        )}
      </div>
      <strong>{color.nombre}</strong>
      <div className="d-flex flex-wrap gap-1">
        <label
          className={`btn btn-sm btn-outline-primary mb-0${guardando ? " disabled" : ""}`}
          htmlFor={idEntrada}
        >
          {color.tiene_imagen ? "Cambiar foto" : "Agregar foto"}
        </label>
        <input
          id={idEntrada}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={`Foto del color ${color.nombre}`}
          disabled={guardando}
          onChange={(e) => void elegir(e)}
        />
        {color.tiene_imagen && (
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={guardando}
            aria-label={`Quitar foto del color ${color.nombre}`}
            onClick={() => {
              if (!window.confirm(`¿Quitar la foto de «${color.nombre}»?`))
                return;
              void alGuardar(
                () => quitarImagenColor(tela.id, color.id),
                `Foto de «${color.nombre}» quitada.`,
              );
            }}
          >
            Quitar
          </button>
        )}
      </div>
    </li>
  );
}

export default function FichaTela({
  tela,
  alActualizar,
  alCerrar,
}: {
  tela: Tela;
  alActualizar: (tela: Tela) => void;
  alCerrar: () => void;
}) {
  const [imagen, setImagen] = useState<string | null>(null);
  const [cargandoImagen, setCargandoImagen] = useState(false);
  const [colores, setColores] = useState<string[]>(tela.colores_disponibles);
  const [nuevoColor, setNuevoColor] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    setColores(tela.colores_disponibles);
    setNuevoColor("");
    setError(null);
    setMensaje(null);
  }, [tela.id, tela.colores_disponibles]);

  useEffect(() => {
    let vigente = true;
    setImagen(null);
    if (!tela.tiene_imagen) return;
    setCargandoImagen(true);
    obtenerImagenTela(tela.id)
      .then((datos) => {
        if (vigente) setImagen(datos);
      })
      .catch((e: unknown) => {
        if (vigente) setError(mensajeError(e));
      })
      .finally(() => {
        if (vigente) setCargandoImagen(false);
      });
    return () => {
      vigente = false;
    };
  }, [tela.id, tela.tiene_imagen, tela.imagen_actualizada_en]);

  async function elegirImagen(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    setError(null);
    setMensaje(null);
    if (!TIPOS_IMAGEN.includes(archivo.type)) {
      setError("La imagen debe ser JPG, PNG o WebP.");
      return;
    }
    setGuardando(true);
    try {
      const actualizada = await subirImagenTela(
        tela.id,
        await prepararImagen(archivo),
      );
      alActualizar(actualizada);
      setMensaje("Imagen guardada.");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function quitarImagen() {
    if (!window.confirm(`¿Quitar la imagen de ${tela.nombre}?`)) return;
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      alActualizar(await quitarImagenTela(tela.id));
      setMensaje("Imagen quitada.");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  function agregarColor(evento: FormEvent) {
    evento.preventDefault();
    const limpio = nuevoColor.trim();
    if (!limpio) return;
    if (
      !colores.some((color) => color.toLowerCase() === limpio.toLowerCase())
    ) {
      setColores((actuales) => [...actuales, limpio]);
    }
    setNuevoColor("");
  }

  async function guardarColores() {
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      const actualizada = await editarTela(tela.id, {
        colores_disponibles: colores,
      });
      alActualizar(actualizada);
      setMensaje("Colores guardados.");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function guardarFotoColor(accion: () => Promise<Tela>, texto: string) {
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      alActualizar(await accion());
      setMensaje(texto);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  const coloresGuardados = tela.colores ?? [];
  const coloresCambiaron =
    colores.join("\u0000") !== tela.colores_disponibles.join("\u0000");

  return (
    <section className="fc-panel fc-ficha-tela" aria-labelledby="ficha-tela">
      <div className="fc-ficha-tela__cabecera">
        <h2 id="ficha-tela" className="fc-panel__heading">
          {tela.nombre}
        </h2>
        <button
          type="button"
          className="fc-link-btn"
          onClick={alCerrar}
          aria-label="Cerrar ficha de la tela"
        >
          Cerrar
        </button>
      </div>
      <p className="fc-small mb-0">
        Color principal: {tela.color} · {tela.metros_disponibles} m
      </p>
      {error && (
        <div className="alert alert-danger fc-alert" role="alert">
          <IconoFC nombre="alerta" size={18} />
          <span>{error}</span>
        </div>
      )}
      {mensaje && (
        <div className="alert alert-success fc-alert" role="status">
          <IconoFC nombre="cheque" size={18} />
          <span>{mensaje}</span>
        </div>
      )}

      <h3 className="fc-panel__subheading">Imagen de la tela</h3>
      <div className="fc-ficha-tela__foto">
        {imagen ? (
          <img src={imagen} alt={`Tela ${tela.nombre}`} />
        ) : (
          <span className="fc-small">
            {cargandoImagen ? "Cargando imagen…" : "Sin imagen todavía."}
          </span>
        )}
      </div>
      <div className="d-flex flex-wrap gap-2">
        <label
          className={`btn btn-outline-primary fc-btn-icon mb-0${guardando ? " disabled" : ""}`}
          htmlFor={`imagen-tela-${tela.id}`}
        >
          <IconoFC nombre="mas" size={16} />
          {tela.tiene_imagen ? "Cambiar imagen" : "Agregar imagen"}
        </label>
        <input
          id={`imagen-tela-${tela.id}`}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={guardando}
          onChange={(e) => void elegirImagen(e)}
        />
        {tela.tiene_imagen && (
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={guardando}
            onClick={() => void quitarImagen()}
          >
            Quitar imagen
          </button>
        )}
      </div>
      <p className="fc-small">JPG, PNG o WebP. Máximo 2 MB.</p>

      <h3 className="fc-panel__subheading">Colores disponibles</h3>
      {colores.length === 0 ? (
        <p className="fc-small">Aún no hay colores registrados.</p>
      ) : (
        <ul className="fc-colores" aria-label="Colores disponibles">
          {colores.map((color) => (
            <li key={color} className="fc-tag fc-colores__item">
              {color}
              <button
                type="button"
                className="fc-colores__quitar"
                aria-label={`Quitar color ${color}`}
                onClick={() =>
                  setColores((actuales) => actuales.filter((c) => c !== color))
                }
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="fc-inline-form" onSubmit={agregarColor}>
        <label className="visually-hidden" htmlFor={`color-nuevo-${tela.id}`}>
          Nuevo color
        </label>
        <input
          id={`color-nuevo-${tela.id}`}
          className="form-control form-control-sm"
          placeholder="Ej. Azul marino"
          maxLength={40}
          value={nuevoColor}
          onChange={(e) => setNuevoColor(e.target.value)}
        />
        <button className="btn btn-sm btn-outline-primary" type="submit">
          Añadir
        </button>
      </form>
      <button
        type="button"
        className="btn btn-primary w-100"
        disabled={guardando || !coloresCambiaron}
        onClick={() => void guardarColores()}
      >
        {guardando ? "Guardando…" : "Guardar colores"}
      </button>

      <h3 className="fc-panel__subheading">Foto de cada color</h3>
      <p className="fc-small">
        Agrega una foto por color para ver cómo se ve cada uno. Guarda primero
        los colores nuevos. Si quitas un color, se borra también su foto.
      </p>
      {coloresGuardados.length === 0 ? (
        <p className="fc-small">Guarda al menos un color para agregar fotos.</p>
      ) : (
        <ul className="fc-fotos-color" aria-label="Fotos por color">
          {coloresGuardados.map((color) => (
            <FotoColor
              key={color.id}
              tela={tela}
              color={color}
              guardando={guardando}
              alGuardar={guardarFotoColor}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
