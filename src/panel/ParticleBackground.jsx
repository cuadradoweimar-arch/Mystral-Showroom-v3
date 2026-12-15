import { useEffect, useRef } from "react";

/*
Fondo del panel: "Ondas de partículas" (diseño de Weimar en Claude Design).
Manchas de color difuminadas y ondas de puntos que se mueven despacio.

- Queda detrás de todo (las tarjetas son blancas y opacas: no estorba al leer).
- Se detiene si la pestaña no está a la vista y no se anima si el
  dispositivo pide menos movimiento (accesibilidad).
- Dibuja a unos 30 cuadros por segundo para cuidar la batería del celular.
*/
const PARTICLE = [43, 38, 32]; // #2B2620
const WAVES = 7;

export default function ParticleBackground() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext("2d");
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        let W = 0, H = 0, raf = 0, last = 0, t = 0;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const draw = () => {
            const [r, g, b] = PARTICLE;
            ctx.clearRect(0, 0, W, H);
            const step = W < 700 ? 11 : 9;
            for (let i = 0; i < WAVES; i++) {
                const k = i / (WAVES - 1);
                const baseY = H * 0.28 + k * H * 0.5;
                const amp = (34 + 40 * Math.sin(k * 3.1 + 0.6)) * Math.min(1, H / 900);
                const freq = (0.0042 + k * 0.0018) * (1440 / Math.max(W, 360));
                const phase = i * 0.7;
                for (let x = -20; x < W + 20; x += step) {
                    const y = baseY
                        + Math.sin(x * freq + t * 2 + phase) * amp
                        + Math.sin(x * freq * 2.3 - t * 1.4 + phase * 1.7) * amp * 0.35;
                    const fade = Math.sin(Math.min(1, Math.max(0, x / W)) * Math.PI);
                    const pulse = 0.5 + 0.5 * Math.sin(x * 0.02 - t * 6 + i);
                    const a = (0.08 + 0.42 * fade * fade) * (0.55 + 0.45 * pulse) * (0.45 + 0.55 * (1 - Math.abs(k - 0.5) * 1.4));
                    const s = 0.7 + 1.5 * fade * pulse;
                    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(x, y, s, 0, 6.2832);
                    ctx.fill();
                }
            }
        };

        const loop = (now) => {
            raf = requestAnimationFrame(loop);
            if (now - last < 33) return; // ~30 cuadros por segundo
            last = now;
            t += 0.008;
            draw();
        };

        const start = () => { if (!raf && !still) raf = requestAnimationFrame(loop); };
        const stop = () => { cancelAnimationFrame(raf); raf = 0; };
        const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());
        const onResize = () => { resize(); draw(); };

        resize();
        draw();
        start();
        window.addEventListener("resize", onResize);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            stop();
            window.removeEventListener("resize", onResize);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);

    return (
        <div className="p-bg" aria-hidden="true">
            <i className="p-bg-glow is-a" />
            <i className="p-bg-glow is-b" />
            <i className="p-bg-glow is-c" />
            <canvas ref={canvasRef} />
        </div>
    );
}
