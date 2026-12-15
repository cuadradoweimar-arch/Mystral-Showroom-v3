import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import PanelApp from "./PanelApp";
import ParticleBackground from "./ParticleBackground";
import "./panel.css";

createRoot(document.getElementById("panel-root")).render(
    <StrictMode>
        <ParticleBackground />
        <div className="p-front">
            <PanelApp />
        </div>
    </StrictMode>,
);
