import { lazy, Suspense, useMemo, useState } from "react";
import {
    addDaysISO, CLIENT_STATUS, floorLabel, floorShort, followUp, followUpText, formatArea,
    formatMoney, formatPct, greeting, saleOf, initials, UNIT_STATUS, UNIT_TYPES, unitById, unitName, whatsappLink, clientProject, formatLevel,
} from "./util";

const Building3D = lazy(() => import("./Building3D"));
const Arena3D = lazy(() => import("./Arena3D"));

export function StatusPicker({ unit, onChange, compact = false }) {
    // en tablas: lista desplegable de color (5 botones no caben)
    if (compact) {
        const s = UNIT_STATUS[unit.status];
        return (
            <select
                className="p-status-select"
                aria-label={`Estado de ${unitName(unit)}`}
                value={unit.status}
                style={{ "--c": s?.color }}
                onChange={(e) => onChange(unit.id, e.target.value)}
            >
                {Object.entries(UNIT_STATUS).map(([key, st]) => <option key={key} value={key}>{st.label}</option>)}
            </select>
        );
    }
    return (
        <div className="p-seg" role="radiogroup" aria-label={`Estado de ${unitName(unit)}`}>
            {Object.entries(UNIT_STATUS).map(([key, s]) => (
                <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={unit.status === key}
                    className={unit.status === key ? "is-on" : ""}
                    style={{ "--c": s.color }}
                    onClick={() => unit.status !== key && onChange(unit.id, key)}
                >
                    {s.label}
                </button>
            ))}
        </div>
    );
}

export function ContactButton({ client, onSave }) {
    // Registrar que se habló hoy: próximo seguimiento en 3 días
    return (
        <button
            type="button"
            className="p-btn-ghost"
            title="Registrar contacto de hoy (próximo en 3 días)"
            onClick={() => onSave({
                id: client.id,
                last_contact: new Date().toISOString(),
                next_contact: addDaysISO(3),
                status: client.status === "sin_contactar" ? "contactado" : client.status,
            })}
        >
            ✓ Contactado
        </button>
    );
}

export function WhatsAppButton({ client }) {
    const href = whatsappLink(client.phone, client.name, clientProject(client));
    if (!href) return <span className="p-btn-ghost is-disabled" title="Sin teléfono">WhatsApp</span>;
    return <a className="p-btn-ghost is-wa" href={href} target="_blank" rel="noopener">WhatsApp</a>;
}

/*
Tarjetica de un piso: aparece sobre el edificio al elegir un nivel en la barra.
Muestra cuántas unidades hay por estado y cada apartamento con su área,
estado y precio (con descuento si lo tiene). Tocar un apartamento abre su detalle.
*/
function FloorCard({ floor, units, selectedId, onSelectUnit, onClose }) {
    const byStatus = Object.entries(UNIT_STATUS)
        .map(([k, s]) => ({ k, s, n: units.filter((u) => u.status === k).length }))
        .filter((x) => x.n > 0);
    const available = units.filter((u) => u.status === "disponible").reduce((a, u) => a + saleOf(u).final, 0);
    return (
        <section className="p-card p-floor-card" aria-label={floorLabel(floor)}>
            <div className="p-floor-card-head">
                <b>{floorLabel(floor)}</b>
                <button type="button" className="p-x" onClick={onClose} aria-label="Cerrar piso">×</button>
            </div>
            <p className="p-floor-card-sum">
                {units.length} {units.length === 1 ? "unidad" : "unidades"}
                {byStatus.map(({ k, s, n }) => (
                    <span key={k}><i style={{ background: s.color }} />{n} {s.label.toLowerCase()}{n === 1 ? "" : "s"}</span>
                ))}
            </p>
            <ul>
                {units.map((u) => (
                    <li key={u.id}>
                        <button type="button" className={selectedId === u.id ? "is-on" : ""} onClick={() => onSelectUnit(u.id)}>
                            <span className="p-floor-card-dot" style={{ background: UNIT_STATUS[u.status].color }} aria-hidden="true" />
                            <span className="p-floor-card-main">
                                <b>{unitName(u)}</b>
                                <small>{UNIT_TYPES[u.type]?.name} · {formatArea(u.area)}</small>
                            </span>
                            <span className="p-floor-card-side">
                                <small style={{ color: UNIT_STATUS[u.status].color }}>{UNIT_STATUS[u.status].label}</small>
                                <small>{formatMoney(saleOf(u).final)}</small>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            {available > 0 && <p className="p-floor-card-foot">Por vender en este piso: <b>{formatMoney(available)}</b></p>}
        </section>
    );
}

export default function Dashboard({ project, session, units, clients, onUnitStatus, onSaveClient, onGoClients, onOpenUnit }) {

    const PANEL_FLOORS = project.floors;

    const [focusFloor, setFocusFloor] = useState(null);
    const [selectedId, setSelectedId] = useState(null);

    const today = useMemo(() => clients
        .map((c) => ({ c, f: followUp(c) }))
        .filter(({ f }) => f.due)
        .sort((a, b) => b.f.overdue - a.f.overdue)
        .map(({ c }) => c), [clients]);

    const uncontacted = clients.filter((c) => c.status === "sin_contactar").length;
    const counts = Object.fromEntries(Object.keys(UNIT_STATUS).map((k) => [k, units.filter((u) => u.status === k).length]));
    const selected = selectedId ? units.find((u) => u.id === selectedId) : null;
    const interested = selected ? clients.filter((c) => c.unit_id === selected.id) : [];

    const now = new Date();
    const floorIndex = focusFloor ? PANEL_FLOORS.indexOf(focusFloor) : -1;
    const stepFloor = (dir) => {
        const next = floorIndex === -1 ? (dir > 0 ? 0 : PANEL_FLOORS.length - 1) : floorIndex + dir;
        setSelectedId(null);
        setFocusFloor(next < 0 || next >= PANEL_FLOORS.length ? null : PANEL_FLOORS[next]);
    };

    return (
        <div className="p-dash">
            <section className="p-card p-hello">
                <p className="p-mono p-date">{now.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}</p>
                <h1>{greeting(now)}, {session.name.split(" ")[0]}</h1>
                <p className="p-sub">
                    <span className="is-hot">{today.length} {today.length === 1 ? "contacto" : "contactos"} para hoy</span>
                    <span className="p-dot-sep">·</span>
                    <span className="is-warn">{uncontacted} sin contactar</span>
                </p>

                <div className="p-legend">
                    {Object.entries(UNIT_STATUS).map(([k, s]) => (
                        <span key={k}><i style={{ background: s.color }} />{s.label} <b>{counts[k]}</b></span>
                    ))}
                </div>

                {/* Edificio a la izquierda y barra vertical de pisos a la derecha */}
                <div className={`p-stage ${project.has3D ? "" : "is-flat"}`}>
                    {project.has3D && (
                        <Suspense fallback={<div className="p-building p-building-wait">Cargando edificio…</div>}>
                            {project.model === "arena"
                                ? <Arena3D units={units} focusFloor={focusFloor} selectedId={selectedId} onSelect={setSelectedId} />
                                : <Building3D units={units} focusFloor={focusFloor} selectedId={selectedId} onSelect={setSelectedId} />}
                        </Suspense>
                    )}

                    <nav className="p-rail" aria-label={`Pisos de ${project.name}`}>
                        <button type="button" className="p-rail-arrow" onClick={() => stepFloor(1)} aria-label="Piso de arriba">▲</button>
                        <div className="p-rail-list">
                            {/* de arriba hacia abajo, como el edificio */}
                            {[...PANEL_FLOORS].reverse().map((floor) => {
                                const floorUnits = units.filter((u) => u.floor === floor);
                                return (
                                    <button
                                        key={floor}
                                        type="button"
                                        className={`p-rail-floor ${focusFloor === floor ? "is-on" : ""}`}
                                        onClick={() => { setSelectedId(null); setFocusFloor(focusFloor === floor ? null : floor); }}
                                        aria-pressed={focusFloor === floor}
                                        aria-label={floorLabel(floor)}
                                    >
                                        <small>{floorShort(floor)}</small>
                                        <span className="p-chip-bar">
                                            {floorUnits.map((u) => <i key={u.id} style={{ background: UNIT_STATUS[u.status].color }} />)}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <button type="button" className="p-rail-arrow" onClick={() => stepFloor(-1)} aria-label="Piso de abajo">▼</button>
                    </nav>
                </div>

                <p className="p-mono p-hint">{project.name} · {project.city}</p>
                <p className="p-hint-sm">{project.has3D ? "Arrastra para girar el edificio · toca un piso en la barra o una unidad en el edificio" : "Toca un piso para ver sus apartamentos"}</p>

                {selected && (
                    <div className="p-unit-detail">
                        <div className="p-unit-head">
                            <div>
                                <b>{unitName(selected)}</b>
                                <small>{UNIT_TYPES[selected.type].name} · {formatArea(selected.area)} · {formatLevel(selected.level)} · {formatMoney(selected.price)}</small>
                                <small>
                                    {selected.discount ? <>Dcto {formatPct(selected.discount)} → <b>{formatMoney(saleOf(selected).final)}</b></> : "Sin descuento"}
                                    {selected.buyer && <> · Comprador: <b>{selected.buyer}</b></>}
                                </small>
                            </div>
                            <button type="button" className="p-x" onClick={() => setSelectedId(null)} aria-label="Cerrar">×</button>
                        </div>
                        <StatusPicker unit={selected} onChange={onUnitStatus} />
                        {selected.updated_by && (
                            <small className="p-muted">Último cambio: {selected.updated_by}, {new Date(selected.updated_at).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</small>
                        )}
                        <button type="button" className="p-btn-primary p-open-sheet" onClick={() => onOpenUnit(selected.id)}>
                            Ver ficha completa: precio, pagos y sugerencias de cambios
                        </button>
                        {interested.length > 0 && (
                            <p className="p-interest">Interesados: {interested.map((c) => c.name).join(", ")}</p>
                        )}
                    </div>
                )}
            </section>

            {/* Columna derecha: la tarjeta del piso elegido arriba y "Para hoy" debajo */}
            <div className="p-side">
            {focusFloor && (
                <FloorCard
                    floor={focusFloor}
                    units={units.filter((u) => u.floor === focusFloor)}
                    selectedId={selectedId}
                    onSelectUnit={setSelectedId}
                    onClose={() => { setFocusFloor(null); setSelectedId(null); }}
                />
            )}

            <section className="p-card p-today">
                <div className="p-card-head">
                    <h2><span className="p-ico">✆</span>Para hoy</h2>
                    <span className="p-mono p-muted">{today.length} {today.length === 1 ? "persona por contactar" : "personas por contactar"}</span>
                </div>
                {today.length === 0 && (
                    <div className="p-empty">
                        {clients.length === 0
                            ? <>Aún no hay clientes. <button type="button" className="p-link" onClick={onGoClients}>Agrega el primero</button></>
                            : "Nada pendiente para hoy. 🎉"}
                    </div>
                )}
                <ul className="p-list">
                    {today.map((c) => {
                        const unit = c.unit_id ? unitById(c.unit_id) : null;
                        return (
                            <li key={c.id}>
                                <span className="p-avatar">{initials(c.name)}</span>
                                <div className="p-li-main">
                                    <b>{c.name}</b>
                                    <small>
                                        {CLIENT_STATUS[c.status]}
                                        {unit && <> · {unitName(unit)}</>}
                                        {" · "}<span className="is-hot">{followUpText(c)}</span>
                                    </small>
                                </div>
                                <ContactButton client={c} onSave={onSaveClient} />
                                <WhatsAppButton client={c} />
                            </li>
                        );
                    })}
                </ul>
                {clients.length > 0 && (
                    <button type="button" className="p-btn-wide" onClick={onGoClients}>Ver los {clients.length} clientes</button>
                )}
            </section>
            </div>
        </div>
    );
}
