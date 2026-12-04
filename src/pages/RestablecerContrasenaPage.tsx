import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { mensajeError, restablecerConEnlace } from "../api/client";
import logo from "../assets/logo-fran-costuras.png";
import IconoFC from "../components/IconoFC";

/** Recibe el enlace del correo (uid y token) y fija la contraseña nueva. */
export default function RestablecerContrasenaPage() {
  const [parametros] = useSearchParams();
  const uid = parametros.get("uid") ?? "";
  const token = parametros.get("token") ?? "";
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<string | null>(null);

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setError(null);
    if (nueva !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setCargando(true);
    try {
      setListo(await restablecerConEnlace(uid, token, nueva));
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  };

  const enlaceIncompleto = !uid || !token;

  return (
    <main className="auth-page auth-page-admin">
      <section className="auth-story" aria-label="Fran-Costuras administración">
        <div className="auth-logo-card">
          <img src={logo} alt="Fran-Costuras — Diseña, Cose, Crea" />
        </div>
      </section>
      <div className="auth-form-panel">
        <section className="auth-card" aria-labelledby="restablecer-title">
          <div className="auth-pill">
            <IconoFC nombre="candado" size={14} /> NUEVA CONTRASEÑA
          </div>
          <h1 id="restablecer-title" className="auth-title">
            Crea tu contraseña nueva
          </h1>
          {listo ? (
            <>
              <div className="auth-notice" role="status">
                <IconoFC nombre="cheque" size={18} />
                <p>{listo}</p>
              </div>
              <Link className="auth-submit" to="/login">
                Ir al inicio de sesión
              </Link>
            </>
          ) : enlaceIncompleto ? (
            <div className="auth-error" role="alert">
              <IconoFC nombre="alerta" size={16} />
              <span>
                El enlace está incompleto. Ábrelo de nuevo desde el correo o
                solicita uno nuevo.
              </span>
            </div>
          ) : (
            <form onSubmit={enviar} className="auth-form">
              <label htmlFor="nueva-contrasena">Nueva contraseña</label>
              <div className="auth-control">
                <input
                  id="nueva-contrasena"
                  type={mostrar ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={nueva}
                  onChange={(e) => setNueva(e.target.value)}
                  disabled={cargando}
                />
                <button
                  className="auth-toggle"
                  type="button"
                  onClick={() => setMostrar((visible) => !visible)}
                  aria-label={
                    mostrar ? "Ocultar contraseñas" : "Mostrar contraseñas"
                  }
                  aria-pressed={mostrar}
                >
                  {mostrar ? "Ocultar" : "Mostrar"}
                </button>
              </div>
              <label htmlFor="confirmar-contrasena">Repite la contraseña</label>
              <div className="auth-control">
                <input
                  id="confirmar-contrasena"
                  type={mostrar ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={confirmacion}
                  onChange={(e) => setConfirmacion(e.target.value)}
                  disabled={cargando}
                />
              </div>
              <p className="auth-hint">
                Mínimo 10 caracteres, que no sea solo números ni se parezca a tu
                nombre o correo.
              </p>
              <button className="auth-submit" disabled={cargando}>
                {cargando ? "Guardando…" : "Guardar contraseña"}
              </button>
            </form>
          )}
          {error && (
            <div className="auth-error" role="alert">
              <IconoFC nombre="alerta" size={16} />
              <span>{error}</span>
            </div>
          )}
          {!listo && (
            <p className="auth-link-row">
              <Link to="/recuperar-contrasena">Solicitar un enlace nuevo</Link>
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
