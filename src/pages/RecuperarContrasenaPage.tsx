import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { mensajeError, solicitarRecuperacion } from "../api/client";
import logo from "../assets/logo-fran-costuras.png";
import IconoFC from "../components/IconoFC";

/** Pide el enlace de recuperación (solo cuentas de administración). */
export default function RecuperarContrasenaPage() {
  const [email, setEmail] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    try {
      setMensaje(await solicitarRecuperacion(email));
    } catch (e) {
      const estado = (e as { response?: { status?: number } })?.response
        ?.status;
      setError(
        estado === 429
          ? "Hiciste demasiadas solicitudes. Espera un momento e inténtalo de nuevo."
          : mensajeError(e),
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="auth-page auth-page-admin">
      <section className="auth-story" aria-label="Fran-Costuras administración">
        <div className="auth-logo-card">
          <img src={logo} alt="Fran-Costuras — Diseña, Cose, Crea" />
        </div>
      </section>
      <div className="auth-form-panel">
        <section className="auth-card" aria-labelledby="recuperar-title">
          <div className="auth-pill">
            <IconoFC nombre="candado" size={14} /> RECUPERAR ACCESO
          </div>
          <h1 id="recuperar-title" className="auth-title">
            ¿Olvidaste tu contraseña?
          </h1>
          <p className="auth-subtitle">
            Escribe el correo de la cuenta de administración. Te enviaremos un
            enlace para crear una contraseña nueva.
          </p>
          {mensaje ? (
            <div className="auth-notice" role="status">
              <IconoFC nombre="cheque" size={18} />
              <p>{mensaje}</p>
            </div>
          ) : (
            <form onSubmit={enviar} className="auth-form">
              <label htmlFor="email">Correo electrónico</label>
              <div className="auth-control">
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@ejemplo.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={cargando}
                />
              </div>
              <button className="auth-submit" disabled={cargando}>
                {cargando ? "Enviando…" : "Enviar enlace"}
              </button>
            </form>
          )}
          {error && (
            <div className="auth-error" role="alert">
              <IconoFC nombre="alerta" size={16} />
              <span>{error}</span>
            </div>
          )}
          <p className="auth-link-row">
            <Link to="/login">Volver al inicio de sesión</Link>
          </p>
        </section>
        <div className="auth-footnote">
          <IconoFC nombre="candado" size={16} /> Recepción y costura: pide a la
          administradora que restablezca tu contraseña.
        </div>
      </div>
    </main>
  );
}
