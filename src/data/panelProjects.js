/*
=====================================================
PROYECTOS DEL PANEL DE VENTAS — INARQ.CO

El panel (/vendedor) maneja varios proyectos. Cada uno tiene:
  nombre, ciudad, pisos (de abajo hacia arriba), tipologías
  y su inventario base (área, precio de lista y estado inicial).

Los estados que cambia el vendedor, el comprador y el descuento
se guardan en la base de datos, no aquí.

Ids de unidad:
  - MYSTRAL conserva sus ids ("301", "D01"…) porque el showroom
    de Mystral los lee tal cual en /api/units.
  - Los demás proyectos llevan prefijo ("ARENA-401") para que
    no choquen con los de Mystral.

Este archivo se publica con la página: no incluir datos
de compradores ni descuentos negociados.

Para agregar LAMAR: copiar el bloque de ARENA, cambiar
nombre, pisos y unidades (prefijo "LAMAR-").
=====================================================
*/
import { UNITS as MYSTRAL_UNITS, UNIT_TYPES as MYSTRAL_TYPES } from "./units.js";

// ---------- MYSTRAL (Montería) ----------
const mystral = {
    id: "mystral",
    name: "MYSTRAL",
    city: "Montería",
    color: "#2f5fb8",
    has3D: true,
    model: "mystral",
    showroom: "/",
    whatsappText: "te escribo de Mystral, el proyecto frente al río Sinú",
    floors: ["3", "4", "5", "6", "7", "8", "9", "10-11"],
    types: MYSTRAL_TYPES,
    // nivel de losa en metros (mismas medidas del edificio 3D del panel)
    units: MYSTRAL_UNITS.map((u) => ({
        ...u,
        project: "mystral",
        level: Math.round((10.6 + ((u.floor === "10-11" ? 10 : Number(u.floor)) - 3) * 3.6) * 100) / 100,
    })),
};

// ---------- ARENA (Coveñas) ----------
// Fuente: "Lista de ventas Proy. ARENA" del 15-dic-2026.
// 38 apartamentos de 180 m², dos por piso (pisos 4 a 22).
// Precio = valor m² de la lista × 180, redondeado.
const ARENA_M2 = {
    4: [7200000.00, 7200000.00],
    5: [7272000.00, 7272000.00],
    6: [6403606.91, 7344720.00],
    7: [6467642.98, 6467642.98],
    8: [6532319.41, 7492348.87],
    9: [6597642.60, 7567272.36],
    10: [7642945.08, 7642945.08],
    11: [7719374.54, 7719374.54],
    12: [7796568.28, 7796568.28],
    13: [7874533.96, 7874533.96],
    14: [7953279.30, 7953279.30],
    15: [8032812.10, 8032812.10],
    16: [8113140.22, 8113140.22],
    17: [8194271.62, 8194271.62],
    18: [8276214.34, 8276214.34],
    19: [8358976.48, 8358976.48],
    20: [8442566.24, 8442566.24],
    21: [8526991.91, 8526991.91],
    22: [8612261.82, 8612261.82],
};
// Disponibles en la lista del 15-dic-2026; el resto estaba reservado.
const ARENA_DISPONIBLES = new Set([
    "1002", "1102", "1202", "1501", "1502", "1601", "1602", "1801", "1802",
    "1901", "1902", "2001", "2002", "2102", "2201", "2202",
]);
const ARENA_AREA = 180;

const arena = {
    id: "arena",
    name: "ARENA",
    city: "Coveñas",
    color: "#a07a2c",
    has3D: true,
    model: "arena", // dibujado en src/panel/Arena3D.jsx
    showroom: "https://arena-showroom-rho.vercel.app",
    whatsappText: "te escribo de ARENA, el proyecto frente al mar en Coveñas",
    floors: Object.keys(ARENA_M2),
    types: { arena: { name: "Tipo ARENA" } },
    units: Object.entries(ARENA_M2).flatMap(([floor, m2s]) => m2s.map((m2, i) => {
        const number = `${floor}0${i + 1}`;
        return {
            id: `ARENA-${number}`,
            name: `Apto ${number}`,
            project: "arena",
            floor,
            type: "arena",
            area: ARENA_AREA,
            level: Math.round((10.4 + (Number(floor) - 4) * 3.4) * 100) / 100, // losa, metros

            price: Math.round(m2 * ARENA_AREA),
            status: ARENA_DISPONIBLES.has(number) ? "disponible" : "reservado",
        };
    })),
};

export const PROJECTS = [mystral, arena];
export const PROJECT_IDS = PROJECTS.map((p) => p.id);
export const projectById = (id) => PROJECTS.find((p) => p.id === id) || null;

export const ALL_UNITS = PROJECTS.flatMap((p) => p.units);
export const ALL_TYPES = Object.assign({}, ...PROJECTS.map((p) => p.types));

export const findPanelUnit = (id) => ALL_UNITS.find((u) => u.id === id) || null;
// Proyecto de una unidad por su id (los de Mystral no llevan prefijo)
export const projectOfUnit = (id) => findPanelUnit(id)?.project || null;
