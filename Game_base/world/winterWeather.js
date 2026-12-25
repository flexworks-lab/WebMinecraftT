import * as THREE from "three";
import { IS_LOW_POWER_DEVICE, IS_TOUCH_DEVICE } from "../core/performance.js";

// Client-only seasonal weather. It never edits terrain, block data, or saves.
export function createWinterWeather(scene) {
    const count = IS_TOUCH_DEVICE ? 140 : (IS_LOW_POWER_DEVICE ? 240 : 520);
    const radius = 22;
    const fallSpeed = 2.2;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    const geometry = new THREE.BufferGeometry();

    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * radius * 2;
        positions[i * 3 + 1] = Math.random() * 24;
        positions[i * 3 + 2] = (Math.random() - 0.5) * radius * 2;
        velocities[i] = 0.65 + Math.random() * 0.7;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
        color: 0xf2f7ff,
        size: IS_TOUCH_DEVICE ? 0.075 : 0.095,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        sizeAttenuation: true
    });
    const flakes = new THREE.Points(geometry, material);
    flakes.name = "WinterSnowfall";
    flakes.frustumCulled = false;
    flakes.renderOrder = 3;
    flakes.visible = false;
    scene.add(flakes);

    let enabled = true;
    let elapsed = 0;

    function setEnabled(value) {
        enabled = value !== false;
        flakes.visible = enabled;
    }

    function update(camera, deltaTime) {
        if (!enabled || !camera) {
            flakes.visible = false;
            return;
        }
        flakes.visible = true;
        const dt = Math.min(0.05, Math.max(0, Number(deltaTime) || 0));
        elapsed += dt;
        const windX = Math.sin(elapsed * 0.32) * 0.45;
        const windZ = Math.cos(elapsed * 0.24) * 0.25;
        const centerX = camera.position.x;
        const centerY = camera.position.y;
        const centerZ = camera.position.z;

        for (let i = 0; i < count; i++) {
            const index = i * 3;
            positions[index] += (windX + Math.sin(elapsed + i * 0.17) * 0.08) * dt;
            positions[index + 1] -= fallSpeed * velocities[i] * dt;
            positions[index + 2] += windZ * dt;

            if (positions[index + 1] < centerY - 5) {
                positions[index] = (Math.random() - 0.5) * radius * 2;
                positions[index + 1] = 17 + Math.random() * 9;
                positions[index + 2] = (Math.random() - 0.5) * radius * 2;
            }
            if (positions[index] < -radius) positions[index] += radius * 2;
            else if (positions[index] > radius) positions[index] -= radius * 2;
            if (positions[index + 2] < -radius) positions[index + 2] += radius * 2;
            else if (positions[index + 2] > radius) positions[index + 2] -= radius * 2;

            // Store particles relative to the camera so the small effect remains
            // inside a fixed area and never accumulates distant world coordinates.
            positions[index] += centerX - flakes.position.x;
            positions[index + 1] += centerY - flakes.position.y;
            positions[index + 2] += centerZ - flakes.position.z;
        }

        flakes.position.set(centerX, 0, centerZ);
        geometry.attributes.position.needsUpdate = true;
    }

    function dispose() {
        scene.remove(flakes);
        geometry.dispose();
        material.dispose();
    }

    setEnabled(true);
    return { update, setEnabled, dispose };
}
