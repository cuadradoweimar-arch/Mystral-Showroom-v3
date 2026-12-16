import { unitName } from "../data/units";
import { ALL_TYPES, ALL_UNITS, PROJECTS, projectById } from "../data/panelProjects";

export const CLIENT_STATUS = {
    sin_contactar: "Sin contactar",
    contactado: "Contactado",
    cotizado: "Cotizado",
    visito: "Visitó la obra",
    reservo: "Reservó",
    compro: "Compró",
    descartado: "Descartado",
};

export const UNIT_STATUS = {
    // colores oscuros: se leen bien como texto sobre fondo claro
    // de menor a mayor compromiso del comprador
    disponible: { label: "Disponible", color: "#168a52", hint: "Libre para vender" },
    reservado: { label: "Reservado", color: "#b06d00", hint: "Apartado de palabra, sin pago" },
    separado: { label: "Separado", color: "#7a3fa8", hint: "Pagó la separación" },
    abonado: { label: "Abonado", color: "#1f5fbf", hint: "Está pagando la cuota inicial" },
    vendido: { label: "Vendido", color: "#c2283a", hint: "Pagado o escriturado" },
};

// Pisos de Mystral de abajo hacia arriba (como se ven en el edificio 3D)
export const PANEL_FLOORS = projectById("mystral").floors;
export const floorLabel = (floor) => (floor === "10-11" ? "Dúplex" : `Piso ${floor}`);
export const floorShort = (floor) => (floor === "10-11" ? "D" : floor);

// Todas las unidades de todos los proyectos
export const UNITS = ALL_UNITS;
export const UNIT_TYPES = ALL_TYPES;
export { PROJECTS, projectById, unitName };
export const unitById = (id) => UNITS.find((u) => u.id === id) || null;

// Proyecto de un cliente (los registrados antes del panel multiproyecto son de Mystral)
export const clientProject = (client) => client.project || unitById(client.unit_id)?.project || "mystral";

const DAY = 86400000;
export const todayISO = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const addDaysISO = (days) => {
    const d = new Date(Date.now() + days * DAY);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const daysBetween = (fromISO, toISO) => Math.round((Date.parse(toISO) - Date.parse(fromISO)) / DAY);

const CLOSED = new Set(["compro", "descartado"]);

/*
Seguimiento de un cliente:
- con "próximo contacto": vence ese día; atrasado = días desde entonces
- sin fecha y sin contactar: vence desde que se registró
*/
export function followUp(client) {
    if (CLOSED.has(client.status)) return { due: false, overdue: 0 };
    const today = todayISO();
    let dueDate = client.next_contact;
    if (!dueDate && client.status === "sin_contactar") dueDate = String(client.created_at || today).slice(0, 10);
    if (!dueDate) return { due: false, overdue: 0 };
    const overdue = daysBetween(dueDate, today);
    return { due: overdue >= 0, overdue: Math.max(0, overdue), dueDate };
}

export function followUpText(client) {
    const { due, overdue, dueDate } = followUp(client);
    if (!dueDate || CLOSED.has(client.status)) return null;
    if (!due) return `Próximo contacto ${formatDate(dueDate)}`;
    if (overdue === 0) return "Para hoy";
    return `Atrasado ${overdue} día${overdue === 1 ? "" : "s"}`;
}

export const formatDate = (iso) =>
    new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "short" });

export const initials = (name) =>
    String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

// WhatsApp: números colombianos de 10 dígitos (3xx...) llevan el 57 delante
export function whatsappLink(phone, name, projectId = "mystral") {
    let digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return null;
    if (digits.length === 10 && digits.startsWith("3")) digits = `57${digits}`;
    const first = String(name || "").trim().split(/\s+/)[0];
    const about = projectById(projectId)?.whatsappText || "te escribo de INARQ.CO";
    const text = `Hola${first ? ` ${first}` : ""}, ${about}. ¿Tienes un momento?`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function greeting(date = new Date()) {
    const h = date.getHours();
    if (h < 12) return "Buenos días";
    if (h < 19) return "Buenas tardes";
    return "Buenas noches";
}

const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const formatMoney = (value) => money.format(value);
const area = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatArea = (value) => `${area.format(value)} m²`;

// Listado de ventas: valores con el descuento de cada unidad
export function saleOf(unit) {
    const discount = unit.discount ?? 0;
    // sin redondear: así los totales cuadran con la hoja (se redondea al mostrar)
    const final = unit.price * (1 - discount / 100);
    return {
        m2: unit.price / unit.area,
        discount,
        m2Final: final / unit.area,
        final,
    };
}
const pct = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
export const formatPct = (value) => `${pct.format(value)} %`;

// Estados en los que la unidad ya tiene comprador pero aún no está vendida
export const IN_PROCESS = ["reservado", "separado", "abonado"];

// "N+10,40 m": nivel de la losa del apartamento
export const formatLevel = (level) => (level === undefined || level === null ? "—"
    : `N+${level.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`);

// Lo que falta por pagar y el porcentaje abonado sobre el precio final
export function paymentOf(unit) {
    const final = saleOf(unit).final;
    const paid = unit.paid ?? 0;
    return { final, paid, balance: Math.max(0, final - paid), pct: final ? Math.min(1, paid / final) : 0 };
}

export const CHANGE_STATUS = {
    pendiente: { label: "Pendiente", color: "#b06d00" },
    aprobado: { label: "Aprobado", color: "#168a52" },
    descartado: { label: "Descartado", color: "#6b707a" },
};
