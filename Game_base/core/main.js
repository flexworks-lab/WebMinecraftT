import * as THREE from "three";
import { createPerspectiveCameraRig } from "../player/perspectiveCamera.js";
import { IS_TOUCH_DEVICE, IS_LOW_POWER_DEVICE } from "./performance.js";
import { createWorld, clearWorld, CHUNK_SIZE, updateChunkVisibility, getPerformanceStats, getBlockAt, getBlockCollisionBoxes, setBlockAt, getBlockTypes, isPointInWater, setChunkLoadConcurrency, getChunkLoadConcurrency, setWorldSeed, getWorldSeed, getTerrainProfile, getBiomeAt, setRenderDistance, setChunkShadowRendering, SEA_LEVEL } from "../world/world.js";
import { setupControls, resetView, keys } from "../player/controls.js";
import { updatePlayer } from "../player/player.js";
import {
    updateLocalAvatar as updateLocalCharacterVisual,
    updateMultiplayerAvatars as updateRemoteCharacterVisuals
} from "../multiplayer/multiplayerAvatars.js";
import { setupInteraction } from "../player/interaction.js";
import { initSavedWorlds } from "../world/worlds.js";
import { setWorldSeedForPersistence } from "../world/worldSave.js";
import { setupWorldClouds, setWorldCloudSeed } from "../world/worldClouds.js";
import { setupWaterPhysics, updateWaterPhysics, resetWaterPhysics, getWaterPerformanceStats } from "../world/waterPhysicsMinecraft.js";
import { spawnBlockBreakParticles } from "../world/blockParticles.js";
import { createWinterWeather } from "../world/winterWeather.js";
import { createDevPerformanceLab } from "./devPerformanceLab.js";
import { clearHotbar } from "../inventory/inventory.js";
import "../player/characterEditor.js";
import "../world/background.js";
import "./loadingScreen.js";
import "../accounts/auth.js";
import "../multiplayer/chat.js";
import "../ui/menuTips.js";
import "../ui/bugReport.js";
import { getWorldMode } from "../inventory/survivalMode.js";
import "../inventory/survivalRules.js";

const BASE_PIXEL_RATIO = IS_LOW_POWER_DEVICE ? 0.76 : 0.95;
const LIGHTING_BLOCKS = getBlockTypes();

const scene = new THREE.Scene();
const winterWeather = createWinterWeather(scene);
const skyColor = new THREE.Color(0x87ceeb);
const caveFogColor = new THREE.Color(0x252a2e);
const underwaterColor = new THREE.Color(0x071b2b);
const skyLightColor = new THREE.Color(0xc5e7ff);
const groundLightColor = new THREE.Color(0x514b40);
const sunColor = new THREE.Color(0xffe8c4);
const fillColor = new THREE.Color(0x8eb9e6);
scene.background = skyColor.clone();
scene.fog = new THREE.Fog(skyColor.clone(), 26, 72);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 260);
camera.position.set(0, 7, 5);
camera.up.set(0, 1, 0);
camera.rotation.order = "YXZ";

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(BASE_PIXEL_RATIO);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
window.__webminecraftRenderer = renderer;
window.__webminecraftCamera = camera;
window.__webminecraftScene = scene;

// Capture a game-only frame through an off-screen render target. This keeps
// preserveDrawingBuffer disabled on the live renderer, avoiding a permanent
// performance cost while still producing a clean screenshot for bug reports.
window.__webminecraftCaptureFrame = async function(options = {}) {
    const sourceWidth = Math.max(1, renderer.domElement.width || window.innerWidth);
    const sourceHeight = Math.max(1, renderer.domElement.height || window.innerHeight);
    const maxWidth = Math.max(320, Math.min(1920, Number(options.maxWidth) || 1280));
    const scale = Math.min(1, maxWidth / sourceWidth);
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const target = new THREE.WebGLRenderTarget(width, height, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false
    });
    target.texture.colorSpace = THREE.SRGBColorSpace;
    target.texture.generateMipmaps = false;

    const previousTarget = renderer.getRenderTarget();
    const previousViewport = renderer.getViewport(new THREE.Vector4());
    const previousScissor = renderer.getScissor(new THREE.Vector4());
    const previousScissorTest = renderer.getScissorTest();
    const pixels = new Uint8Array(width * height * 4);
    try {
        renderer.setRenderTarget(target);
        renderer.setViewport(0, 0, width, height);
        renderer.setScissorTest(false);
        renderer.clear(true, true, true);
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } finally {
        renderer.setRenderTarget(previousTarget);
        renderer.setViewport(previousViewport);
        renderer.setScissor(previousScissor);
        renderer.setScissorTest(previousScissorTest);
        target.dispose();
    }

    const imageCanvas = document.createElement("canvas");
    imageCanvas.width = width;
    imageCanvas.height = height;
    const context = imageCanvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Could not prepare the screenshot image.");
    const imageData = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
        const sourceStart = (height - 1 - y) * width * 4;
        const destinationStart = y * width * 4;
        imageData.data.set(pixels.subarray(sourceStart, sourceStart + width * 4), destinationStart);
    }
    context.putImageData(imageData, 0, 0);
    const quality = THREE.MathUtils.clamp(Number(options.quality) || 0.74, 0.4, 0.92);
    return await new Promise((resolve, reject) => {
        imageCanvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error("The browser could not encode the screenshot."));
        }, "image/jpeg", quality);
    });
};
window.dispatchEvent(new Event("webminecraft:runtime-ready"));

const skyLight = new THREE.HemisphereLight(skyLightColor, groundLightColor, 0.82);
scene.add(skyLight);

const ambientLight = new THREE.AmbientLight(0x98a4ad, 0.20);
scene.add(ambientLight);

const sun = new THREE.DirectionalLight(sunColor, 1.55);
sun.position.set(45, 85, 30);
sun.castShadow = !IS_TOUCH_DEVICE;
sun.shadow.mapSize.width = 1024;
sun.shadow.mapSize.height = 1024;
sun.shadow.camera.left = -76;
sun.shadow.camera.right = 76;
sun.shadow.camera.top = 76;
sun.shadow.camera.bottom = -76;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 210;
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2.5;
scene.add(sun);
scene.add(sun.target);

const fillLight = new THREE.DirectionalLight(fillColor, 0.08);
fillLight.position.set(-38, 58, -26);
fillLight.castShadow = false;
scene.add(fillLight);
scene.add(fillLight.target);

const depthLight = new THREE.PointLight(0x6f879b, 0, 12, 2);
scene.add(depthLight);

const params = new URLSearchParams(window.location.search);
function normalizeSeed(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return null;
    return Math.floor(Math.abs(numeric)) >>> 0;
}
function makeNewSeed() {
    try {
        const values = new Uint32Array(2);
        crypto.getRandomValues(values);
        return (values[0] * 4096 + (values[1] >>> 20)) >>> 0;
    } catch {
        return Math.floor(Math.random() * 4294967296) >>> 0;
    }
}
const urlSeed = normalizeSeed(params.get("seed"));
if (urlSeed !== null) setWorldSeed(urlSeed);
createWorld(scene);
setupWaterPhysics(scene);
setupWorldClouds(scene, camera);
setWorldCloudSeed(getWorldSeed());
const mobileMode = params.get("mobile") === "1" || params.get("mode") === "mobile";
if (mobileMode) document.body.classList.add("mobile-mode");

let gameStarted = false;
let worldLoadingForStart = false;
let weatherBiome = "plains";
let lastWeatherBiomeX = Infinity;
let lastWeatherBiomeZ = Infinity;
let lastWeatherBiomeSample = 0;
// Every fresh page load starts in first person. F5 can still change the
// perspective for the current session, but that choice never affects spawning.
let cameraPerspectiveMode = "first";
try { localStorage.setItem("webminecraft-camera-perspective", "first"); } catch {}
window.__webminecraftCameraPerspective = cameraPerspectiveMode;
const defaults = { shadows: !IS_TOUCH_DEVICE && !IS_LOW_POWER_DEVICE, shadowQuality: IS_LOW_POWER_DEVICE ? 512 : 1024, pixelRatio: BASE_PIXEL_RATIO, lightingQuality: IS_LOW_POWER_DEVICE ? "balanced" : "high", brightness: 1 };
let settings;
try { const saved = JSON.parse(localStorage.getItem("webminecraft-settings") || "null"); settings = { ...defaults, ...(saved && typeof saved === "object" ? saved : {}) }; }
catch { settings = { ...defaults }; }

const extendedDefaults = {
    fov: 75, renderDistance: IS_TOUCH_DEVICE ? 60 : (IS_LOW_POWER_DEVICE ? 90 : 180), fog: true, waterEffects: true,
    masterVolume: 1, soundEffects: true, music: true
};
let extendedSettings = { ...extendedDefaults };
try {
    const saved = JSON.parse(localStorage.getItem("webminecraft-settings-v2") || "null");
    if (saved && typeof saved === "object") extendedSettings = { ...extendedDefaults, ...saved };
} catch {}
if (IS_TOUCH_DEVICE) {
    if (extendedSettings.deviceProfile !== "touch") extendedSettings.renderDistance = 60;
    if (extendedSettings.lightingQuality === "high") extendedSettings.lightingQuality = "balanced";
}
// Bound the saved view distance: each extra chunk ring adds many meshes and
// makes both world generation and rendering significantly more expensive.
const renderDistanceCap = IS_TOUCH_DEVICE ? 60 : (IS_LOW_POWER_DEVICE ? 90 : 240);
const requestedRenderDistance = Number(extendedSettings.renderDistance);
extendedSettings.renderDistance = Number.isFinite(requestedRenderDistance) && requestedRenderDistance > 0
    ? Math.min(requestedRenderDistance, renderDistanceCap)
    : renderDistanceCap;
if (IS_LOW_POWER_DEVICE) {
    settings.shadows = false;
    settings.shadowQuality = Math.min(Number(settings.shadowQuality) || 512, 512);
    settings.pixelRatio = 1;
    if (extendedSettings.lightingQuality === "high") extendedSettings.lightingQuality = "balanced";
}
settings.pixelRatio = THREE.MathUtils.clamp(
    Number(settings.pixelRatio) || BASE_PIXEL_RATIO,
    0.70,
    IS_LOW_POWER_DEVICE ? 0.82 : 1.05
);
settings.lightingQuality = extendedSettings.lightingQuality ?? settings.lightingQuality;
settings.brightness = Number(extendedSettings.brightness ?? settings.brightness);
camera.fov = THREE.MathUtils.clamp(Number(extendedSettings.fov) || 75, 60, 110);
camera.updateProjectionMatrix();
setRenderDistance(extendedSettings.renderDistance);
window.__webminecraftAudioSettings = {
    masterVolume: Number(extendedSettings.masterVolume ?? 1),
    soundEffects: extendedSettings.soundEffects !== false,
    music: extendedSettings.music !== false
};

function saveSettings() { try { localStorage.setItem("webminecraft-settings", JSON.stringify(settings)); } catch {} }
function getLightingProfile() {
    // Minecraft-style daylight: warm directional sunlight with cool sky bounce.
    if (settings.lightingQuality === "performance") {
        return { sun: 1.22, sky: 0.72, ambient: 0.16, fill: 0.035 };
    }
    if (settings.lightingQuality === "balanced") {
        return { sun: 1.36, sky: 0.82, ambient: 0.17, fill: 0.05 };
    }
    return { sun: 1.48, sky: 0.89, ambient: 0.18, fill: 0.065 };
}
function applySettings() {
    const shadowsEnabled = Boolean(settings.shadows) && !IS_TOUCH_DEVICE && !IS_LOW_POWER_DEVICE;
    const requestedShadowQuality = Number(settings.shadowQuality) || (IS_LOW_POWER_DEVICE ? 512 : 1024);
    const effectiveShadowQuality = IS_LOW_POWER_DEVICE
        ? THREE.MathUtils.clamp(requestedShadowQuality, 256, 512)
        : THREE.MathUtils.clamp(requestedShadowQuality, 512, 1536);

    renderer.shadowMap.enabled = shadowsEnabled;
    sun.castShadow = shadowsEnabled;
    sun.shadow.mapSize.width = effectiveShadowQuality;
    sun.shadow.mapSize.height = effectiveShadowQuality;
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 48;
    sun.shadow.camera.bottom = -48;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 180;
    sun.shadow.bias = -0.00018;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.needsUpdate = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const requestedPixelRatio = Number(settings.pixelRatio) || BASE_PIXEL_RATIO;
    const pixelRatioCap = IS_LOW_POWER_DEVICE ? 0.82 : 1.05;
    renderer.setPixelRatio(THREE.MathUtils.clamp(requestedPixelRatio, 0.70, pixelRatioCap));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94 + settings.brightness * 0.06;

    const profile = getLightingProfile();
    ambientLight.intensity = profile.ambient;
    fillLight.intensity = profile.fill;
    skyLight.intensity = profile.sky;
    sun.intensity = profile.sun;

    setChunkShadowRendering(shadowsEnabled, camera.position.x, camera.position.z);
    for (const object of scene.children) {
        if (!object.isMesh || object.userData?.isChunk) continue;
        object.castShadow = shadowsEnabled;
        object.receiveShadow = shadowsEnabled;
    }
    updateDepthLighting();
}
function smoothStep(edge0, edge1, value) { const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1); return t * t * (3 - 2 * t); }
function isLightingSolid(x, y, z) {
    const type = getBlockAt(Math.floor(x), Math.floor(y), Math.floor(z));
    if (type === LIGHTING_BLOCKS.AIR || type === LIGHTING_BLOCKS.OAK_DOOR || type === LIGHTING_BLOCKS.LEAVES) return false;
    return 1;
}

function measureSkyVisibility(x, y, z) {
    if (document.body.classList.contains("webminecraft-flat")) return 1;

    // Measure how much of the upper hemisphere is actually open to the sky.
    // Unlike the old depth-based system, this makes a shallow enclosed hole
    // dark while a cave with a large opening stays close to daylight.
    const directions = IS_TOUCH_DEVICE
        ? [
            [0, 1, 0, 1.00],
            [0.35, 0.94, 0, 0.80],
            [-0.35, 0.94, 0, 0.80],
            [0, 0.94, 0.35, 0.80],
            [0, 0.94, -0.35, 0.80]
        ]
        : [
            [0, 1, 0, 1.00],
            [0.29, 0.96, 0, 0.90],
            [-0.29, 0.96, 0, 0.90],
            [0, 0.96, 0.29, 0.90],
            [0, 0.96, -0.29, 0.90],
            [0.43, 0.90, 0.18, 0.82],
            [-0.43, 0.90, 0.18, 0.82]
        ];

    const maxDistance = IS_TOUCH_DEVICE ? 14 : 18;
    const step = IS_TOUCH_DEVICE ? 1.75 : 1.4;

    let weightedOpen = 0;
    let totalWeight = 0;

    for (const [dx, dy, dz, weight] of directions) {
        const direction = new THREE.Vector3(dx, dy, dz).normalize();
        let open = 1;

        for (let distance = 1.0; distance <= maxDistance; distance += step) {
            const px = x + direction.x * distance;
            const py = y + direction.y * distance;
            const pz = z + direction.z * distance;
            if (isLightingSolid(px, py, pz)) {
                open = 0;
                break;
            }
        }

        weightedOpen += open * weight;
        totalWeight += weight;
    }

    return THREE.MathUtils.clamp(weightedOpen / Math.max(totalWeight, 0.0001), 0, 1);
}


let cachedWaterX = NaN;
let cachedWaterY = NaN;
let cachedWaterZ = NaN;
let cachedWaterFloor = 0;
let cachedWaterSurface = 0;
let cachedTerrainProfile = null;
let cachedUnderwater = false;
let cachedSkyVisibility = 1;
let cachedLightingSampleX = NaN;
let cachedLightingSampleY = NaN;
let cachedLightingSampleZ = NaN;
let cachedLightingKey = "";

const SKY_CHECK_DISTANCE = 28;
const SKY_CHECK_STEP = 0.7;
const SKY_CHECK_RAYS = [
    [0, 0, 0],
    [0.22, 0, 0],
    [-0.22, 0, 0],
    [0, 0, 0.22],
    [0, 0, -0.22]
];

function updateDepthLighting() {
    const x = Math.floor(camera.position.x);
    const y = camera.position.y;
    const z = Math.floor(camera.position.z);

    if (x !== cachedWaterX || Math.floor(y) !== Math.floor(cachedWaterY) || z !== cachedWaterZ) {
        cachedWaterX = x;
        cachedWaterY = Math.floor(y);
        cachedWaterZ = z;

        if (document.body.classList.contains("webminecraft-flat")) {
            cachedWaterFloor = -Infinity;
            cachedWaterSurface = -Infinity;
            cachedTerrainProfile = null;
        } else {
            cachedTerrainProfile = getTerrainProfile(x, z);
            cachedWaterFloor = cachedTerrainProfile.height + 0.5;
            cachedWaterSurface = SEA_LEVEL + 0.42;
        }
    }

    cachedUnderwater = y < cachedWaterSurface - 0.02 && y > cachedWaterFloor + 0.05;
    const underwaterVisuals = cachedUnderwater && extendedSettings.waterEffects !== false;

    const sampleX = camera.position.x;
    const sampleY = camera.position.y;
    const sampleZ = camera.position.z;
    const movedForLighting =
        !Number.isFinite(cachedLightingSampleX) ||
        Math.hypot(
            sampleX - cachedLightingSampleX,
            sampleY - cachedLightingSampleY,
            sampleZ - cachedLightingSampleZ
        ) >= (IS_TOUCH_DEVICE ? 1.5 : 1.0);

    if (movedForLighting) {
        cachedLightingSampleX = sampleX;
        cachedLightingSampleY = sampleY;
        cachedLightingSampleZ = sampleZ;
        cachedSkyVisibility = measureSkyVisibility(sampleX, sampleY, sampleZ);
    }

    const profile = getLightingProfile();

    // Keep the sky-opening system as the main source of daylight, then add a
    // smooth depth falloff. This means a large opening can still illuminate a
    // deep cave, but going farther underground naturally makes it darker.
    const openingLight = smoothStep(0.10, 0.76, cachedSkyVisibility);

    let undergroundDepth = 0;
    if (!document.body.classList.contains("webminecraft-flat")) {
        const terrain = cachedTerrainProfile || getTerrainProfile(x, z);
        const playerFeetY = y - 1.8;
        const surfaceY = Number(terrain?.height);
        if (Number.isFinite(surfaceY)) {
            undergroundDepth = Math.max(0, surfaceY + 1 - playerFeetY);
        }
    }

    // The first few blocks below the surface change gently; deeper areas keep
    // getting darker without becoming completely black.
    const depthT = smoothStep(0, 40, undergroundDepth);
    const depthSunFactor = THREE.MathUtils.lerp(1, 0.34, depthT);
    const depthSkyFactor = THREE.MathUtils.lerp(1, 0.52, depthT);
    const depthAmbientFactor = THREE.MathUtils.lerp(1, 0.70, depthT);
    const depthFillFactor = THREE.MathUtils.lerp(1, 0.58, depthT);

    const sunOpeningFactor = THREE.MathUtils.lerp(0.10, 1, openingLight);
    const skyOpeningFactor = THREE.MathUtils.lerp(0.16, 1, openingLight);
    const ambientOpeningFactor = THREE.MathUtils.lerp(0.20, 1, openingLight);
    const fillOpeningFactor = THREE.MathUtils.lerp(0.12, 1, openingLight);

    const waterSunFactor = underwaterVisuals ? 0.22 : 1;
    const waterSkyFactor = underwaterVisuals ? 0.34 : 1;
    const waterAmbientFactor = underwaterVisuals ? 0.50 : 1;
    const waterFillFactor = underwaterVisuals ? 0.18 : 1;

    const targetSun = profile.sun * sunOpeningFactor * depthSunFactor * waterSunFactor;
    const targetSky = profile.sky * skyOpeningFactor * depthSkyFactor * waterSkyFactor;
    const targetAmbient = profile.ambient * ambientOpeningFactor * depthAmbientFactor * waterAmbientFactor;
    const targetFill = profile.fill * fillOpeningFactor * depthFillFactor * waterFillFactor;

    const exposureBase = 0.92 + settings.brightness * 0.08;
    const caveExposure = THREE.MathUtils.lerp(0.58, 1, openingLight);
    const depthExposure = THREE.MathUtils.lerp(0.72, 1, 1 - depthT);
    const underwaterExposure = underwaterVisuals ? 0.66 : 1;
    const targetExposure = exposureBase * caveExposure * depthExposure * underwaterExposure;

    const lightingKey = [
        Math.round(targetSun * 100),
        Math.round(targetSky * 100),
        Math.round(targetAmbient * 100),
        Math.round(targetFill * 100),
        Math.round(targetExposure * 100),
        Math.round(openingLight * 100),
        Math.round(cachedSkyVisibility * 100),
        Math.round(undergroundDepth * 10),
        Math.round(depthT * 100),
        underwaterVisuals,
        extendedSettings.fog !== false,
        extendedSettings.waterEffects !== false
    ].join("|");

    if (lightingKey === cachedLightingKey) return;
    cachedLightingKey = lightingKey;

    sun.intensity = targetSun;
    skyLight.intensity = targetSky;
    ambientLight.intensity = targetAmbient;
    fillLight.intensity = targetFill;
    depthLight.intensity = underwaterVisuals ? 0.16 : 0;
    depthLight.position.set(camera.position.x, camera.position.y - 1.2, camera.position.z);
    renderer.toneMappingExposure = targetExposure;

    if (underwaterVisuals) {
        scene.background.lerpColors(skyColor, underwaterColor, 0.98);
        scene.fog.color.lerpColors(skyColor, underwaterColor, 0.98);
        scene.fog.near = extendedSettings.fog === false ? 1000000 : 1.8;
        scene.fog.far = extendedSettings.fog === false ? 1000001 : 26;
    } else if (openingLight < 0.92 || depthT > 0.02) {
        const caveAmount = 1 - openingLight;
        const depthFog = depthT;
        scene.background.copy(skyColor);
        scene.fog.color.copy(extendedSettings.fog === false ? skyColor : caveFogColor);
        scene.fog.near = extendedSettings.fog === false ? 1000000 : THREE.MathUtils.lerp(26, 8, Math.max(caveAmount, depthFog * 0.65));
        scene.fog.far = extendedSettings.fog === false ? 1000001 : THREE.MathUtils.lerp(72, 44, Math.max(caveAmount, depthFog * 0.65));
    } else {
        scene.background.copy(skyColor);
        scene.fog.color.copy(skyColor);
        scene.fog.near = extendedSettings.fog === false ? 1000000 : 26;
        scene.fog.far = extendedSettings.fog === false ? 1000001 : 72;
    }

    skyLight.color.copy(skyLightColor);
    skyLight.groundColor.copy(groundLightColor);
    sun.color.copy(sunColor);
    fillLight.color.copy(fillColor);
}


function applyExtendedSettings(next = {}) {
    if (!next || typeof next !== "object") return;
    extendedSettings = { ...extendedSettings, ...next };
    // Keep settings events from restoring costly desktop graphics preferences
    // or a huge view distance after the low-power profile has been applied.
    const renderDistanceCap = IS_TOUCH_DEVICE ? 60 : (IS_LOW_POWER_DEVICE ? 90 : 240);
    const requestedDistance = Number(extendedSettings.renderDistance);
    extendedSettings.renderDistance = Number.isFinite(requestedDistance) && requestedDistance > 0
        ? Math.min(requestedDistance, renderDistanceCap)
        : renderDistanceCap;
    settings.shadows = IS_TOUCH_DEVICE || IS_LOW_POWER_DEVICE
        ? false
        : (typeof extendedSettings.shadows === "boolean" ? extendedSettings.shadows : Boolean(settings.shadows));
    const requestedShadowQuality = Number(extendedSettings.shadowQuality ?? settings.shadowQuality) || 1024;
    settings.shadowQuality = IS_LOW_POWER_DEVICE
        ? Math.min(512, Math.max(256, requestedShadowQuality))
        : Math.min(1536, Math.max(512, requestedShadowQuality));
    const requestedPixelRatio = Number(extendedSettings.pixelRatio ?? settings.pixelRatio) || BASE_PIXEL_RATIO;
    settings.pixelRatio = THREE.MathUtils.clamp(requestedPixelRatio, 0.70, IS_LOW_POWER_DEVICE ? 0.82 : 1.05);
    settings.lightingQuality = IS_LOW_POWER_DEVICE && extendedSettings.lightingQuality === "high"
        ? "balanced"
        : (extendedSettings.lightingQuality || defaults.lightingQuality);
    settings.brightness = Number.isFinite(Number(extendedSettings.brightness)) ? Number(extendedSettings.brightness) : 1;
    camera.fov = THREE.MathUtils.clamp(Number(extendedSettings.fov) || 75, 60, 110);
    camera.updateProjectionMatrix();
    setRenderDistance(extendedSettings.renderDistance);
    window.__webminecraftAudioSettings = {
        masterVolume: Math.max(0, Math.min(1, Number(extendedSettings.masterVolume ?? 1))),
        soundEffects: extendedSettings.soundEffects !== false,
        music: extendedSettings.music !== false
    };
    cachedLightingKey = "";
    applySettings();
}
window.addEventListener("webminecraft-setting-changed", event => {
    const prefs = event.detail?.settings || (event.detail?.name ? { [event.detail.name]: event.detail.value } : null);
    if (prefs) applyExtendedSettings(prefs);
});
window.addEventListener("webminecraft-settings-ready", event => {
    if (event.detail?.settings) applyExtendedSettings(event.detail.settings);
});
window.addEventListener("webminecraft-settings-reset", () => {
    try {
        const saved = JSON.parse(localStorage.getItem("webminecraft-settings-v2") || "null");
        if (saved && typeof saved === "object") applyExtendedSettings(saved);
    } catch {}
});

applySettings();

const mainMenu = document.getElementById("mainMenu");
const playButton = document.getElementById("playButton");
const multiplayerButton = document.getElementById("multiplayerButton");
const menuSettingsButton = document.getElementById("menuSettingsButton");
const seedMenu = document.getElementById("seedMenu");
const seedInput = document.getElementById("seedInput");
const seedTitle = document.getElementById("seedTitle");
const seedSubtitle = document.getElementById("seedSubtitle");
const seedLinkStatus = document.getElementById("seedLinkStatus");
const copySeedButton = document.getElementById("copySeedButton");
const copyWorldLinkButton = document.getElementById("copyWorldLinkButton");
const openWorldButton = document.getElementById("openWorldButton");
const openSeedButton = document.getElementById("openSeedButton");
const mobileModeButton = document.getElementById("mobileModeButton");
const devPerformanceButton = document.getElementById("devPerformanceButton");
const settingsButton = document.getElementById("settingsButton");
const settingsMenu = document.getElementById("settingsMenu");
const closeSettings = document.getElementById("closeSettings");
const settingsCloseTop = document.getElementById("settingsCloseTop");
const menuUpdates = document.getElementById("menuUpdates");
const crosshair = document.getElementById("crosshair");
const hotbar = document.getElementById("hotbar");

function createMobileSettingsButton() {
    if (document.getElementById("mobilePauseButton")) return;
    const button = document.createElement("button");
    button.id = "mobilePauseButton";
    button.type = "button";
    button.setAttribute("aria-label", "Pause");
    button.setAttribute("title", "Pause");
    button.textContent = "⏸";
    button.addEventListener("pointerdown", event => {
        if (!gameStarted || !mobileMode) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        window.webminecraftPause?.open?.(event);
    }, true);

    const style = document.createElement("style");
    style.textContent = `
#mobilePauseButton{
    display:none;
    position:fixed;
    top:max(12px,env(safe-area-inset-top));
    right:max(12px,env(safe-area-inset-right));
    width:52px;
    height:52px;
    padding:0;
    align-items:center;
    justify-content:center;
    border:2px solid #111;
    border-top-color:#aaa;
    border-left-color:#aaa;
    border-radius:9px;
    background:linear-gradient(180deg,#6b756c,#4e5751);
    color:#fff;
    font-size:27px;
    line-height:1;
    cursor:pointer;
    z-index:80;
    box-shadow:0 4px 0 #171b17,0 6px 15px rgba(0,0,0,.28);
    touch-action:manipulation;
}
#mobilePauseButton:active{
    transform:translateY(2px);
}
body.mobile-mode.webminecraft-in-world #mobilePauseButton{
    display:flex !important;
}
body.mobile-mode #settingsButton{
    display:flex !important;
}
`;
    document.head.appendChild(style);
    document.body.appendChild(button);
}
function openSettings() { if (settingsMenu) { settingsMenu.style.display = "flex"; document.exitPointerLock?.(); } }
function hasOpenMenuScreen() {
    const selectors = [
        "#mainMenu",
        "#seedMenu",
        "#settingsMenu",
        "#pauseMenu",
        "#inventoryScreen",
        "#survivalInventoryScreen",
        "#craftingTableScreen",
        "#multiplayerMenu",
        "#friendsModal",
        "#newsCenter",
        "#accountModal",
        "#welcomeScreen",
        "#devControlsPanel",
        "#bugReportModal"
    ];
    return selectors.some(selector => {
        const element = document.querySelector(selector);
        if (!element) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const visible = style.display !== "none"
            && style.visibility !== "hidden"
            && Number(style.opacity || 1) > 0
            && rect.width > 0
            && rect.height > 0;
        if (!visible) return false;
        if (element.classList.contains("open")) return true;
        if (element.getAttribute("aria-hidden") === "false") return true;
        return style.pointerEvents !== "none";
    });
}
window.__webminecraftHasOpenMenu = hasOpenMenuScreen;
function requestPointerLock() {
    // Keep the mouse free while the developer performance lab is open.
    if (window.__webminecraftDevBenchActive || !gameStarted || mobileMode || hasOpenMenuScreen()) return;
    if (document.pointerLockElement !== document.body) document.body.requestPointerLock?.();
}
function closeSettingsMenu(lockMouse = false) {
    if (!settingsMenu) return;
    if (lockMouse) requestPointerLock();
    settingsMenu.style.display = "none";
    if (!lockMouse && gameStarted && !mobileMode) setTimeout(requestPointerLock, 0);
}
function setMobileMode(enabled) { const url = new URL(window.location.href); if (enabled) url.searchParams.set("mobile", "1"); else url.searchParams.delete("mobile"); url.searchParams.delete("mode"); window.location.href = url.toString(); }
function returnToHomeScreen() {
    gameStarted = false;
    document.exitPointerLock?.();
    window.__webminecraftHideWorldLoading?.();
    for (const selector of ["#seedMenu","#settingsMenu","#pauseMenu","#inventoryScreen","#survivalInventoryScreen","#craftingTableScreen","#friendsModal","#newsCenter","#accountModal","#devControlsPanel","#multiplayerMenu"]) {
        const element = document.querySelector(selector);
        if (!element) continue;
        element.style.display = "none";
        if (element.hasAttribute("aria-hidden")) element.setAttribute("aria-hidden","true");
    }
    document.body.classList.remove("webminecraft-in-world","webminecraft-survival","webminecraft-creative","webminecraft-visitor","webminecraft-game-paused");
    if (mainMenu) {
        mainMenu.style.display = "";
        mainMenu.setAttribute("aria-hidden","false");
    }
    setMenuUiVisible(true);
}
function setMenuUiVisible(visible) {
    const display = visible ? "" : "none";
    if (crosshair) crosshair.style.display = display;
    if (hotbar) hotbar.style.display = display;
    if (settingsButton) settingsButton.style.display = (!visible && gameStarted && mobileMode) ? "flex" : display;
    if (menuUpdates) menuUpdates.style.display = visible ? "block" : "none";
    if (performanceHud) performanceHud.style.display = display;
    if (visible) {
        if (statsContextMenu) statsContextMenu.style.display = "none";
        if (nerdStatsPanel) nerdStatsPanel.style.display = "none";
    }
}

window.addEventListener("webminecraft:return-home", () => { returnToHomeScreen(); });

function isSpawnFloorBlock(type) {
    const types = getBlockTypes();
    const id = Number(type);
    if (!Number.isFinite(id) || id === types.AIR || id === types.LEAVES || id === types.OAK_DOOR) return false;
    // Do not treat partial shapes as a full standing floor.
    if (id >= 51 && id <= 154) return false;
    return true;
}

function isSafeSpawnPosition(x, floorY, z) {
    const types = getBlockTypes();
    return (
        isSpawnFloorBlock(getBlockAt(x, floorY, z)) &&
        getBlockAt(x, floorY + 1, z) === types.AIR &&
        getBlockAt(x, floorY + 2, z) === types.AIR
    );
}

function findRandomSpawn() {
    const types = getBlockTypes();

    // Prefer natural grass/dirt spawn locations.
    for (let attempt = 0; attempt < 700; attempt++) {
        const x = Math.floor(Math.random() * 97) - 48;
        const z = Math.floor(Math.random() * 97) - 48;
        for (let y = 70; y >= -31; y--) {
            if (getBlockAt(x, y, z) !== types.GRASS) continue;
            if (!isSafeSpawnPosition(x, y, z)) continue;
            let safeLand = true;
            for (let ox = -1; ox <= 1 && safeLand; ox++) {
                for (let oz = -1; oz <= 1; oz++) {
                    if (ox === 0 && oz === 0) continue;
                    const below = getBlockAt(x + ox, y, z + oz);
                    if (below !== types.GRASS && below !== types.DIRT) { safeLand = false; break; }
                }
            }
            if (safeLand) return { x: x + 0.5, y: y + 0.5 + 1.8, z: z + 0.5 };
        }
    }

    // Fallback: any full block with two clear blocks above it.
    for (let x = -48; x <= 48; x++) {
        for (let z = -48; z <= 48; z++) {
            for (let y = 70; y >= -31; y--) {
                if (!isSafeSpawnPosition(x, y, z)) continue;
                return { x: x + 0.5, y: y + 0.5 + 1.8, z: z + 0.5 };
            }
        }
    }

    // This should only be reachable if the generated world has no valid spawn
    // at all. Keep the player above the terrain until a later safety pass.
    return null;
}

function spawnPlayer() {
    const spawn = findRandomSpawn();
    if (!spawn) return false;

    camera.up.set(0, 1, 0);
    camera.position.set(spawn.x, spawn.y, spawn.z);
    const spawnYaw = Math.random() * Math.PI * 2;
    resetView(spawnYaw, 0);
    camera.rotation.order = "YXZ";
    camera.rotation.set(0, spawnYaw, 0);
    camera.updateMatrixWorld(true);
    return true;
}

let seedMenuMode = "create";
function openSeedMenu(mode = "create") {
    if (!seedMenu || gameStarted) return;
    seedMenuMode = mode;
    const currentSeed = mode === "create" ? makeNewSeed() : getWorldSeed();
    if (seedTitle) seedTitle.textContent = mode === "create" ? "Create World" : "Open World";
    if (seedSubtitle) seedSubtitle.textContent = mode === "create"
        ? "Your new world seed is below. Copy it to share the exact same world later."
        : "Enter a seed number to return to the exact same world.";
    if (seedInput) { seedInput.value = String(currentSeed); seedInput.focus(); seedInput.select(); }
    if (seedLinkStatus) seedLinkStatus.textContent = "";
    seedMenu.style.display = "flex";
    seedMenu.setAttribute("aria-hidden", "false");
}
function closeSeedMenu() {
    if (!seedMenu) return;
    seedMenu.style.display = "none";
    seedMenu.setAttribute("aria-hidden", "true");
}
function getSeedFromInput() {
    const seed = normalizeSeed(seedInput?.value?.trim());
    if (seed === null) {
        if (seedLinkStatus) seedLinkStatus.textContent = "Enter a valid seed number.";
        seedInput?.focus();
        return null;
    }
    return seed;
}
function setWorldUrl(seed) {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", String(seed));
    if (mobileMode) url.searchParams.set("mobile", "1");
    else url.searchParams.delete("mobile");
    window.history.replaceState({}, "", url.toString());
}
async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
        const helper = document.createElement("textarea");
        helper.value = text; helper.style.position = "fixed"; helper.style.opacity = "0";
        document.body.appendChild(helper); helper.select();
        let ok = false; try { ok = document.execCommand("copy"); } catch {}
        helper.remove(); return ok;
    }
}
function waitForEventOnce(eventName, timeoutMs = 12000) {
    return new Promise(resolve => {
        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            window.removeEventListener(eventName, onEvent);
            clearTimeout(timer);
            resolve();
        };
        const onEvent = () => finish();
        const timer = setTimeout(finish, timeoutMs);
        window.addEventListener(eventName, onEvent, { once: true });
    });
}

async function waitForInitialWorldRender(timeoutMs = 15000) {
    const started = performance.now();
    await new Promise(resolve => {
        const check = () => {
            const stats = getPerformanceStats();
            const readyChunks = Number(stats?.loadedChunks || 0);
            // The central 3x3 is enough for a safe initial spawn. Remaining chunks
            // keep streaming in the background instead of delaying entry to the world.
            if (readyChunks >= 9 || performance.now() - started >= timeoutMs) {
                resolve();
                return;
            }
            requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
    });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

async function startWorldWithSeed(seed, savedMode = null) {
    // Reset the view for every world entry, including multiplayer joins and
    // opening a different saved world without reloading the page.
    cameraPerspectiveMode = "first";
    try { localStorage.setItem("webminecraft-camera-perspective", "first"); } catch {}
    window.__webminecraftCameraPerspective = cameraPerspectiveMode;
    perspectiveCameraRig.reset();
    window.dispatchEvent(new CustomEvent("webminecraft:perspective-changed", { detail: { mode: "first" } }));
    window.__webminecraftShowWorldLoading?.("Loading world data...");
    worldLoadingForStart = true;
    clearHotbar();
    setWorldSeed(seed);
    const multiplayerStarting = Boolean(window.__webminecraftMultiplayerActive);
    const mode = savedMode === "creative" || savedMode === "survival"
        ? savedMode
        : (multiplayerStarting
            ? (window.__webminecraftMultiplayerMode === "creative" ? "creative" : "survival")
            : getWorldMode(seed));
    window.webMinecraftSelectedWorldMode = mode;
    window.__webminecraftPendingSingleplayerMode = mode;
    document.body.classList.toggle("webminecraft-survival", mode === "survival");
    document.body.classList.toggle("webminecraft-creative", mode === "creative");
    window.dispatchEvent(new CustomEvent("webminecraft-modechange", { detail: { mode } }));
    createWorld(scene);
    setupWaterPhysics(scene);
    setWorldCloudSeed(seed);
    setWorldUrl(seed);
    closeSeedMenu();
    if (mainMenu) mainMenu.style.display = "none";
    gameStarted = false;

    try {
        if (multiplayerStarting) {
            window.__webminecraftSetWorldLoadingStatus?.("Applying server world data...");
            await waitForEventOnce("webminecraft:multiplayer-world-ready", 12000);
        } else {
            window.__webminecraftSetWorldLoadingStatus?.("Loading saved world data...");
            await setWorldSeedForPersistence(seed, { waitForCloud: true });
            const restoredMode = getWorldMode(seed);
            window.webMinecraftSelectedWorldMode = restoredMode;
            document.body.classList.toggle("webminecraft-survival", restoredMode === "survival");
            document.body.classList.toggle("webminecraft-creative", restoredMode === "creative");
            window.dispatchEvent(new CustomEvent("webminecraft-modechange", { detail: { mode: restoredMode } }));
        }

        window.__webminecraftSetWorldLoadingStatus?.("Building world chunks...");
        await waitForInitialWorldRender();

        window.__webminecraftSetWorldLoadingStatus?.("Finding a safe place to stand...");
        let spawned = false;
        for (let attempt = 0; attempt < 3 && !spawned; attempt++) {
            spawned = spawnPlayer();
            if (!spawned) {
                await waitForInitialWorldRender(2500);
            }
        }
        if (!spawned) {
            throw new Error("Could not find a safe spawn floor.");
        }

        // Recheck the exact block below the player's feet before enabling physics.
        const floorY = Math.floor(camera.position.y - 2.3);
        const safeFloor = isSafeSpawnPosition(
            Math.floor(camera.position.x),
            floorY,
            Math.floor(camera.position.z)
        );
        if (!safeFloor) {
            throw new Error("Spawn position has no solid floor.");
        }

        gameStarted = true;
        document.body.classList.add("webminecraft-in-world");
        setMenuUiVisible(false);
        requestPointerLock();
    } catch (error) {
        console.warn("World persistence/load failed:", error);
        window.__webminecraftSetWorldLoadingStatus?.("Could not find a safe spawn. Retrying...");
        gameStarted = false;
        try {
            const retrySpawn = findRandomSpawn();
            if (retrySpawn) {
                camera.position.set(retrySpawn.x, retrySpawn.y, retrySpawn.z);
                gameStarted = true;
                document.body.classList.add("webminecraft-in-world");
                setMenuUiVisible(false);
                requestPointerLock();
            }
        } catch {}
    } finally {
        window.dispatchEvent(new CustomEvent("webminecraft:world-ready", { detail: { seed, multiplayer: multiplayerStarting } }));
        window.__webminecraftHideWorldLoading?.();
        worldLoadingForStart = false;
    }
}

initSavedWorlds({ onOpenWorld: startWorldWithSeed });

if (multiplayerButton) {
    multiplayerButton.disabled = false;
    multiplayerButton.removeAttribute("aria-disabled");
    multiplayerButton.removeAttribute("title");
    multiplayerButton.style.removeProperty("opacity");
    multiplayerButton.style.removeProperty("cursor");
    multiplayerButton.textContent = "Multiplayer";
    multiplayerButton.addEventListener("click", async event => {
        event.preventDefault();
        event.stopPropagation();
        if (multiplayerButton.disabled) return;
        multiplayerButton.disabled = true;
        try {
            const { openMultiplayerMenu } = await import("../multiplayer/multiplayerClient.js");
            openMultiplayerMenu();
        } catch (error) {
            console.error("Failed to open multiplayer menu:", error);
            window.alert("Could not open Multiplayer. Check the browser console for details.");
        } finally {
            multiplayerButton.disabled = false;
        }
    });
}
if (openSeedButton) openSeedButton.addEventListener("click", event => {
    event.preventDefault(); event.stopPropagation();
    openSeedMenu("open");
});
if (copySeedButton) copySeedButton.addEventListener("click", async () => {
    const seed = getSeedFromInput(); if (seed === null) return;
    if (await copyText(String(seed))) { if (seedLinkStatus) seedLinkStatus.textContent = "Seed copied!"; }
    else if (seedLinkStatus) seedLinkStatus.textContent = "Could not copy automatically.";
});
if (copyWorldLinkButton) copyWorldLinkButton.addEventListener("click", async () => {
    const seed = getSeedFromInput(); if (seed === null) return;
    const url = new URL(window.location.href);
    url.searchParams.set("seed", String(seed));
    if (mobileMode) url.searchParams.set("mobile", "1");
    else url.searchParams.delete("mobile");
    if (await copyText(url.toString())) { if (seedLinkStatus) seedLinkStatus.textContent = "World link copied!"; }
    else if (seedLinkStatus) seedLinkStatus.textContent = "Could not copy automatically.";
});
if (openWorldButton) openWorldButton.addEventListener("click", () => {
    const seed = getSeedFromInput(); if (seed === null) return;
    startWorldWithSeed(seed);
});
if (seedInput) seedInput.addEventListener("keydown", event => {
    if (event.key === "Enter") openWorldButton?.click();
    if (event.key === "Escape") closeSeedMenu();
});
if (menuSettingsButton) menuSettingsButton.addEventListener("click", openSettings);
if (mobileModeButton) mobileModeButton.addEventListener("click", () => setMobileMode(!mobileMode));
if (settingsButton) settingsButton.addEventListener("pointerdown", event => { event.preventDefault(); event.stopPropagation(); openSettings(); });
if (closeSettings) {
    closeSettings.addEventListener("pointerdown", event => { event.preventDefault(); event.stopPropagation(); closeSettingsMenu(true); }, { capture:true });
    closeSettings.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); closeSettingsMenu(true); });
}
if (settingsCloseTop) {
    settingsCloseTop.addEventListener("pointerdown", event => { event.preventDefault(); event.stopPropagation(); closeSettingsMenu(true); }, { capture:true });
    settingsCloseTop.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); closeSettingsMenu(true); });
}
document.addEventListener("keydown", event => {
    if (event.code !== "Escape") return;
    if (settingsMenu?.style.display === "flex") closeSettingsMenu();
    if (statsContextMenu.style.display !== "none") statsContextMenu.style.display = "none";
    if (nerdStatsPanel.style.display !== "none") setNerdStatsVisible(false);
});
document.addEventListener("keydown", event => {
    if (event.code !== "KeyP" || event.repeat) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || ""))) return;
    if (!gameStarted && !window.__webminecraftDevBenchActive) return;
    event.preventDefault();
    event.stopPropagation();
    setNerdStatsVisible(nerdStatsPanel.style.display === "none");
}, true);
if (mobileModeButton) mobileModeButton.textContent = mobileMode ? "Desktop Mode" : "Mobile Mode";

const shadowsToggle = document.getElementById("shadowsToggle");
const shadowQuality = document.getElementById("shadowQuality");
const pixelQuality = document.getElementById("pixelQuality");
const lightingQuality = document.getElementById("lightingQuality");
const brightnessControl = document.getElementById("brightnessControl");
if (shadowsToggle) {
    shadowsToggle.checked = settings.shadows && !IS_TOUCH_DEVICE;
    shadowsToggle.disabled = IS_TOUCH_DEVICE;
    if (IS_TOUCH_DEVICE) shadowsToggle.title = "Real-time shadows are disabled on touch devices to protect frame rate.";
    shadowsToggle.addEventListener("change", () => {
        settings.shadows = IS_TOUCH_DEVICE ? false : shadowsToggle.checked;
        saveSettings();
        applySettings();
    });
}
if (shadowQuality) {
    shadowQuality.value = String(settings.shadowQuality);
    shadowQuality.disabled = IS_TOUCH_DEVICE;
    if (IS_TOUCH_DEVICE) shadowQuality.title = "Shadow quality is managed automatically on touch devices.";
    shadowQuality.addEventListener("change", () => {
        settings.shadowQuality = IS_TOUCH_DEVICE ? 512 : Number(shadowQuality.value);
        saveSettings();
        applySettings();
    });
}
if (pixelQuality) { pixelQuality.value = String(settings.pixelRatio); pixelQuality.addEventListener("change", () => { settings.pixelRatio = Number(pixelQuality.value); saveSettings(); applySettings(); }); }
if (lightingQuality) { lightingQuality.value = settings.lightingQuality; lightingQuality.addEventListener("change", () => { settings.lightingQuality = lightingQuality.value; saveSettings(); applySettings(); }); }
if (brightnessControl) { brightnessControl.value = String(settings.brightness); brightnessControl.addEventListener("input", () => { settings.brightness = Number(brightnessControl.value); saveSettings(); applySettings(); }); }

createMobileSettingsButton();
setupControls();
setupInteraction(scene, camera);
const performanceHud = document.createElement("div");
performanceHud.id = "performanceHud";
performanceHud.style.cssText = "position:fixed;top:12px;left:12px;padding:6px 8px;background:rgba(0,0,0,.45);color:white;font:12px monospace;line-height:1.4;pointer-events:none;z-index:15;border-radius:5px;";
performanceHud.textContent = "FPS: -- | Chunks: -- | Calls: --";
document.body.appendChild(performanceHud);

const statsContextMenu = document.createElement("div");
statsContextMenu.id = "webMinecraftStatsContextMenu";
statsContextMenu.style.cssText = "position:fixed;display:none;min-width:174px;padding:5px;background:rgba(24,24,24,.98);border:1px solid #555;color:#fff;box-shadow:0 6px 22px rgba(0,0,0,.45);z-index:2000005;font:13px Arial,sans-serif;";
const statsMenuButton = document.createElement("button");
statsMenuButton.type = "button";
statsMenuButton.textContent = "Stats for nerds";
statsMenuButton.style.cssText = "display:block;width:100%;padding:9px 12px;border:0;background:transparent;color:#fff;text-align:left;font:13px Arial,sans-serif;cursor:pointer;";
statsMenuButton.addEventListener("mouseenter", () => { statsMenuButton.style.background = "#3d3d3d"; });
statsMenuButton.addEventListener("mouseleave", () => { statsMenuButton.style.background = "transparent"; });
statsContextMenu.appendChild(statsMenuButton);
document.body.appendChild(statsContextMenu);

const nerdStatsPanel = document.createElement("section");
nerdStatsPanel.id = "webMinecraftNerdStats";
nerdStatsPanel.style.cssText = "position:fixed;top:16px;right:16px;display:none;width:min(360px,calc(100vw - 24px));max-height:calc(100vh - 32px);overflow:auto;padding:0;background:rgba(18,18,18,.94);border:1px solid rgba(255,255,255,.34);border-radius:7px;color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.48);z-index:2000004;font:12px/1.45 Arial,sans-serif;pointer-events:auto;";
nerdStatsPanel.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #555;font-weight:700;font-size:13px"><span>Stats for nerds</span><button id="webMinecraftNerdStatsClose" type="button" aria-label="Close stats" style="border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer">×</button></div><pre id="webMinecraftNerdStatsContent" style="margin:0;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere;color:#e8e8e8;font:11px/1.55 Consolas,monospace"></pre>';
document.body.appendChild(nerdStatsPanel);
const nerdStatsContent = nerdStatsPanel.querySelector("#webMinecraftNerdStatsContent");
const nerdStatsClose = nerdStatsPanel.querySelector("#webMinecraftNerdStatsClose");
function setNerdStatsVisible(visible) {
    statsContextMenu.style.display = "none";
    nerdStatsPanel.style.display = visible ? "block" : "none";
    if (window.__webminecraftDevBenchActive) {
        nerdStatsPanel.style.left = "16px";
        nerdStatsPanel.style.right = "auto";
    } else {
        nerdStatsPanel.style.left = "auto";
        nerdStatsPanel.style.right = "16px";
    }
    if (visible) updateNerdStats();
    else if (gameStarted && !window.__webminecraftDevBenchActive) requestPointerLock();
}
window.__webminecraftShowNerdStats = () => setNerdStatsVisible(true);
statsMenuButton.addEventListener("click", () => setNerdStatsVisible(true));
nerdStatsClose.addEventListener("click", () => setNerdStatsVisible(false));
document.addEventListener("contextmenu", event => {
    if (!gameStarted || !document.body.classList.contains("webminecraft-in-world")) return;
    event.preventDefault();
    const x = event.clientX || window.innerWidth / 2;
    const y = event.clientY || window.innerHeight / 2;
    statsContextMenu.style.left = Math.max(8, Math.min(window.innerWidth - 188, x)) + "px";
    statsContextMenu.style.top = Math.max(8, Math.min(window.innerHeight - 46, y)) + "px";
    statsContextMenu.style.display = "block";
});
document.addEventListener("pointerdown", event => {
    if (!statsContextMenu.contains(event.target)) statsContextMenu.style.display = "none";
});
setMenuUiVisible(true);
window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

const menuLook = { x: 0, y: 0, targetX: 0, targetY: 0 };
// Main-menu camera is fully automated; mouse movement does not steer it.
window.addEventListener("pointermove", () => {
    if (gameStarted || !mainMenu || mainMenu.style.display === "none") return;
    menuLook.targetX = 0;
    menuLook.targetY = 0;
});
window.addEventListener("pointerleave", () => { menuLook.targetX = 0; menuLook.targetY = 0; });

let lastTime = performance.now(), fpsTime = lastTime, fpsFrames = 0, lastSunX = camera.position.x, lastSunZ = camera.position.z;
let lastFrameTimeMs = 0;
let shownFps = 0;
let frameTimeSamples = [];
let lastNerdStatsUpdate = 0;

function showPerspectiveNotice() {
    let notice = document.getElementById("webminecraftPerspectiveNotice");
    if (!notice) {
        notice = document.createElement("div");
        notice.id = "webminecraftPerspectiveNotice";
        notice.style.cssText = "position:fixed;left:50%;bottom:94px;transform:translateX(-50%);z-index:1200;padding:8px 12px;background:rgba(25,25,25,.9);border:2px solid #777;color:#fff;font:12px Arial,sans-serif;text-shadow:1px 1px 0 #000;pointer-events:none;opacity:0;transition:opacity .12s";
        document.body.appendChild(notice);
    }
    notice.textContent = cameraPerspectiveMode === "first"
        ? "First-person view"
        : cameraPerspectiveMode === "back"
            ? "Third-person view · Behind"
            : "Third-person view · Front";
    notice.style.opacity = "1";
    clearTimeout(notice.__hideTimer);
    notice.__hideTimer = setTimeout(() => { notice.style.opacity = "0"; }, 1100);
}

function nextCameraPerspective() {
    cameraPerspectiveMode = cameraPerspectiveMode === "first"
        ? "back"
        : cameraPerspectiveMode === "back"
            ? "front"
            : "first";
    try { localStorage.setItem("webminecraft-camera-perspective", cameraPerspectiveMode); } catch {}
    window.__webminecraftCameraPerspective = cameraPerspectiveMode;
    window.dispatchEvent(new CustomEvent("webminecraft:perspective-changed", { detail: { mode: cameraPerspectiveMode } }));
    showPerspectiveNotice();
}

document.addEventListener("keydown", event => {
    if (event.code !== "F5" || event.repeat || !gameStarted) return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || ""))) return;
    if (hasOpenMenuScreen() || document.getElementById("characterEditor")?.classList.contains("open")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    nextCameraPerspective();
}, true);

const perspectiveCameraRig = createPerspectiveCameraRig(camera);

function applyCameraPerspective(deltaTime) {
    perspectiveCameraRig.update({
        mode: cameraPerspectiveMode,
        yaw: Number(camera.userData.__webminecraftPlayerYaw) || 0,
        pitch: Number(camera.userData.__webminecraftPlayerPitch) || 0,
        deltaTime,
        getBlockAt,
        getBlockCollisionBoxes
    });
}


function updateNerdStats() {
    const benchmarkStats = window.__webminecraftDevBenchStats;
    const samples = benchmarkStats?.samples?.length ? benchmarkStats.samples : frameTimeSamples;
    const averageMs = samples.length ? samples.reduce((sum, value) => sum + value, 0) / samples.length : 0;
    const ordered = samples.slice().sort((a, b) => a - b);
    const p99FrameMs = ordered.length ? ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * 0.99))] : 0;
    const stats = getPerformanceStats();
    const waterStats = getWaterPerformanceStats();
    const render = renderer.info.render;
    const memory = renderer.info.memory;
    const fps = averageMs > 0 ? 1000 / averageMs : shownFps;
    const lowFps = p99FrameMs > 0 ? 1000 / p99FrameMs : 0;
    const lines = [
        "FPS:                    " + (Number.isFinite(fps) ? fps.toFixed(1) : "--"),
        "1% low FPS:             " + (Number.isFinite(lowFps) ? lowFps.toFixed(1) : "--"),
        "Frame time:             " + Number(benchmarkStats?.lastFrameMs ?? lastFrameTimeMs).toFixed(1) + " ms",
        ...(benchmarkStats?.stage ? ["Benchmark stage:         " + benchmarkStats.stage] : []),
        "Average frame:          " + averageMs.toFixed(1) + " ms",
        "",
        "World",
        "Loaded chunks:          " + stats.loadedChunks,
        "Queued chunks:          " + stats.queuedChunks,
        "  Generation queue:     " + stats.queuedGenerationChunks,
        "  Mesh rebuild queue:   " + stats.queuedMeshRebuilds,
        "Active chunk task:      " + stats.activeChunkPhase,
        "Chunk work/frame:       " + Number(stats.chunkProcessMs || 0).toFixed(2) + " ms",
        "Render distance:        " + stats.renderDistance + " chunks",
        "World seed:             " + stats.seed,
        "",
        "Water",
        "Water cells:             " + waterStats.waterCells,
        "Active water cells:      " + waterStats.activeCells,
        "Dirty water chunks:      " + waterStats.dirtyChunks,
        "Fluid work:              " + waterStats.fluidProcessMs.toFixed(2) + " ms (" + waterStats.fluidProcessedCells + " cells)",
        "Water mesh build:        " + waterStats.meshBuildMs.toFixed(2) + " ms",
        "",
        "Renderer",
        "Draw calls:             " + render.calls,
        "Triangles:              " + render.triangles.toLocaleString(),
        "Geometries:             " + memory.geometries,
        "Textures:               " + memory.textures,
        "Pixel ratio:            " + renderer.getPixelRatio().toFixed(2),
        "Canvas:                 " + renderer.domElement.width + " x " + renderer.domElement.height,
        "Viewport:               " + window.innerWidth + " x " + window.innerHeight
    ];
    nerdStatsContent.textContent = lines.join("\n");
}
window.__webminecraftUpdateNerdStats = updateNerdStats;

const devPerformanceLab = createDevPerformanceLab({
    THREE, renderer, mainScene: scene, mainCamera: camera, mainMenu,
    createWorld, clearWorld, updateChunkVisibility, getPerformanceStats,
    setChunkLoadConcurrency, getChunkLoadConcurrency,
    setWorldSeed, getWorldSeed, getTerrainProfile, setRenderDistance, CHUNK_SIZE,
    setupWaterPhysics, updateWaterPhysics, resetWaterPhysics, getWaterPerformanceStats,
    updatePlayer, keys, spawnBlockBreakParticles, getBlockTypes, getBlockAt, setBlockAt, updateNerdStats,
    onResume: () => { lastTime = performance.now(); fpsTime = lastTime; fpsFrames = 0; frameTimeSamples = []; }
});
window.__webminecraftDevPerformanceLab = devPerformanceLab;
devPerformanceButton?.addEventListener("click", () => { devPerformanceLab.open(); void devPerformanceLab.start(); });

// Adaptive quality: preserve gameplay while lowering GPU cost when frame times
// stay high, then cautiously restore quality after sustained headroom.
let qualitySampleTime = performance.now();
let qualityFrames = 0;
let adaptivePixelRatio = Math.min(renderer.getPixelRatio(), IS_LOW_POWER_DEVICE ? 1 : 1.25);
let lowFpsSamples = 0;
let highFpsSamples = 0;
let adaptiveShadowsReduced = false;
function updateAdaptiveQuality(now) {
    qualityFrames++;
    const elapsed = now - qualitySampleTime;
    if (elapsed < 1800) return;
    const measuredFps = qualityFrames * 1000 / elapsed;
    qualityFrames = 0;
    qualitySampleTime = now;

    if (measuredFps < 42) {
        lowFpsSamples++;
        highFpsSamples = 0;
    } else if (measuredFps > 56) {
        highFpsSamples++;
        lowFpsSamples = 0;
    } else {
        lowFpsSamples = Math.max(0, lowFpsSamples - 1);
        highFpsSamples = 0;
    }

    if (lowFpsSamples >= 2) {
        lowFpsSamples = 0;
        if (adaptivePixelRatio > 0.7) {
            adaptivePixelRatio = Math.max(0.7, adaptivePixelRatio - 0.15);
            renderer.setPixelRatio(adaptivePixelRatio);
            renderer.setSize(window.innerWidth, window.innerHeight, false);
        } else if (!adaptiveShadowsReduced && !IS_TOUCH_DEVICE) {
            adaptiveShadowsReduced = true;
            renderer.shadowMap.enabled = false;
            sun.castShadow = false;
            renderer.shadowMap.needsUpdate = false;
        }
    } else if (highFpsSamples >= 5) {
        highFpsSamples = 0;
        if (adaptiveShadowsReduced && settings.shadows !== false) {
            adaptiveShadowsReduced = false;
            renderer.shadowMap.enabled = true;
            sun.castShadow = true;
            renderer.shadowMap.needsUpdate = true;
        } else if (adaptivePixelRatio < Math.min(Number(settings.pixelRatio) || 1, IS_LOW_POWER_DEVICE ? 1 : 1.5)) {
            adaptivePixelRatio = Math.min(adaptivePixelRatio + 0.1, Number(settings.pixelRatio) || 1, IS_LOW_POWER_DEVICE ? 0.82 : 1.05);
            renderer.setPixelRatio(adaptivePixelRatio);
            renderer.setSize(window.innerWidth, window.innerHeight, false);
        }
    }
}
 
// Reset frame-time sampling when the tab is backgrounded. Browsers throttle
// animation frames in hidden tabs, so idle time must not count as poor FPS.
document.addEventListener("visibilitychange", () => {
    const now = performance.now();
    lastTime = now;
    qualitySampleTime = now;
    qualityFrames = 0;
    lowFpsSamples = 0;
    highFpsSamples = 0;
});

const sunFollowDistance = 8;
const panoramaAngle = Math.random() * Math.PI * 2;
const panoramaDistance = 48 + Math.random() * 112;
const panoramaCenter = new THREE.Vector3(Math.round(Math.cos(panoramaAngle) * panoramaDistance / 16) * 16, 10, Math.round(Math.sin(panoramaAngle) * panoramaDistance / 16) * 16);
const panoramaCamera = { position: new THREE.Vector3(panoramaCenter.x, 16, panoramaCenter.z), targetY: 16, angle: Math.random() * Math.PI * 2, speed: 0.035, swayX: 0, swayY: 0, safeHeight: null };
function getMenuCameraHeight() {
    const x = Math.floor(panoramaCamera.position.x);
    const z = Math.floor(panoramaCamera.position.z);
    const types = getBlockTypes();
    for (let y = 94; y >= -31; y--) {
        if (getBlockAt(x, y, z) !== types.AIR) return y + 4.5;
    }
    return 32;
}
function updateMenuCamera(deltaTime) {
    const worldsMenuOpen = document.body.classList.contains("webminecraft-worlds-menu");
    if (gameStarted || !mainMenu || (mainMenu.style.display === "none" && !worldsMenuOpen)) return;
    panoramaCamera.angle += panoramaCamera.speed * deltaTime;
    menuLook.x = THREE.MathUtils.lerp(menuLook.x, menuLook.targetX, Math.min(deltaTime * 2.5, 1));
    menuLook.y = THREE.MathUtils.lerp(menuLook.y, menuLook.targetY, Math.min(deltaTime * 2.5, 1));
    panoramaCamera.swayX = THREE.MathUtils.lerp(panoramaCamera.swayX, menuLook.x, Math.min(deltaTime * 1.8, 1));
    panoramaCamera.swayY = THREE.MathUtils.lerp(panoramaCamera.swayY, menuLook.targetY, Math.min(deltaTime * 1.8, 1));
    updateChunkVisibility(panoramaCamera.position, camera);
    if (panoramaCamera.safeHeight === null) {
        panoramaCamera.safeHeight = getMenuCameraHeight();
        panoramaCamera.position.y = Math.max(20, panoramaCamera.safeHeight);
        panoramaCamera.targetY = Math.max(16, panoramaCamera.position.y - 10);
    }
    camera.position.copy(panoramaCamera.position);
    const lookDistance = 40;
    const mouseYaw = panoramaCamera.swayX * 0.12;
    const mousePitch = panoramaCamera.swayY * 0.055;
    const lookAngle = panoramaCamera.angle + mouseYaw;
    const lookTarget = new THREE.Vector3(panoramaCamera.position.x + Math.sin(lookAngle) * lookDistance, panoramaCamera.targetY - mousePitch * lookDistance, panoramaCamera.position.z + Math.cos(lookAngle) * lookDistance);
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget);
    updateDepthLighting();
}
function updateSunPosition() {
    const dx = camera.position.x - lastSunX;
    const dz = camera.position.z - lastSunZ;
    if (dx * dx + dz * dz < sunFollowDistance * sunFollowDistance) return;

    lastSunX = camera.position.x;
    lastSunZ = camera.position.z;

    // Keep the shadow volume centered on the player so nearby terrain and
    // trees receive stable, detailed shadows instead of losing them at range.
    sun.target.position.set(camera.position.x, camera.position.y, camera.position.z);
    sun.position.set(camera.position.x + 48, camera.position.y + 92, camera.position.z + 34);
    sun.target.updateMatrixWorld(true);
    sun.shadow.camera.updateProjectionMatrix();

    // Moving the shadow volume requires a fresh shadow-map render.
    renderer.shadowMap.needsUpdate = true;
}
function animate() {
    requestAnimationFrame(animate);
    if (window.__webminecraftDevBenchActive) return;
    if (document.hidden) return;
    // The pause menu is a DOM overlay; keep the last game frame and skip
    // expensive player, chunk, lighting, and WebGL work until gameplay resumes.
    if (document.body.classList.contains("webminecraft-game-paused")) {
        lastTime = performance.now();
        return;
    }
    perspectiveCameraRig.restore();
    const currentTime = performance.now();
    lastFrameTimeMs = currentTime - lastTime;
    frameTimeSamples.push(Math.min(1000, lastFrameTimeMs));
    if (frameTimeSamples.length > 120) frameTimeSamples.shift();
    const deltaTime = Math.min(lastFrameTimeMs / 1000, 0.05);
    lastTime = currentTime;
    updateAdaptiveQuality(currentTime);
    if (gameStarted) {
        updatePlayer(camera, scene, deltaTime);
        if (currentTime - lastWeatherBiomeSample > 350
            || Math.abs(camera.position.x - lastWeatherBiomeX) > 4
            || Math.abs(camera.position.z - lastWeatherBiomeZ) > 4) {
            weatherBiome = getBiomeAt(camera.position.x, camera.position.z);
            lastWeatherBiomeX = camera.position.x;
            lastWeatherBiomeZ = camera.position.z;
            lastWeatherBiomeSample = currentTime;
        }
        winterWeather.update(camera, deltaTime, weatherBiome, cachedSkyVisibility > 0.35 && !cachedUnderwater);
        updateLocalCharacterVisual(scene, camera, cameraPerspectiveMode);
        updateRemoteCharacterVisuals(scene);
        applyCameraPerspective(deltaTime);
        updateChunkVisibility(camera.position, camera);
        window.__webMinecraftUpdateShortGrass?.(currentTime);
        updateSunPosition();
        updateDepthLighting();
    } else {
        winterWeather.update(null, 0);
        updateMenuCamera(deltaTime);
        if (worldLoadingForStart) {
            // Keep the chunk scheduler running while the loading overlay is up.
            // Anchor this warm-up around the spawn area, not the menu panorama.
            updateChunkVisibility(new THREE.Vector3(0, 20, 0), camera);
        }
    }
    renderer.render(scene, camera);
    fpsFrames++;
    if (currentTime - fpsTime >= 500) {
        shownFps = Math.round((fpsFrames * 1000) / (currentTime - fpsTime));
        const stats = getPerformanceStats();
        performanceHud.textContent = `FPS: ${shownFps} | Chunks: ${stats.loadedChunks} | Calls: ${renderer.info.render.calls}`;
        fpsFrames = 0;
        fpsTime = currentTime;
    }
    if (nerdStatsPanel.style.display !== "none" && currentTime - lastNerdStatsUpdate >= 250) {
        lastNerdStatsUpdate = currentTime;
        updateNerdStats();
    }
}
animate();