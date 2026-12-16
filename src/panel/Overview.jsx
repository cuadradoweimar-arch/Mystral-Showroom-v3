import { useMemo } from "react";
import { ContactButton, WhatsAppButton } from "./Dashboard";
import {
    CLIENT_STATUS, clientProject, followUp, followUpText, formatMoney, greeting, initials,
    IN_PROCESS, PROJECTS, projectById, saleOf, UNIT_STATUS, unitById, unitName,
} from "./util";

/*
Resumen de todos los proyectos (lo primero que ve Gustavo):
una tarjeta por proyecto con unidades y valores por estado,
y la lista de seguimientos pendientes de todos los clientes.
*/

function projectStats(units) {
    const by = (status) => units.filter((u) => u.status === status);
    const value = (list) => list.reduce((a, u) => a + saleOf(u).final, 0);
    const total = value(units);
    const inProcess = units.filter((u) => IN_PROCESS.includes(u.status));
    const closed = value(by("vendido")) + value(inProcess);
    return {
        count: units.length,
        counts: Object.fromEntries(Object.keys(UNIT_STATUS).map((k) => [k, by(k).length])),
        values: Object.fromEntries(Object.keys(UNIT_STATUS).map((k) => [k, value(by(k))])),
        total,
        inProcessValue: value(inProcess),
        paid: units.reduce((a, u) => a + (u.paid ?? 0), 0),
        progress: total ? closed / total : 0,
    };
}

export default function Overview({ session, units, clients, onOpenProject, onSaveClient, onGoClients }) {

    const stats = useMemo(() => PROJECTS.map((p) => ({ p, s: projectStats(units.filter((u) => u.project === p.id)) })), [units]);
    const all = useMemo(() => projectStats(units), [units]);

    const today = useMemo(() => clients
        .map((c) => ({ c, f: followUp(c) }))
        .filter(({ f }) => f.due)
        .sort((a, b) => b.f.overdue - a.f.overdue)
        .map(({ c }) => c), [clients]);

    const now = new Date();

    return (
        <div className="p-dash p-overview">
            <section className="p-card p-hello">
                <p className="p-mono p-date">{now.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}</p>
                <h1>{greeting(now)}, {session.name.split(" ")[0]}</h1>
                <p className="p-sub">
                    {PROJECTS.length} proyectos · {all.count} unidades · <span className="is-hot">{today.length} {today.length === 1 ? "seguimiento" : "seguimientos"} para hoy</span>
                </p>

                <div className="p-kpis">
                    <div><small>Vendido</small><b style={{ color: UNIT_STATUS.vendido.color }}>{formatMoney(all.values.vendido)}</b></div>
                    <div><small>En proceso</small><b style={{ color: UNIT_STATUS.separado.color }}>{formatMoney(all.inProcessValue)}</b></div>
                    <div><small>Por vender</small><b style={{ color: UNIT_STATUS.disponible.color }}>{formatMoney(all.values.disponible)}</b></div>
                    <div><small>Total</small><b>{formatMoney(all.total)}</b></div>
                    <div><small>Dinero recibido (abonos)</small><b style={{ color: UNIT_STATUS.abonado.color }}>{formatMoney(all.paid)}</b></div>
                </div>

                <div className="p-proj-grid">
                    {stats.map(({ p, s }) => (
                        <button key={p.id} type="button" className="p-proj-card" style={{ "--c": p.color }} onClick={() => onOpenProject(p.id)}>
                            <div className="p-proj-top">
                                <b>{p.name}</b>
                                <small className="p-muted">{p.city} · {s.count} unidades</small>
                            </div>
                            <div className="p-proj-bar" aria-hidden="true">
                                {Object.entries(UNIT_STATUS).map(([k, st]) => (
                                    <i key={k} style={{ background: st.color, flexGrow: s.counts[k] }} />
                                ))}
                            </div>
                            <div className="p-legend">
                                {Object.entries(UNIT_STATUS).map(([k, st]) => (
                                    <span key={k}><i style={{ background: st.color }} />{st.label} <b>{s.counts[k]}</b></span>
                                ))}
                            </div>
                            <dl className="p-proj-dl">
                                <dt>Vendido + en proceso</dt><dd>{formatMoney(s.values.vendido + s.inProcessValue)}</dd>
                                <dt>Por vender</dt><dd>{formatMoney(s.values.disponible)}</dd>
                                <dt>Avance en valor</dt><dd><b>{Math.round(s.progress * 100)} %</b></dd>
                            </dl>
                            <span className="p-proj-go">Abrir {p.name} →</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="p-card p-today">
                <div className="p-card-head">
                    <h2><span className="p-ico">✆</span>Para hoy · todos los proyectos</h2>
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
                        const proj = projectById(clientProject(c));
                        return (
                            <li key={c.id}>
                                <span className="p-avatar">{initials(c.name)}</span>
                                <div className="p-li-main">
                                    <b>{c.name}<span className="p-proj-tag" style={{ "--c": proj?.color }}>{proj?.name}</span></b>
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
    );
}
