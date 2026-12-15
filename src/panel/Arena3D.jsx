import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { UNIT_STATUS } from "./util";

/*
Edificio ARENA para el panel: losas, núcleo y volúmenes de color por
apartamento, dibujados aquí (sin cargar el modelo de 390 MB).

Medidas tomadas del modelo de SketchUp "MODELADO EDIFICIO" (metros):
- pisos 1 a 3: parqueaderos y lobby (0 a 10,4 m)
- pisos 4 a 22 de apartamentos: losa cada 3,4 m, piso 4 a 10,4 m
  (el modelo trae 17 pisos; se completan los 19 de la lista de ventas)
- planta típica simétrica, partida por el eje de ascensores y escalera
  (z = -9,69): apto 01 en la mitad norte (z > -9,69), apto 02 en la sur
*/
const FIRST_FLOOR = 4;
const LAST_FLOOR = 22;
const STEP = 3.4;
const SLAB = (floor) => 10.4 + (floor - FIRST_FLOOR) * STEP;
const ROOF = SLAB(LAST_FLOOR) + STEP;
const CENTER = [-14.2, 0, 9.69]; // lleva el centro de la planta al origen

const OUTLINE = [[0.74, -7.39], [1.05, -4.6], [1.85, -1.91], [16.56, -1.91], [16.57, -2.91], [22.86, -2.91], [22.85, -3.41], [24.38, -3.41], [24.26, -1.91], [27.02, -1.91], [27.66, -8.39], [25.34, -8.39], [25.34, -7.89], [24.24, -7.89], [24.23, -7.47], [23.67, -7.47], [23.54, -8.39], [23.67, -12.27], [24.24, -12.26], [24.24, -11.49], [25.34, -11.48], [25.34, -10.99], [27.66, -10.99], [27.02, -17.46], [24.26, -17.46], [24.35, -15.96], [22.87, -15.96], [22.86, -16.46], [16.57, -16.46], [16.56, -17.46], [1.85, -17.46], [1.05, -14.78], [0.74, -11.99], [1.94, -11.98], [1.94, -11.79], [1.54, -11.79], [1.54, -7.59], [1.94, -7.58], [1.94, -7.39]];
const PLAN_01 = [[1.05, -4.6], [1.85, -1.91], [16.56, -1.91], [16.57, -2.91], [22.86, -2.91], [22.85, -3.41], [24.38, -3.41], [24.26, -1.91], [27.02, -1.91], [27.66, -8.39], [25.34, -8.39], [25.34, -7.89], [24.24, -7.89], [24.23, -7.47], [23.67, -7.47], [23.54, -8.39], [23.59, -9.69], [1.54, -9.69], [1.54, -7.59], [1.94, -7.58], [1.94, -7.39], [0.74, -7.39]];
const PLAN_02 = [[23.67, -12.27], [24.24, -12.26], [24.24, -11.49], [25.34, -11.48], [25.34, -10.99], [27.66, -10.99], [27.02, -17.46], [24.26, -17.46], [24.35, -15.96], [22.87, -15.96], [22.86, -16.46], [16.57, -16.46], [16.56, -17.46], [1.85, -17.46], [1.05, -14.78], [0.74, -11.99], [1.94, -11.98], [1.94, -11.79], [1.54, -11.79], [1.54, -9.69], [23.59, -9.69]];

function extrude(plan, height) {
    // la forma se dibuja en (x, -z) y se extruye hacia arriba
    const shape = new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    return geometry;
}

function UnitVolume({ unit, geometry, dim, selected, onSelect, onHover }) {
    const color = UNIT_STATUS[unit.status]?.color || "#888";
    return (
        <mesh
            geometry={geometry}
            position={[0, SLAB(Number(unit.floor)) + 0.28, 0]}
            onClick={(e) => { e.stopPropagation(); onSelect(unit.id); }}
            onPointerOver={(e) => { e.stopPropagation(); onHover(unit.id); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}
        >
            <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={selected ? 0.7 : 0.22}
                transparent
                opacity={dim ? 0.1 : selected ? 0.95 : 0.8}
                depthWrite={!dim}
            />
            <Edges color={selected ? "#000000" : "#ffffff"} threshold={20} />
        </mesh>
    );
}

// Losas, base de parqueaderos, núcleo y cubierta en gris claro
function Shell() {
    const parts = useMemo(() => {
        const slab = extrude(OUTLINE, 0.25);
        const podium = extrude(OUTLINE, SLAB(FIRST_FLOOR));
        const core = new THREE.BoxGeometry(9.3, ROOF - SLAB(FIRST_FLOOR) + 2.2, 5.6);
        return { slab, podium, core };
    }, []);
    const levels = [];
    for (let f = FIRST_FLOOR; f <= LAST_FLOOR + 1; f++) levels.push(f === LAST_FLOOR + 1 ? ROOF : SLAB(f));
    return (
        <group>
            <mesh geometry={parts.podium} raycast={() => {}}>
                <meshStandardMaterial color="#9aa0aa" transparent opacity={0.35} depthWrite={false} />
            </mesh>
            {levels.map((y) => (
                <mesh key={y} geometry={parts.slab} position={[0, y, 0]} raycast={() => {}}>
                    <meshStandardMaterial color="#7d8290" transparent opacity={0.45} depthWrite={false} />
                </mesh>
            ))}
            <mesh geometry={parts.core} position={[17.5, (SLAB(FIRST_FLOOR) + ROOF + 2.2) / 2, -9.69]} raycast={() => {}}>
                <meshStandardMaterial color="#7d8290" transparent opacity={0.3} depthWrite={false} />
            </mesh>
        </group>
    );
}

export default function Arena3D({ units, focusFloor, selectedId, onSelect }) {

    const [hover, setHover] = useState(null);
    const geometries = useMemo(() => ({
        "01": extrude(PLAN_01, STEP - 0.4),
        "02": extrude(PLAN_02, STEP - 0.4),
    }), []);

    return (
        <div className="p-building is-tall">
            <Canvas camera={{ position: [105, 62, 120], fov: 30 }} dpr={[1, 2]} onPointerMissed={() => onSelect(null)}>
                <ambientLight intensity={0.75} />
                <directionalLight position={[40, 90, 50]} intensity={1.1} />
                <directionalLight position={[-50, 20, -40]} intensity={0.35} />
                <group rotation={[0, 0.35, 0]}>
                    <group position={CENTER}>
                        {units.map((unit) => (
                            <UnitVolume
                                key={unit.id}
                                unit={unit}
                                geometry={geometries[unit.id.slice(-2)]}
                                dim={Boolean(focusFloor) && unit.floor !== focusFloor}
                                selected={selectedId === unit.id || hover === unit.id}
                                onSelect={onSelect}
                                onHover={setHover}
                            />
                        ))}
                        <Shell />
                    </group>
                </group>
                <OrbitControls
                    target={[0, 38, 0]}
                    enableZoom={false}
                    enablePan={false}
                    autoRotate={!selectedId && !hover}
                    autoRotateSpeed={0.6}
                    minPolarAngle={0.5}
                    maxPolarAngle={1.5}
                />
            </Canvas>
        </div>
    );
}
