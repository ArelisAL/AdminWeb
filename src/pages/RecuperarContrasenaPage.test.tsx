// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restablecerConEnlace, solicitarRecuperacion } from "../api/client";
import RecuperarContrasenaPage from "./RecuperarContrasenaPage";
import RestablecerContrasenaPage from "./RestablecerContrasenaPage";

vi.mock("../api/client", () => ({
  mensajeError: (error: Error) => error.message,
  solicitarRecuperacion: vi.fn(),
  restablecerConEnlace: vi.fn(),
}));

const solicitarApi = vi.mocked(solicitarRecuperacion);
const restablecerApi = vi.mocked(restablecerConEnlace);

describe("Recuperación de contraseña de la administradora", () => {
  afterEach(() => cleanup());
  beforeEach(() => vi.clearAllMocks());

  it("muestra el mensaje genérico de la API tras pedir el enlace", async () => {
    solicitarApi.mockResolvedValueOnce(
      "Si el correo pertenece… revisa tu correo",
    );
    render(
      <MemoryRouter>
        <RecuperarContrasenaPage />
      </MemoryRouter>,
    );
    await userEvent.type(
      screen.getByLabelText(/Correo electrónico/i),
      "admin@example.com",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Enviar enlace/i }),
    );
    expect((await screen.findByRole("status")).textContent).toMatch(
      /revisa tu correo/i,
    );
    expect(solicitarApi).toHaveBeenCalledWith("admin@example.com");
  });

  it("usa el uid y el token del enlace y no envía si no coinciden", async () => {
    restablecerApi.mockResolvedValueOnce("Tu contraseña se actualizó.");
    render(
      <MemoryRouter
        initialEntries={["/restablecer-contrasena?uid=MQ&token=abc-123"]}
      >
        <RestablecerContrasenaPage />
      </MemoryRouter>,
    );
    await userEvent.type(
      screen.getByLabelText(/Nueva contraseña/i),
      "Hilo_Nuevo_2026",
    );
    await userEvent.type(
      screen.getByLabelText(/Repite/i),
      "Otra_Distinta_2026",
    );
    await userEvent.click(
      screen.getByRole("button", { name: /Guardar contraseña/i }),
    );
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /no coinciden/i,
    );
    expect(restablecerApi).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText(/Repite/i));
    await userEvent.type(screen.getByLabelText(/Repite/i), "Hilo_Nuevo_2026");
    await userEvent.click(
      screen.getByRole("button", { name: /Guardar contraseña/i }),
    );
    expect((await screen.findByRole("status")).textContent).toMatch(
      /se actualizó/i,
    );
    expect(restablecerApi).toHaveBeenCalledWith(
      "MQ",
      "abc-123",
      "Hilo_Nuevo_2026",
    );
  });

  it("avisa cuando el enlace llega incompleto", () => {
    render(
      <MemoryRouter initialEntries={["/restablecer-contrasena"]}>
        <RestablecerContrasenaPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("alert").textContent).toMatch(/incompleto/i);
  });
});
