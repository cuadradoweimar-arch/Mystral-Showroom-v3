import { useMemo } from "react";
import { formatMoney, IN_PROCESS, PROJECTS, saleOf, UNIT_STATUS } from "./util";

/*
Pantalla de entrada después del login: Gustavo escoge qué proyecto revisar.
Una tarjeta grande por proyecto con lo esencial a la vista, y un acceso
para ver todos los proyectos juntos.
*/

function stats(units) {
    const count = (status) => units.filter((u) => u.status === status).length;
    const value = (list) => list.reduce((a, u) => a + saleOf(u).final, 0);
    return {
        total: units.length,
        available: count("disponible"),
        inProcess: units.filter((u) => IN_PROCESS.includes(u.status)).length,
        sold: count("vendido"),
        toSell: value(units.filter((u) => u.status === "disponible")),
        counts: Object.fromEntries(Object.keys(UNIT_STATUS).map((k) => [k, count(k)])),
    };
}

export default function ProjectPicker({ session, units, onPick }) {

    const list = useMemo(() => PROJECTS.map((p) => ({ p, s: stats(units.filter((u) => u.project === p.id)) })), [units]);

    return (
        <div className="p-picker">
            <img className="p-picker-logo" src="/panel/logo-inarqco.png" alt="INARQ.CO Constructora Salgado S.A.S" />
            <h1>Hola, {session.name.split(" ")[0]}</h1>
            <p className="p-picker-sub">¿Qué proyecto quiere revisar?</p>

            <div className="p-picker-grid">
                {list.map(({ p, s }) => (
                    <button key={p.id} type="button" className="p-picker-card" style={{ "--c": p.color }} onClick={() => onPick(p.id)}>
                        <span className="p-picker-name">{p.name}</span>
                        <span className="p-picker-city">{p.city} · {s.total} apartamentos</span>

                        <span className="p-proj-bar" aria-hidden="true">
                            {Object.entries(UNIT_STATUS).map(([k, st]) => (
                                <i key={k} style={{ background: st.color, flexGrow: s.counts[k] }} />
                            ))}
                        </span>

                        <span className="p-picker-nums">
                            <span><b style={{ color: UNIT_STATUS.disponible.color }}>{s.available}</b>disponibles</span>
                            <span><b style={{ color: UNIT_STATUS.separado.color }}>{s.inProcess}</b>en proceso</span>
                            <span><b style={{ color: UNIT_STATUS.vendido.color }}>{s.sold}</b>vendidos</span>
                        </span>
                        <span className="p-picker-money">Por vender: <b>{formatMoney(s.toSell)}</b></span>
                        <span className="p-picker-go">Entrar a {p.name} →</span>
                    </button>
                ))}
            </div>

            <button type="button" className="p-btn-wide p-picker-all" onClick={() => onPick("todos")}>
                Ver todos los proyectos juntos
            </button>
        </div>
    );
}
