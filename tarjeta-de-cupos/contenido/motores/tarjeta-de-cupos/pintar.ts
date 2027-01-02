// contenido/motores/tarjeta-de-cupos/pintar.ts — Dibuja las cajas de ./reparto.ts, tal cual, en cualquier tamaño: la vista, el PNG y la hoja.
import { FUENTE, liso } from "../../../src/lib/kop/fotos";
import type { Diseno } from "./datos";
import type { Reparto, Tono } from "./reparto";

/** Cuatro diseños con sus colores ya combinados: todo texto sobre su fondo pasa de 4,5 de contraste (lo mide la prueba). */
export const COLORES: Record<Diseno, Record<Tono, string>> = {
  claro: { fondo: "#ffffff", tinta: "#1b1b1f", suave: "#5f5f69", acento: "#1b1b1f", sobre: "#ffffff", pista: "#dcdce2" },
  oscuro: { fondo: "#17171b", tinta: "#ffffff", suave: "#b4b4bf", acento: "#f4f4f6", sobre: "#17171b", pista: "#45454f" },
  calido: { fondo: "#fff4e8", tinta: "#3a2415", suave: "#78563e", acento: "#b83c08", sobre: "#ffffff", pista: "#efd3b8" },
  frio: { fondo: "#eaf4f8", tinta: "#10303f", suave: "#44626f", acento: "#0b5c7a", sobre: "#ffffff", pista: "#bfd9e4" },
};
const DERECHA = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/, LETRA = /\p{L}/u;
/** Hacia dónde se lee un texto: lo dice su primera letra. */
const haciaDe = (t: string): "rtl" | "ltr" => (DERECHA.test(LETRA.exec(t)?.[0] ?? "") ? "rtl" : "ltr");

export function pintar(x: CanvasRenderingContext2D, r: Reparto, diseno: Diseno) {
  const C = COLORES[diseno];
  liso(x, r.W, r.H, C.fondo);
  for (const q of r.cajas) {
    if (q.que === "foto") {
      x.save(); x.beginPath(); x.roundRect(q.x, q.y, q.w, q.h, 24); x.clip();
      liso(x, r.W, r.H, "#ffffff"); // lo transparente de la foto, en blanco
      x.drawImage(q.foto.img, 0, 0, q.foto.w, q.foto.h, q.x, q.y, q.w, q.h); x.restore();
    } else if (q.que === "forma") {
      const camino = () => { x.beginPath(); x.roundRect(q.x, q.y, q.w, q.h, q.r); };
      if (q.relleno) { camino(); x.fillStyle = C[q.relleno]; x.fill(); }
      if (q.llena) {
        x.save(); camino(); x.clip(); x.fillStyle = C.acento;
        const l = q.hacia === "arriba" ? q.h * q.llena : q.w * q.llena;
        if (q.hacia === "arriba") x.fillRect(q.x, q.y + q.h - l, q.w, l); else x.fillRect(q.hacia === "izquierda" ? q.x + q.w - l : q.x, q.y, l, q.h);
        x.restore();
      }
      if (q.borde) { const g = (q.grosor ?? 2) / 2; x.beginPath(); x.roundRect(q.x + g, q.y + g, q.w - 2 * g, q.h - 2 * g, Math.max(0, q.r - g)); x.strokeStyle = C[q.borde]; x.lineWidth = g * 2; x.stroke(); }
    } else {
      x.font = `${q.peso} ${q.tam}px ${FUENTE}`; x.fillStyle = C[q.tono]; x.textBaseline = "alphabetic"; x.textAlign = q.al; x.direction = haciaDe(q.dato);
      const px = q.al === "left" ? q.x : q.al === "right" ? q.x + q.w : q.x + q.w / 2, lh = q.h / q.lineas.length;
      q.lineas.forEach((l, i) => {
        x.fillText(l, px, q.y + i * lh + lh / 2 + q.tam * 0.35);
        if (q.tachado) { const w = x.measureText(l).width, x0 = q.al === "left" ? px : q.al === "right" ? px - w : px - w / 2; x.fillRect(x0 - 6, q.y + i * lh + lh / 2 + q.tam * 0.03, w + 12, Math.max(3, q.tam * 0.07)); }
      });
    }
  }
  x.textAlign = "left"; x.direction = "ltr";
}
