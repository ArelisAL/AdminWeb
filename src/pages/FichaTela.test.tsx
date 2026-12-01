// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FichaTela from "./FichaTela";
import type { Tela } from "../api/client";

const {
  editarTela,
  obtenerImagenTela,
  quitarImagenTela,
  subirImagenTela,
  obtenerImagenColor,
  subirImagenColor,
  quitarImagenColor,
} = vi.hoisted(() => ({
  editarTela: vi.fn(),
  obtenerImagenTela: vi.fn(),
  quitarImagenTela: vi.fn(),
  subirImagenTela: vi.fn(),
  obtenerImagenColor: vi.fn(),
  subirImagenColor: vi.fn(),
  quitarImagenColor: vi.fn(),
}));

vi.mock("../api/client", () => ({
  editarTela,
  obtenerImagenTela,
  quitarImagenTela,
  subirImagenTela,
  obtenerImagenColor,
  subirImagenColor,
  quitarImagenColor,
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

describe("FichaTela — foto de cada color (01/12/2026)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  const conColores: Tela = {
    ...tela,
    colores_disponibles: ["Crudo", "Rojo"],
    colores: [
      {
        id: 1,
        nombre: "Crudo",
        tiene_imagen: true,
        imagen_actualizada_en: "x",
      },
      {
        id: 2,
        nombre: "Rojo",
        tiene_imagen: false,
        imagen_actualizada_en: null,
      },
    ],
  };

  it("muestra la foto guardada de cada color y sube la de otro", async () => {
    obtenerImagenColor.mockResolvedValue("data:image/png;base64,COLOR");
    const actualizada = {
      ...conColores,
      colores: conColores.colores!.map((c) => ({ ...c, tiene_imagen: true })),
    };
    subirImagenColor.mockResolvedValue(actualizada);
    const alActualizar = vi.fn();
    render(
      <FichaTela
        tela={conColores}
        alActualizar={alActualizar}
        alCerrar={vi.fn()}
      />,
    );
    const foto = await screen.findByAltText(
      "Tela Lino ficticio en color Crudo",
    );
    expect(foto.getAttribute("src")).toBe("data:image/png;base64,COLOR");
    expect(obtenerImagenColor).toHaveBeenCalledTimes(1);
    expect(obtenerImagenColor).toHaveBeenCalledWith(7, 1);

    const archivo = new File(["png"], "rojo.png", { type: "image/png" });
    await userEvent.upload(
      screen.getByLabelText("Foto del color Rojo"),
      archivo,
    );
    await waitFor(() =>
      expect(subirImagenColor).toHaveBeenCalledWith(7, 2, archivo),
    );
    expect(alActualizar).toHaveBeenCalledWith(actualizada);
    expect(await screen.findByText("Foto de «Rojo» guardada.")).toBeTruthy();
  });

  it("quita la foto de un color tras confirmar", async () => {
    obtenerImagenColor.mockResolvedValue("data:image/png;base64,COLOR");
    quitarImagenColor.mockResolvedValue(conColores);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(
      <FichaTela tela={conColores} alActualizar={vi.fn()} alCerrar={vi.fn()} />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Quitar foto del color Crudo" }),
    );
    await waitFor(() => expect(quitarImagenColor).toHaveBeenCalledWith(7, 1));
  });

  it("pide guardar colores antes de agregar fotos", () => {
    render(
      <FichaTela
        tela={{ ...tela, colores: [] }}
        alActualizar={vi.fn()}
        alCerrar={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Guarda al menos un color para agregar fotos."),
    ).toBeTruthy();
  });
});
