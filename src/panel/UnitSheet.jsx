import { useEffect, useState } from "react";
import { StatusPicker, WhatsAppButton } from "./Dashboard";
import {
    CHANGE_STATUS, CLIENT_STATUS, floorLabel, formatArea, formatLevel, formatMoney, formatPct,
    paymentOf, projectById, saleOf, UNIT_STATUS, UNIT_TYPES, unitName,
} from "./util";

/*
Ficha completa de un apartamento: todo lo que Gustavo necesita ver de una
unidad en una sola pantalla. Datos (piso, nivel, área, precios), etapa de
venta, comprador, lo abonado, los clientes interesados y las sugerencias de
cambios que pidió el comprador o el equipo.
*/

const money = (n) => (n === null || n === undefined ? "" : String(Math.round(n)));
const parseMoney = (text) => {
    const digits = String(text).replace(/[^\d]/g, "");
    return digits ? Number(digits) : null;
};

function MoneyField({ value, onSave, label }) {
    const [draft, setDraft] = useState(money(value));
    useEffect(() => setDraft(money(value)), [value]);
    const shown = draft ? Number(draft).toLocaleString("es-CO") : "";
    return (
        <label className="p-field">
            <span>{label}</span>
            <span className="p-money-input">
                <b>$</b>
                <input
                    inputMode="numeric"
                    value={shown}
                    placeholder="0"
                    onChange={(e) => setDraft(String(parseMoney(e.target.value) ?? ""))}
                    onBlur={() => { const v = parseMoney(draft); if (v !== (value ?? null)) onSave(v); }}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                />
            </span>
        </label>
    );
}

function TextField({ value, onSave, label, placeholder }) {
    const [draft, setDraft] = useState(value || "");
    useEffect(() => setDraft(value || ""), [value]);
    return (
        <label className="p-field">
            <span>{label}</span>
            <input
                value={draft}
                placeholder={placeholder}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => draft.trim() !== (value || "") && onSave(draft.trim() || null)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
        </label>
    );
}

export default function UnitSheet({ unit, clients, session, onClose, onUnitStatus, onUpdateUnit }) {

    const [newChange, setNewChange] = useState("");
    const project = projectById(unit.project);
    const sale = saleOf(unit);
    const pay = paymentOf(unit);
    const interested = clients.filter((c) => c.unit_id === unit.id);
    const changes = unit.changes || [];
    const showPayment = unit.status !== "disponible";

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    const saveChanges = (list) => onUpdateUnit(unit.id, { changes: list });
    const addChange = () => {
        const text = newChange.trim();
        if (!text) return;
        saveChanges([{ id: Math.random().toString(36).slice(2, 10), text, status: "pendiente", date: new Date().toISOString(), by: session?.name || null }, ...changes]);
        setNewChange("");
    };

    return (
        <div className="p-modal" role="dialog" aria-modal="true" aria-label={`Ficha de ${unitName(unit)}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="p-modal-card p-sheet">
                <div className="p-sheet-head" style={{ "--c": project?.color }}>
                    <div>
                        <p className="p-mono">{project?.name} · {project?.city}</p>
                        <h2>{unitName(unit)}</h2>
                        <span className="p-sheet-status" style={{ "--c": UNIT_STATUS[unit.status].color }}>
                            {UNIT_STATUS[unit.status].label}
                        </span>
                    </div>
                    <button type="button" className="p-x" onClick={onClose} aria-label="Cerrar">×</button>
                </div>

                <section className="p-sheet-sec">
                    <h3>Datos del apartamento</h3>
                    <dl className="p-sheet-grid">
                        <div><dt>Piso</dt><dd>{floorLabel(unit.floor)}</dd></div>
                        <div><dt>Nivel</dt><dd>{formatLevel(unit.level)}</dd></div>
                        <div><dt>Tipo</dt><dd>{UNIT_TYPES[unit.type]?.name || "—"}</dd></div>
                        <div><dt>Área</dt><dd>{formatArea(unit.area)}</dd></div>
                        <div><dt>Valor m²</dt><dd>{formatMoney(sale.m2)}</dd></div>
                        <div><dt>Precio de lista</dt><dd>{formatMoney(unit.price)}</dd></div>
                        <div><dt>Descuento</dt><dd>{unit.discount ? formatPct(unit.discount) : "Sin descuento"}</dd></div>
                        <div className="is-big"><dt>Precio final</dt><dd>{formatMoney(sale.final)}</dd></div>
                    </dl>
                </section>

                <section className="p-sheet-sec">
                    <h3>Etapa de venta</h3>
                    <StatusPicker unit={unit} onChange={onUnitStatus} />
                    <p className="p-muted p-sheet-hint">{UNIT_STATUS[unit.status].hint}</p>
                    {unit.updated_by && (
                        <p className="p-muted p-sheet-hint">
                            Último cambio: {unit.updated_by}, {new Date(unit.updated_at).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                    )}
                </section>

                {showPayment && (
                    <section className="p-sheet-sec">
                        <h3>Comprador y pagos</h3>
                        <div className="p-sheet-fields">
                            <TextField label="Comprador" value={unit.buyer} placeholder="Nombre del comprador" onSave={(v) => onUpdateUnit(unit.id, { buyer: v })} />
                            <MoneyField label="Total abonado" value={unit.paid} onSave={(v) => onUpdateUnit(unit.id, { paid: v })} />
                        </div>
                        <div className="p-paybar" aria-hidden="true"><i style={{ width: `${pay.pct * 100}%` }} /></div>
                        <dl className="p-sheet-grid is-3">
                            <div><dt>Abonado</dt><dd>{formatMoney(pay.paid)}</dd></div>
                            <div><dt>Falta por pagar</dt><dd>{formatMoney(pay.balance)}</dd></div>
                            <div><dt>Pagado</dt><dd><b>{Math.round(pay.pct * 100)} %</b></dd></div>
                        </dl>
                    </section>
                )}

                <section className="p-sheet-sec">
                    <h3>Clientes interesados <span className="p-muted">{interested.length}</span></h3>
                    {interested.length === 0 && <p className="p-muted">Nadie ha preguntado todavía por este apartamento.</p>}
                    <ul className="p-list">
                        {interested.map((c) => (
                            <li key={c.id}>
                                <div className="p-li-main">
                                    <b>{c.name}</b>
                                    <small>{CLIENT_STATUS[c.status]}{c.phone && <> · {c.phone}</>}</small>
                                </div>
                                <WhatsAppButton client={c} />
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="p-sheet-sec">
                    <h3>Sugerencias de cambios <span className="p-muted">{changes.length}</span></h3>
                    <p className="p-muted p-sheet-hint">Lo que pide el comprador o el equipo: unir habitaciones, cambiar acabados, mover un muro…</p>
                    <div className="p-change-new">
                        <textarea
                            rows={2}
                            value={newChange}
                            placeholder="Escriba la sugerencia de cambio"
                            onChange={(e) => setNewChange(e.target.value)}
                        />
                        <button type="button" className="p-btn-primary" onClick={addChange} disabled={!newChange.trim()}>Agregar</button>
                    </div>
                    <ul className="p-changes">
                        {changes.map((c) => (
                            <li key={c.id}>
                                <p>{c.text}</p>
                                <small className="p-muted">
                                    {new Date(c.date).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })}
                                    {c.by && <> · {c.by}</>}
                                </small>
                                <div className="p-seg is-small" role="radiogroup" aria-label="Estado de la sugerencia">
                                    {Object.entries(CHANGE_STATUS).map(([key, st]) => (
                                        <button
                                            key={key}
                                            type="button"
                                            role="radio"
                                            aria-checked={c.status === key}
                                            className={c.status === key ? "is-on" : ""}
                                            style={{ "--c": st.color }}
                                            onClick={() => c.status !== key && saveChanges(changes.map((x) => (x.id === c.id ? { ...x, status: key } : x)))}
                                        >
                                            {st.label}
                                        </button>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}
