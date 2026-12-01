// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import VistaTelaElegida from "./VistaTelaElegida";

const { obtenerImagenTela } = vi.hoisted(() => ({
  obtenerImagenTela: vi.fn(),
}));

vi.mock("../api/client", () => ({ obtenerImagenTela }));

const tela = {
  id: 3,
  nombre: "Algodón",
  color: "Lila",
  metros_disponibles: "8.00",
  colores_disponibles: ["Lila", "Rosa pastel"],
  tiene_imagen: true,
  imagen_actualizada_en: "2026-12-01T10:00:00Z",
};

describe("VistaTelaElegida — foto al escoger tela", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("muestra la foto y los colores de la tela escogida", async () => {
    obtenerImagenTela.mockResolvedValue("data:image/png;base64,AAAA");
    render(<VistaTelaElegida tela={tela} />);
    const foto = await screen.findByAltText("Tela Algodón");
    expect(foto.getAttribute("src")).toBe("data:image/png;base64,AAAA");
    expect(screen.getByText("Rosa pastel")).toBeTruthy();
  });

  it("no pide la foto si la tela no tiene", () => {
    render(<VistaTelaElegida tela={{ ...tela, tiene_imagen: false }} />);
    expect(obtenerImagenTela).not.toHaveBeenCalled();
    expect(screen.getByText("Sin imagen")).toBeTruthy();
  });
});
