import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "./api";
import Login from "./Login";
import Dashboard from "./Dashboard";
import ClientsView from "./ClientsView";
import UnitsView from "./UnitsView";
import Overview from "./Overview";
import ProjectPicker from "./ProjectPicker";
import UnitSheet from "./UnitSheet";
import { clientProject, followUp, PROJECTS, projectById, UNITS } from "./util";

const TABS = [
    { id: "panel", label: "Mi panel" },
    { id: "clientes", label: "Clientes" },
    { id: "unidades", label: "Listado de ventas" },
];

// Proyecto elegido: "todos" o el id de un proyecto (se recuerda en este navegador)
const PROJECT_KEY = "inarq_panel_proyecto";
const savedProject = () => {
    try {
        const v = localStorage.getItem(PROJECT_KEY);
        return v && (v === "todos" || projectById(v)) ? v : "todos";
    } catch { return "todos"; }
};

export default function PanelApp() {

    const [session, setSession] = useState(undefined); // undefined = comprobando
    const [tab, setTab] = useState("panel");
    // al entrar, primero se escoge el proyecto (pantalla de inicio)
    const [picked, setPicked] = useState(false);
    // ficha completa del apartamento abierto
    const [sheetId, setSheetId] = useState(null);
    const [projectId, setProjectIdState] = useState(savedProject);
    const setProjectId = useCallback((id) => {
        setProjectIdState(id);
        try { localStorage.setItem(PROJECT_KEY, id); } catch { /* sin almacenamiento */ }
    }, []);
    const [unitRows, setUnitRows] = useState([]);
    const [clients, setClients] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        api("session").then(setSession).catch(() => setSession(null));
    }, []);

    // Cualquier 401 (sesión vencida) vuelve al inicio de sesión
    const guard = useCallback((promise) => promise.catch((err) => {
        if (err instanceof ApiError && err.status === 401) setSession(null);
        else setError(err.message);
        throw err;
    }), []);

    const loadUnits = useCallback(() => guard(api("units?detalle")).then((d) => setUnitRows(d.units)).catch(() => {}), [guard]);
    const loadClients = useCallback(() => guard(api("clients")).then((d) => setClients(d.clients)).catch(() => {}), [guard]);

    useEffect(() => {
        if (!session) return undefined;
        loadUnits();
        loadClients();
        // otros vendedores pueden cambiar estados: refresco suave
        const id = setInterval(() => { if (document.visibilityState === "visible") loadUnits(); }, 20000);
        return () => clearInterval(id);
    }, [session, loadUnits, loadClients]);

    // Inventario con el estado vigente (base del archivo + cambios guardados)
    const units = useMemo(() => {
        const byId = Object.fromEntries(unitRows.map((r) => [r.id, r]));
        return UNITS.map((u) => {
            const row = byId[u.id] || {};
            return {
                ...u, status: row.status || u.status, buyer: row.buyer || "", discount: row.discount ?? null,
                paid: row.paid ?? null, changes: Array.isArray(row.changes) ? row.changes : [],
                updated_at: row.updated_at, updated_by: row.updated_by,
            };
        });
    }, [unitRows]);

    // Cambia estado, comprador o descuento de una unidad (se ve al instante y se guarda)
    const updateUnit = useCallback(async (id, fields) => {
        const previous = unitRows;
        setUnitRows((rows) => {
            const base = rows.find((r) => r.id === id) || { id, status: UNITS.find((u) => u.id === id)?.status };
            return [...rows.filter((r) => r.id !== id), { ...base, ...fields, updated_at: new Date().toISOString(), updated_by: session?.name }];
        });
        try {
            await guard(api("units", { method: "PATCH", body: { id, ...fields } }));
        } catch {
            setUnitRows(previous);
        }
    }, [unitRows, guard, session]);
    const setUnitStatus = useCallback((id, status) => updateUnit(id, { status }), [updateUnit]);

    const saveClient = useCallback(async (data) => {
        const method = data.id ? "PATCH" : "POST";
        const { client } = await guard(api("clients", { method, body: data }));
        setClients((list) => (data.id ? list.map((c) => (c.id === client.id ? client : c)) : [client, ...list]));
        return client;
    }, [guard]);

    const deleteClient = useCallback(async (id) => {
        await guard(api(`clients?id=${id}`, { method: "DELETE" }));
        setClients((list) => list.filter((c) => c.id !== id));
    }, [guard]);

    const logout = async () => {
        await api("session", { method: "DELETE" }).catch(() => {});
        setSession(null);
        setClients([]);
        setUnitRows([]);
    };

    if (session === undefined) return <div className="p-loading">Cargando…</div>;
    if (!session) return <Login onLogin={setSession} />;
    if (!picked) {
        return (
            <ProjectPicker
                session={session}
                units={units}
                onPick={(id) => { setProjectId(id); setTab("panel"); setPicked(true); window.scrollTo(0, 0); }}
            />
        );
    }

    const project = projectId === "todos" ? null : projectById(projectId);
    const projUnits = project ? units.filter((u) => u.project === project.id) : units;
    const projClients = project ? clients.filter((c) => clientProject(c) === project.id) : clients;
    const dueCount = projClients.filter((c) => followUp(c).due).length;
    const tabLabel = (t) => (t.id === "panel" && !project ? "Resumen" : t.label);

    return (
        <div className="p-app">
            <header className="p-head">
                <div className="p-brand">
                    <img className="p-logo" src="/panel/logo-inarqco.png" alt="INARQ.CO Constructora Salgado S.A.S" />
                    <span className="p-sep" />
                    <span>Panel de ventas</span>
                </div>
                <div className="p-user">
                    <button type="button" className="p-btn-ghost" onClick={() => setPicked(false)}>← Proyectos</button>
                    <span className="p-mono">{session.name}</span>
                    <button type="button" className="p-link" onClick={logout}>Salir</button>
                    {project?.showroom && <a className="p-btn-light" href={project.showroom} target="_blank" rel="noopener">Ver showroom {project.name} ↗</a>}
                </div>
            </header>

            <nav className="p-projects" aria-label="Proyecto">
                {[{ id: "todos", name: "Todos" }, ...PROJECTS].map((p) => (
                    <button key={p.id} type="button" className={projectId === p.id ? "is-on" : ""} style={{ "--c": p.color }} onClick={() => setProjectId(p.id)}>
                        {p.color && <i />}{p.name}
                    </button>
                ))}
            </nav>

            <nav className="p-tabs">
                {TABS.map((t) => (
                    <button key={t.id} type="button" className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>
                        {tabLabel(t)}
                        {t.id === "clientes" && <span className="p-count">{projClients.length}</span>}
                        {t.id === "panel" && dueCount > 0 && <span className="p-count is-hot">{dueCount}</span>}
                    </button>
                ))}
            </nav>

            {error && (
                <div className="p-error" role="alert">
                    {error}
                    <button type="button" onClick={() => setError("")} aria-label="Cerrar">×</button>
                </div>
            )}

            <main className="p-main">
                {tab === "panel" && !project && (
                    <Overview session={session} units={units} clients={clients} onOpenProject={setProjectId} onSaveClient={saveClient} onGoClients={() => setTab("clientes")} />
                )}
                {tab === "panel" && project && (
                    <Dashboard key={project.id} project={project} session={session} units={projUnits} clients={projClients} onUnitStatus={setUnitStatus} onSaveClient={saveClient} onGoClients={() => setTab("clientes")} onOpenUnit={setSheetId} />
                )}
                {tab === "clientes" && (
                    <ClientsView project={project} clients={projClients} units={units} onSave={saveClient} onDelete={deleteClient} />
                )}
                {tab === "unidades" && (project ? [project] : PROJECTS).map((p) => (
                    <UnitsView key={p.id} project={p} units={units.filter((u) => u.project === p.id)} clients={clients} onUnitStatus={setUnitStatus} onUpdateUnit={updateUnit} onOpenUnit={setSheetId} />
                ))}
                {sheetId && units.find((u) => u.id === sheetId) && (
                    <UnitSheet
                        unit={units.find((u) => u.id === sheetId)}
                        clients={clients}
                        session={session}
                        onClose={() => setSheetId(null)}
                        onUnitStatus={setUnitStatus}
                        onUpdateUnit={updateUnit}
                    />
                )}
            </main>
        </div>
    );
}
