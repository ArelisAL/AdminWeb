// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FichaTela from "./FichaTela";
import type { Tela } from "../api/client";

const { editarTela, obtenerImagenTela, quitarImagenTela, subirImagenTela } =
  vi.hoisted(() => ({
    editarTela: vi.fn(),
    obtenerImagenTela: vi.fn(),
    quitarImagenTela: vi.fn(),
    subirImagenTela: vi.fn(),
  }));

vi.mock("../api/client", () => ({
  editarTela,
  obtenerImagenTela,
  quitarImagenTela,
  subirImagenTela,
  mensajeError: (error: unknown) =>
    error instanceof Error ? error.message : "Error de prueba",
}));

const tela: Tela = {
  id: 7,
  nombre: "Lino ficticio",
  color: "Crudo",
  metros_disponibles: "12.00",
  precio_metro: "4.20",
  proveedor: "Proveedor de prueba",
  stock_minimo: "5.00",
  stock_bajo: false,
  colores_disponibles: ["Crudo"],
  tiene_imagen: false,
  imagen_actualizada_en: null,
};

describe("FichaTela — imagen y colores disponibles", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("agrega un color y lo guarda con PATCH de la tela", async () => {
    const alActualizar = vi.fn();
    editarTela.mockResolvedValue({
      ...tela,
      colores_disponibles: ["Crudo", "Azul marino"],
    });
    render(
      <FichaTela tela={tela} alActualizar={alActualizar} alCerrar={vi.fn()} />,
    );
    const usuario = userEvent.setup();
    await usuario.type(screen.getByLabelText("Nuevo color"), "Azul marino");
    await usuario.click(screen.getByRole("button", { name: "Añadir" }));
    await usuario.click(
      screen.getByRole("button", { name: "Guardar colores" }),
    );
    expect(editarTela).toHaveBeenCalledWith(7, {
      colores_disponibles: ["Crudo", "Azul marino"],
    });
    expect(alActualizar).toHaveBeenCalled();
    expect(await screen.findByText("Colores guardados.")).toBeTruthy();
  });

  it("sube la imagen elegida y no pide la foto si la tela no tiene", async () => {
    const alActualizar = vi.fn();
    subirImagenTela.mockResolvedValue({ ...tela, tiene_imagen: true });
    render(
      <FichaTela tela={tela} alActualizar={alActualizar} alCerrar={vi.fn()} />,
    );
    expect(obtenerImagenTela).not.toHaveBeenCalled();
    const archivo = new File(["png"], "tela.png", { type: "image/png" });
    await userEvent.upload(screen.getByLabelText("Agregar imagen"), archivo);
    await waitFor(() =>
      expect(subirImagenTela).toHaveBeenCalledWith(7, archivo),
    );
    expect(alActualizar).toHaveBeenCalledWith({ ...tela, tiene_imagen: true });
  });

  it("muestra la imagen guardada que entrega la API", async () => {
    obtenerImagenTela.mockResolvedValue("data:image/png;base64,AAAA");
    render(
      <FichaTela
        tela={{ ...tela, tiene_imagen: true, imagen_actualizada_en: "x" }}
        alActualizar={vi.fn()}
        alCerrar={vi.fn()}
      />,
    );
    const imagen = await screen.findByAltText("Tela Lino ficticio");
    expect(imagen.getAttribute("src")).toBe("data:image/png;base64,AAAA");
  });

  it("rechaza archivos que no son JPG, PNG ni WebP", async () => {
    render(<FichaTela tela={tela} alActualizar={vi.fn()} alCerrar={vi.fn()} />);
    const archivo = new File(["gif"], "tela.gif", { type: "image/gif" });
    await userEvent.upload(screen.getByLabelText("Agregar imagen"), archivo, {
      applyAccept: false,
    });
    expect(
      await screen.findByText("La imagen debe ser JPG, PNG o WebP."),
    ).toBeTruthy();
    expect(subirImagenTela).not.toHaveBeenCalled();
  });
});
