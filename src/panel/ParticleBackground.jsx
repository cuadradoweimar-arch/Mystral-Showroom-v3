import { useEffect, useRef } from "react";

/*
Fondo del panel: "Campo de partículas (claro)" (diseño de Weimar en Claude Design).
Una malla de puntos vista en perspectiva, como un terreno que ondula despacio,
con manchas de color difuminadas detrás.

- Queda detrás de todo (las tarjetas son blancas y opacas: no estorba al leer).
- Se adapta a cualquier pantalla: el diseño se hizo a 1440×900 y aquí se
  escala para cubrir la ventana, en computador o celular.
- Se detiene si la pestaña no está a la vista y no se anima si el
  dispositivo pide menos movimiento (accesibilidad).
- Dibuja a unos 30 cuadros por segundo para cuidar la batería del celular.
*/
const PARTICLE = [43, 38, 32]; // #2B2620
const ALTURA = 1; // altura de las ondas (en el diseño: 0.2 a 2.5)
const SPEED = 1; // velocidad (en el diseño: 0 a 3)

// Malla del campo (mismos valores del diseño)
const COLS = 110, ROWS = 46;
const SPAN_X = 3000, NEAR = 160, FAR = 2000;
const CAM_Y = 260, FOCAL = 620;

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
            // Escala tipo "cubrir": el campo llena la ventana como en el diseño
            const scale = Math.max(W / 1440, H / 900);
            const focal = FOCAL * scale;
            const horizon = H * 0.42;
            const amp = 72 * ALTURA;
            for (let j = 0; j < ROWS; j++) {
                const z = FAR - (FAR - NEAR) * (j / (ROWS - 1));
                const depthFade = 1 - (z - NEAR) / (FAR - NEAR);
                const farFade = Math.min(1, depthFade / 0.35);
                const s = 0.5 + 2.1 * depthFade;
                for (let i = 0; i < COLS; i++) {
                    const x = -SPAN_X / 2 + SPAN_X * (i / (COLS - 1));
                    const y = Math.sin(x * 0.0021 + t * 1.6) * amp
                        + Math.sin(z * 0.0032 - t * 2.1) * amp * 0.8
                        + Math.sin((x + z) * 0.0014 + t) * amp * 0.6;
                    const sx = W / 2 + (x * focal) / z;
                    const sy = horizon + ((CAM_Y - y) * focal) / z;
                    if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
                    const edge = Math.sin(Math.min(1, Math.max(0, sx / W)) * Math.PI);
                    const a = 0.85 * (0.04 + 0.76 * depthFade * depthFade) * (0.35 + 0.65 * edge) * farFade * farFade;
                    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(sx, sy, s, 0, 6.2832);
                    ctx.fill();
                }
            }
        };

        const loop = (now) => {
            raf = requestAnimationFrame(loop);
            if (now - last < 33) return; // ~30 cuadros por segundo
            last = now;
            t += 0.0044 * SPEED; // el diseño avanza 0.0022 a 60 cuadros por segundo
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
