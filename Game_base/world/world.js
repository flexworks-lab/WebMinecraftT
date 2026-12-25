import * as THREE from "three";
import { IS_TOUCH_DEVICE, IS_LOW_POWER_DEVICE } from "../core/performance.js";
import {
    grassMaterial, dirtMaterial, stoneMaterial, cobblestoneMaterial,
    gravelMaterial, sandMaterial, sandstoneMaterial, bedrockMaterial,
    coalMaterial, ironMaterial, oakLogMaterial, oakPlankMaterial,
    leavesMaterial, snowMaterial, tntSideMaterial, tntTopMaterial, tntBottomMaterial,
    bricksMaterial, stoneBricksMaterial, crackedStoneBricksMaterial, mossyStoneBricksMaterial, dirtPathMaterial,
    acaciaPlanksMaterial, bambooPlanksMaterial, birchPlanksMaterial, crimsonPlanksMaterial, darkOakPlanksMaterial,
    junglePlanksMaterial, mangrovePlanksMaterial, sprucePlanksMaterial, warpedPlanksMaterial,
    blastFurnaceMaterial, furnaceMaterial, chiseledDeepslateMaterial, cobbledDeepslateMaterial,
    crackedDeepslateBricksMaterial, crackedDeepslateTilesMaterial, deepslateMaterial, deepslateBricksMaterial,
    deepslateCoalOreMaterial, deepslateCopperOreMaterial, deepslateDiamondOreMaterial, deepslateEmeraldOreMaterial,
    deepslateGoldOreMaterial, deepslateIronOreMaterial, deepslateLapisOreMaterial, deepslateRedstoneOreMaterial,
    deepslateTilesMaterial, polishedDeepslateMaterial, reinforcedDeepslateMaterial, extraBlockMaterials
} from "./blocks.js";

export const CHUNK_SIZE = 19;
export const CHUNK_HEIGHT = 128;
export const MIN_Y = -32;
export const SEA_LEVEL = 16;
export const WORLD_TOP = MIN_Y + CHUNK_HEIGHT - 1;
export let RENDER_DISTANCE = IS_TOUCH_DEVICE ? 3 : (IS_LOW_POWER_DEVICE ? 5 : 9);
export let UNLOAD_DISTANCE = RENDER_DISTANCE + (IS_TOUCH_DEVICE ? 1 : 2);
let CHUNK_LOAD_CONCURRENCY = IS_TOUCH_DEVICE ? 1 : (IS_LOW_POWER_DEVICE ? 1 : 2);
export function setChunkLoadConcurrency(value) {
    CHUNK_LOAD_CONCURRENCY = Math.max(1, Math.min(8, Math.round(Number(value) || 1)));
    return CHUNK_LOAD_CONCURRENCY;
}
export function getChunkLoadConcurrency() {
    return CHUNK_LOAD_CONCURRENCY;
}

export function setRenderDistance(blockDistance) {
    const value = Number(blockDistance);
    if (!Number.isFinite(value)) return RENDER_DISTANCE;
    const next = Math.max(2, Math.min(12, Math.round(value / CHUNK_SIZE)));
    if (next === RENDER_DISTANCE) return RENDER_DISTANCE;
    RENDER_DISTANCE = next;
    UNLOAD_DISTANCE = next + (IS_TOUCH_DEVICE ? 1 : 2);
    generationQueue.length = 0;
    queuedKeys.clear();
    lastPlayerChunkX = Infinity;
    lastPlayerChunkZ = Infinity;
    return RENDER_DISTANCE;
}

const BLOCK = {
    AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4,
    OAK: 5, LEAVES: 6, COBBLESTONE: 7, GRAVEL: 8,
    SANDSTONE: 9, BEDROCK: 10, COAL_ORE: 11, IRON_ORE: 12,
    OAK_PLANKS: 13, SNOW: 14, TNT: 15, OAK_DOOR: 17, BRICKS: 18, STONE_BRICKS: 19, CRACKED_STONE_BRICKS: 20, MOSSY_STONE_BRICKS: 21, DIRT_PATH: 22,
    ACACIA_PLANKS: 23, BAMBOO_PLANKS: 24, BIRCH_PLANKS: 25, CRIMSON_PLANKS: 26, DARK_OAK_PLANKS: 27,
    JUNGLE_PLANKS: 28, MANGROVE_PLANKS: 29, SPRUCE_PLANKS: 30, WARPED_PLANKS: 31, BLAST_FURNACE: 32,
    CHISELED_DEEPSLATE: 33, COBBLED_DEEPSLATE: 34, CRACKED_DEEPSLATE_BRICKS: 35, CRACKED_DEEPSLATE_TILES: 36,
    DEEPSLATE: 37, DEEPSLATE_BRICKS: 38, DEEPSLATE_COAL_ORE: 39, DEEPSLATE_COPPER_ORE: 40,
    DEEPSLATE_DIAMOND_ORE: 41, DEEPSLATE_EMERALD_ORE: 42, DEEPSLATE_GOLD_ORE: 43, DEEPSLATE_IRON_ORE: 44,
    DEEPSLATE_LAPIS_ORE: 45, DEEPSLATE_REDSTONE_ORE: 46, DEEPSLATE_TILES: 47, POLISHED_DEEPSLATE: 48,
    REINFORCED_DEEPSLATE: 49, FURNACE: 50,
    ACACIA_LOG: 155, BIRCH_LOG: 156, DARK_OAK_LOG: 157, JUNGLE_LOG: 158, MANGROVE_LOG: 159, SPRUCE_LOG: 160,
    STRIPPED_OAK_LOG: 161, STRIPPED_ACACIA_LOG: 162, STRIPPED_BIRCH_LOG: 163, STRIPPED_DARK_OAK_LOG: 164,
    STRIPPED_JUNGLE_LOG: 165, STRIPPED_MANGROVE_LOG: 166, STRIPPED_SPRUCE_LOG: 167,
    CRAFTING_TABLE: 168,
    BLACK_CONCRETE: 169, BLUE_CONCRETE: 170, BROWN_CONCRETE: 171, CYAN_CONCRETE: 172,
    GRAY_CONCRETE: 173, GREEN_CONCRETE: 174, LIGHT_BLUE_CONCRETE: 175, LIGHT_GRAY_CONCRETE: 176,
    LIME_CONCRETE: 177, MAGENTA_CONCRETE: 178, ORANGE_CONCRETE: 179, PINK_CONCRETE: 180,
    PURPLE_CONCRETE: 181, RED_CONCRETE: 182, WHITE_CONCRETE: 183, YELLOW_CONCRETE: 184,
        COARSE_DIRT: 191,
    CLAY: 192,
    BLUE_ICE: 193,
    BLACKSTONE: 194,
    COAL_BLOCK: 195,
    BONE_BLOCK: 196,
    BOOKSHELF: 197,
    CHISELED_NETHER_BRICKS: 198,
    CHISELED_POLISHED_BLACKSTONE: 199,
    CHISELED_QUARTZ_BLOCK: 200,
    CHISELED_RED_SANDSTONE: 201,
    CHISELED_SANDSTONE: 202,
    CHISELED_STONE_BRICKS: 203,
    CARVED_PUMPKIN: 204,
    CHAIN_COMMAND_BLOCK: 205,
    BLACK_CONCRETE_POWDER: 206,
    BLUE_CONCRETE_POWDER: 207,
    BLACK_GLAZED_TERRACOTTA: 208,
    BLUE_GLAZED_TERRACOTTA: 209,
    BLACK_SHULKER_BOX: 210,
    BLUE_SHULKER_BOX: 211,
    BLACK_STAINED_GLASS: 212,
    BLUE_STAINED_GLASS: 213,
    BLACK_TERRACOTTA: 214,
    BLUE_TERRACOTTA: 215,
    BLACK_WOOL: 216,
    BLUE_WOOL: 217,
    CHISELED_BOOKSHELF: 218,
    CARTOGRAPHY_TABLE: 219,
    BEE_NEST: 220,
    BEEHIVE: 221,
    BELL: 222,
    CAULDRON: 223,
    STONE_SLAB: 51, COBBLESTONE_SLAB: 52, STONE_BRICKS_SLAB: 53, CRACKED_STONE_BRICKS_SLAB: 54, MOSSY_STONE_BRICKS_SLAB: 55,
    OAK_PLANKS_SLAB: 56, ACACIA_PLANKS_SLAB: 57, BAMBOO_PLANKS_SLAB: 58, BIRCH_PLANKS_SLAB: 59, CRIMSON_PLANKS_SLAB: 60,
    DARK_OAK_PLANKS_SLAB: 61, JUNGLE_PLANKS_SLAB: 62, MANGROVE_PLANKS_SLAB: 63, SPRUCE_PLANKS_SLAB: 64, WARPED_PLANKS_SLAB: 65,
    CHISELED_DEEPSLATE_SLAB: 66, COBBLED_DEEPSLATE_SLAB: 67, CRACKED_DEEPSLATE_BRICKS_SLAB: 68, CRACKED_DEEPSLATE_TILES_SLAB: 69,
    DEEPSLATE_SLAB: 70, DEEPSLATE_BRICKS_SLAB: 71, DEEPSLATE_TILES_SLAB: 72, POLISHED_DEEPSLATE_SLAB: 73, REINFORCED_DEEPSLATE_SLAB: 74,
    OAK_PLANKS_STAIRS: 75, ACACIA_PLANKS_STAIRS: 76, BAMBOO_PLANKS_STAIRS: 77, BIRCH_PLANKS_STAIRS: 78, CRIMSON_PLANKS_STAIRS: 79,
    DARK_OAK_PLANKS_STAIRS: 80, JUNGLE_PLANKS_STAIRS: 81, MANGROVE_PLANKS_STAIRS: 82, SPRUCE_PLANKS_STAIRS: 83, WARPED_PLANKS_STAIRS: 84,
    OAK_PLANKS_STAIRS_E: 85, ACACIA_PLANKS_STAIRS_E: 86, BAMBOO_PLANKS_STAIRS_E: 87, BIRCH_PLANKS_STAIRS_E: 88, CRIMSON_PLANKS_STAIRS_E: 89,
    DARK_OAK_PLANKS_STAIRS_E: 90, JUNGLE_PLANKS_STAIRS_E: 91, MANGROVE_PLANKS_STAIRS_E: 92, SPRUCE_PLANKS_STAIRS_E: 93, WARPED_PLANKS_STAIRS_E: 94,
    OAK_PLANKS_STAIRS_S: 95, ACACIA_PLANKS_STAIRS_S: 96, BAMBOO_PLANKS_STAIRS_S: 97, BIRCH_PLANKS_STAIRS_S: 98, CRIMSON_PLANKS_STAIRS_S: 99,
    DARK_OAK_PLANKS_STAIRS_S: 100, JUNGLE_PLANKS_STAIRS_S: 101, MANGROVE_PLANKS_STAIRS_S: 102, SPRUCE_PLANKS_STAIRS_S: 103, WARPED_PLANKS_STAIRS_S: 104,
    OAK_PLANKS_STAIRS_W: 105, ACACIA_PLANKS_STAIRS_W: 106, BAMBOO_PLANKS_STAIRS_W: 107, BIRCH_PLANKS_STAIRS_W: 108, CRIMSON_PLANKS_STAIRS_W: 109,
    DARK_OAK_PLANKS_STAIRS_W: 110, JUNGLE_PLANKS_STAIRS_W: 111, MANGROVE_PLANKS_STAIRS_W: 112, SPRUCE_PLANKS_STAIRS_W: 113, WARPED_PLANKS_STAIRS_W: 114,
    OAK_PLANKS_STAIRS_TOP: 115, ACACIA_PLANKS_STAIRS_TOP: 116, BAMBOO_PLANKS_STAIRS_TOP: 117, BIRCH_PLANKS_STAIRS_TOP: 118, CRIMSON_PLANKS_STAIRS_TOP: 119,
    DARK_OAK_PLANKS_STAIRS_TOP: 120, JUNGLE_PLANKS_STAIRS_TOP: 121, MANGROVE_PLANKS_STAIRS_TOP: 122, SPRUCE_PLANKS_STAIRS_TOP: 123, WARPED_PLANKS_STAIRS_TOP: 124,
    OAK_PLANKS_STAIRS_TOP_E: 125, ACACIA_PLANKS_STAIRS_TOP_E: 126, BAMBOO_PLANKS_STAIRS_TOP_E: 127, BIRCH_PLANKS_STAIRS_TOP_E: 128, CRIMSON_PLANKS_STAIRS_TOP_E: 129,
    DARK_OAK_PLANKS_STAIRS_TOP_E: 130, JUNGLE_PLANKS_STAIRS_TOP_E: 131, MANGROVE_PLANKS_STAIRS_TOP_E: 132, SPRUCE_PLANKS_STAIRS_TOP_E: 133, WARPED_PLANKS_STAIRS_TOP_E: 134,
    OAK_PLANKS_STAIRS_TOP_S: 135, ACACIA_PLANKS_STAIRS_TOP_S: 136, BAMBOO_PLANKS_STAIRS_TOP_S: 137, BIRCH_PLANKS_STAIRS_TOP_S: 138, CRIMSON_PLANKS_STAIRS_TOP_S: 139,
    DARK_OAK_PLANKS_STAIRS_TOP_S: 140, JUNGLE_PLANKS_STAIRS_TOP_S: 141, MANGROVE_PLANKS_STAIRS_TOP_S: 142, SPRUCE_PLANKS_STAIRS_TOP_S: 143, WARPED_PLANKS_STAIRS_TOP_S: 144,
    OAK_PLANKS_STAIRS_TOP_W: 145, ACACIA_PLANKS_STAIRS_TOP_W: 146, BAMBOO_PLANKS_STAIRS_TOP_W: 147, BIRCH_PLANKS_STAIRS_TOP_W: 148, CRIMSON_PLANKS_STAIRS_TOP_W: 149,
    DARK_OAK_PLANKS_STAIRS_TOP_W: 150, JUNGLE_PLANKS_STAIRS_TOP_W: 151, MANGROVE_PLANKS_STAIRS_TOP_W: 152, SPRUCE_PLANKS_STAIRS_TOP_W: 153, WARPED_PLANKS_STAIRS_TOP_W: 154
};

const WORLD_TYPE_PREFIX = "webminecraft-world-type-";
const FLAT_SURFACE_Y = 20;

function makeWorldSeed() {
    try {
        const values = new Uint32Array(2);
        crypto.getRandomValues(values);
        return (values[0] * 4096 + (values[1] >>> 20)) >>> 0;
    } catch {
        return Math.floor(Math.random() * 4294967296) >>> 0;
    }
}

let WORLD_SEED = makeWorldSeed();

function isFlatWorld() {
    try { return localStorage.getItem(`${WORLD_TYPE_PREFIX}${WORLD_SEED}`) === "flat"; }
    catch { return false; }
}

export function setWorldSeed(seed) {
    const numeric = Number(seed);
    if (!Number.isFinite(numeric)) return WORLD_SEED;
    WORLD_SEED = (Math.floor(Math.abs(numeric)) >>> 0);
    return WORLD_SEED;
}

export function createNewWorldSeed() {
    const seed = makeWorldSeed();
    setWorldSeed(seed);
    if (worldScene) createWorld(worldScene);
    return seed;
}

const chunks = new Map();
const chunkMeshes = new Map();
let activeGenerationChunk = null;
const activeChunkTasks = [];
const activeMeshTasksByChunk = new Map();
let lastFacingVisibilityUpdate = 0;
const generationQueue = [];
const queuedKeys = new Set();
let lastChunkProcessTime = 0;
const worldOverrides = new Map();
const worldOverridesByChunk = new Map();
let worldEditBatchDepth = 0;
const pendingChunkRebuilds = new Set();
const meshRebuildQueue = [];
const queuedMeshRebuildKeys = new Set();
let preferMeshRebuild = false;
let worldScene = null;
let lastPlayerChunkX = Infinity;
let lastPlayerChunkZ = Infinity;
let chunkShadowsEnabled = false;
let chunkShadowCenterX = 0;
let chunkShadowCenterZ = 0;
const CHUNK_SHADOW_CAST_RADIUS = 2;
const CHUNK_SHADOW_RECEIVE_RADIUS = 4;

function applyChunkShadowFlags(mesh) {
    if (!mesh?.userData?.isChunk) return;
    const distance = Math.max(
        Math.abs(Number(mesh.userData.chunkX) - chunkShadowCenterX),
        Math.abs(Number(mesh.userData.chunkZ) - chunkShadowCenterZ)
    );
    mesh.castShadow = chunkShadowsEnabled && distance <= CHUNK_SHADOW_CAST_RADIUS;
    mesh.receiveShadow = chunkShadowsEnabled && distance <= CHUNK_SHADOW_RECEIVE_RADIUS;
}

export function setChunkShadowRendering(enabled, worldX = 0, worldZ = 0) {
    const center = getChunkCoords(Number(worldX) || 0, Number(worldZ) || 0);
    const nextEnabled = Boolean(enabled) && !IS_TOUCH_DEVICE && !IS_LOW_POWER_DEVICE;
    if (nextEnabled === chunkShadowsEnabled
        && center.chunkX === chunkShadowCenterX
        && center.chunkZ === chunkShadowCenterZ) return;
    chunkShadowsEnabled = nextEnabled;
    chunkShadowCenterX = center.chunkX;
    chunkShadowCenterZ = center.chunkZ;
    for (const mesh of chunkMeshes.values()) applyChunkShadowFlags(mesh);
}

const chunkMaterials = [
    grassMaterial[0], grassMaterial[2], dirtMaterial, stoneMaterial,
    sandMaterial, oakLogMaterial[0], oakLogMaterial[2], leavesMaterial,
    cobblestoneMaterial, gravelMaterial,
    sandstoneMaterial[0], sandstoneMaterial[2], sandstoneMaterial[3],
    bedrockMaterial, coalMaterial, ironMaterial, oakPlankMaterial, snowMaterial,
    tntSideMaterial, tntTopMaterial, tntBottomMaterial, bricksMaterial,
    stoneBricksMaterial, crackedStoneBricksMaterial, mossyStoneBricksMaterial,
    dirtPathMaterial[0], dirtPathMaterial[2],
    acaciaPlanksMaterial, bambooPlanksMaterial, birchPlanksMaterial, crimsonPlanksMaterial,
    darkOakPlanksMaterial, junglePlanksMaterial, mangrovePlanksMaterial, sprucePlanksMaterial, warpedPlanksMaterial,
    blastFurnaceMaterial[4], blastFurnaceMaterial[0], blastFurnaceMaterial[2],
    chiseledDeepslateMaterial, cobbledDeepslateMaterial, crackedDeepslateBricksMaterial, crackedDeepslateTilesMaterial,
    deepslateMaterial[0], deepslateMaterial[1], deepslateBricksMaterial,
    deepslateCoalOreMaterial, deepslateCopperOreMaterial, deepslateDiamondOreMaterial, deepslateEmeraldOreMaterial,
    deepslateGoldOreMaterial, deepslateIronOreMaterial, deepslateLapisOreMaterial, deepslateRedstoneOreMaterial,
    deepslateTilesMaterial, polishedDeepslateMaterial,
    reinforcedDeepslateMaterial[2], reinforcedDeepslateMaterial[0], reinforcedDeepslateMaterial[1],
    furnaceMaterial[4], furnaceMaterial[0], furnaceMaterial[2]
];

const extraMaterialIndex = new Map();
const sharedExtraMaterialIndices = new Map();
for (const [idText, materials] of Object.entries(extraBlockMaterials)) {
    const id = Number(idText);
    const indices = [];
    for (const material of materials) {
        let index = sharedExtraMaterialIndices.get(material);
        if (index === undefined) {
            index = chunkMaterials.length;
            chunkMaterials.push(material);
            sharedExtraMaterialIndices.set(material, index);
        }
        indices.push(index);
    }
    extraMaterialIndex.set(id, indices);
}


// Stairs use their own double-sided plank materials. This keeps FrontSide
// culling for normal blocks while guaranteeing every corner/inner stair face
// remains textured from either viewing direction.
const stairMaterialIndex = new Map();
const stairPlankMaterialPairs = [
    [BLOCK.OAK_PLANKS, oakPlankMaterial],
    [BLOCK.ACACIA_PLANKS, acaciaPlanksMaterial],
    [BLOCK.BAMBOO_PLANKS, bambooPlanksMaterial],
    [BLOCK.BIRCH_PLANKS, birchPlanksMaterial],
    [BLOCK.CRIMSON_PLANKS, crimsonPlanksMaterial],
    [BLOCK.DARK_OAK_PLANKS, darkOakPlanksMaterial],
    [BLOCK.JUNGLE_PLANKS, junglePlanksMaterial],
    [BLOCK.MANGROVE_PLANKS, mangrovePlanksMaterial],
    [BLOCK.SPRUCE_PLANKS, sprucePlanksMaterial],
    [BLOCK.WARPED_PLANKS, warpedPlanksMaterial]
];
for (const [plankType, material] of stairPlankMaterialPairs) {
    const stairMaterial = material.clone();
    stairMaterial.side = THREE.DoubleSide;
    stairMaterial.needsUpdate = true;
    stairMaterialIndex.set(plankType, chunkMaterials.length);
    chunkMaterials.push(stairMaterial);
}

const FACES = [
    { normal: [1, 0, 0], corners: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
    { normal: [-1, 0, 0], corners: [[-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, -0.5]] },
    { normal: [0, 1, 0], corners: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
    { normal: [0, -1, 0], corners: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
    { normal: [0, 0, 1], corners: [[0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, -0.5, 0.5]] },
    { normal: [0, 0, -1], corners: [[-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5]] }
];

function chunkKey(x, z) { return `${x},${z}`; }
function getChunkCoords(x, z) {
    const chunkX = Math.floor(x / CHUNK_SIZE);
    const chunkZ = Math.floor(z / CHUNK_SIZE);
    const localX = ((Math.floor(x) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const localZ = ((Math.floor(z) % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return { chunkX, chunkZ, localX, localZ };
}
function blockIndex(localX, y, localZ) { return (y - MIN_Y) * CHUNK_SIZE * CHUNK_SIZE + localZ * CHUNK_SIZE + localX; }
function getChunk(x, z) { return chunks.get(chunkKey(x, z)); }
function hash2D(x, z, salt = 0) { let h = Math.imul((x | 0) ^ 0x9e3779b9, 374761393); h = Math.imul(h ^ (z | 0), 668265263); h = Math.imul(h ^ (WORLD_SEED + salt), 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967295; }
function hash3D(x, y, z, salt = 0) { let h = Math.imul((x | 0) ^ 0x9e3779b9, 374761393); h = Math.imul(h ^ (y | 0), 668265263); h = Math.imul(h ^ (z | 0), 2147483647); h = Math.imul(h ^ (WORLD_SEED + salt), 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967295; }
function fade(t) { return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function valueNoise2D(x, z, scale = 1, salt = 0) { const sx = x / scale, sz = z / scale, x0 = Math.floor(sx), z0 = Math.floor(sz), tx = fade(sx - x0), tz = fade(sz - z0); return lerp(lerp(hash2D(x0,z0,salt),hash2D(x0+1,z0,salt),tx),lerp(hash2D(x0,z0+1,salt),hash2D(x0+1,z0+1,salt),tx),tz); }
function valueNoise3D(x, y, z, scale = 1, salt = 0) { const sx=x/scale,sy=y/scale,sz=z/scale,x0=Math.floor(sx),y0=Math.floor(sy),z0=Math.floor(sz),tx=fade(sx-x0),ty=fade(sy-y0),tz=fade(sz-z0),n000=hash3D(x0,y0,z0,salt),n100=hash3D(x0+1,y0,z0,salt),n010=hash3D(x0,y0+1,z0,salt),n110=hash3D(x0+1,y0+1,z0,salt),n001=hash3D(x0,y0,z0+1,salt),n101=hash3D(x0+1,y0,z0+1,salt),n011=hash3D(x0,y0+1,z0+1,salt),n111=hash3D(x0+1,y0+1,z0+1,salt),nx00=lerp(n000,n100,tx),nx10=lerp(n010,n110,tx),nx01=lerp(n001,n101,tx),nx11=lerp(n011,n111,tx),nxy0=lerp(nx00,nx10,ty),nxy1=lerp(nx01,nx11,ty); return lerp(nxy0,nxy1,tz); }
function octave2D(x,z,octaves,scale,persistence,salt){let value=0,amplitude=1,frequency=1,total=0;for(let i=0;i<octaves;i++){value+=valueNoise2D(x,z,scale/frequency,salt+i*101)*amplitude;total+=amplitude;amplitude*=persistence;frequency*=2;}return value/total;}
function octave3D(x,y,z,octaves,scale,persistence,salt){let value=0,amplitude=1,frequency=1,total=0;for(let i=0;i<octaves;i++){value+=valueNoise3D(x,y,z,scale/frequency,salt+i*83)*amplitude;total+=amplitude;amplitude*=persistence;frequency*=2;}return value/total;}
function getClimate(x,z){return{temperature:octave2D(x+900,z-1200,3,420,.55,11),humidity:octave2D(x-1700,z+600,3,360,.58,29)};}
function getBiome(x,z){
    if(isFlatWorld())return "plains";
    const{temperature,humidity}=getClimate(x,z);
    const weirdness=octave2D(x+300,z+700,2,220,.55,47);
    const landmass=octave2D(x,z,4,320,.52,61);
    if(temperature<.24)return humidity>.45?"snow":"tundra";
    if(temperature<.39&&humidity>.43)return "taiga";
    if(temperature>.76&&humidity>.66)return "jungle";
    if(temperature>.72&&humidity<.34)return "savanna";
    if(humidity>.84&&temperature>.38&&temperature<.73)return "swamp";
    if(landmass<.235&&temperature>.28&&temperature<.78)return "beach";
    if(temperature>.86&&humidity<.24)return weirdness>.72?"badlands":"desert";
    if(temperature>.38&&temperature<.58&&humidity>.38&&humidity<.62&&weirdness>.69)return "meadow";
    if(humidity>.79)return "forest";
    if(humidity<.12)return "plains";
    if(weirdness>.88&&temperature>.58)return "desert";
    return humidity>.54?"forest":"plains";
}
export function getBiomeAt(x,z){return getBiome(Math.floor(Number(x)||0),Math.floor(Number(z)||0));}
function getSandPatchStrength(x,z){
    // 2D-only noise keeps sand patches connected across the whole surface
    // instead of making isolated one-block sand spots.
    const broad=octave2D(x-3100,z+1700,3,58,.58,251);
    const medium=octave2D(x+800,z-2600,2,24,.56,257);
    return broad*.72+medium*.28;
}
function getRiverStrength(x,z){
    const ridgeA=Math.abs(octave2D(x+1800,z-1200,2,420,.57,211)-.5);
    const ridgeB=Math.abs(octave2D(x-2600,z+900,2,270,.56,223)-.5);
    const ridgeC=Math.abs(octave2D(x+700,z+2400,2,680,.58,227)-.5);
    const ridgeD=Math.abs(octave2D(x-900,z-2100,2,185,.55,233)-.5);
    const channelA=THREE.MathUtils.clamp((.115-ridgeA)/.115,0,1);
    const channelB=THREE.MathUtils.clamp((.095-ridgeB)/.095,0,1);
    const channelC=THREE.MathUtils.clamp((.082-ridgeC)/.082,0,1);
    const channelD=THREE.MathUtils.clamp((.072-ridgeD)/.072,0,1);
    return Math.max(channelA,channelB*.86,channelC*.70,channelD*.58);
}
export function getTerrainProfile(x,z){if(isFlatWorld())return{height:FLAT_SURFACE_Y,continentalness:1,erosion:0,peaks:0,detail:0};const continentalness=octave2D(x,z,4,320,.52,61),erosion=octave2D(x+1400,z-800,3,160,.54,73),peaks=octave2D(x-600,z+1100,4,120,.5,89),detail=octave2D(x+2400,z-1700,3,28,.5,97);let baseHeight=21+(continentalness-.5)*21;baseHeight+=(.5-erosion)*10;const hillNoise=octave2D(x+5200,z-3100,3,78,.56,241);baseHeight+=(hillNoise-.5)*9;const mountainMask=Math.max(0,(peaks-.53)/.47);baseHeight+=mountainMask*mountainMask*44;baseHeight+=(detail-.5)*5;const riverStrength=getRiverStrength(x,z);baseHeight-=riverStrength*18;const oceanMask=Math.max(0,.20-continentalness)/.20;baseHeight-=oceanMask*7;return{height:Math.floor(THREE.MathUtils.clamp(baseHeight,MIN_Y+4,WORLD_TOP-8)),continentalness,erosion,peaks,detail};}

export function generateWorldPreviewSnapshot(seed, width = 520, height = 180, worldType = "default") {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(120, Math.floor(width));
    canvas.height = Math.max(80, Math.floor(height));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const savedSeed = WORLD_SEED;
    const savedFlat = localStorage.getItem(`${WORLD_TYPE_PREFIX}${savedSeed}`);
    WORLD_SEED = (Math.floor(Math.abs(Number(seed))) >>> 0);

    const flat = String(worldType).toLowerCase() === "flat";
    const sampleCols = 56;
    const sampleRows = 26;
    const heights = [];
    const biomes = [];
    const cells = [];
    const waterLevel = SEA_LEVEL + 1;

    const localHash2D = (x, z, salt = 0) => {
        let h = Math.imul((x | 0) ^ 0x9e3779b9, 374761393);
        h = Math.imul(h ^ (z | 0), 668265263);
        h = Math.imul(h ^ (WORLD_SEED + salt), 1274126177);
        h ^= h >>> 13;
        h = Math.imul(h, 1103515245);
        h ^= h >>> 16;
        return (h >>> 0) / 4294967295;
    };
    const localFade = t => t * t * (3 - 2 * t);
    const localLerp = (a, b, t) => a + (b - a) * t;
    const localValueNoise = (x, z, scale, salt) => {
        const sx = x / scale, sz = z / scale;
        const x0 = Math.floor(sx), z0 = Math.floor(sz);
        const tx = localFade(sx - x0), tz = localFade(sz - z0);
        return localLerp(
            localLerp(localHash2D(x0,z0,salt), localHash2D(x0+1,z0,salt), tx),
            localLerp(localHash2D(x0,z0+1,salt), localHash2D(x0+1,z0+1,salt), tx),
            tz
        );
    };
    const localOctave = (x, z, octaves, scale, persistence, salt) => {
        let value = 0, amplitude = 1, frequency = 1, total = 0;
        for (let i = 0; i < octaves; i++) {
            value += localValueNoise(x, z, scale / frequency, salt + i * 101) * amplitude;
            total += amplitude;
            amplitude *= persistence;
            frequency *= 2;
        }
        return value / total;
    };
    const localClimate = (x, z) => ({
        temperature: localOctave(x + 900, z - 1200, 3, 420, .55, 11),
        humidity: localOctave(x - 1700, z + 600, 3, 360, .58, 29)
    });
    const localBiome = (x, z) => {
        if (flat) return "plains";
        const { temperature, humidity } = localClimate(x, z);
        const weirdness = localOctave(x + 300, z + 700, 2, 220, .55, 47);
        if (temperature < .24) return humidity > .45 ? "snow" : "tundra";
        if (temperature > .86 && humidity < .24) return weirdness > .72 ? "badlands" : "desert";
        if (humidity > .79) return "forest";
        if (humidity < .12) return "plains";
        if (weirdness > .88 && temperature > .58) return "desert";
        return humidity > .54 ? "forest" : "plains";
    };
    const localTerrain = (x, z) => {
        if (flat) return FLAT_SURFACE_Y;
        const continentalness = localOctave(x, z, 4, 320, .52, 61);
        const erosion = localOctave(x + 1400, z - 800, 3, 160, .54, 73);
        const peaks = localOctave(x - 600, z + 1100, 4, 120, .5, 89);
        const detail = localOctave(x + 2400, z - 1700, 3, 28, .5, 97);
        const hillNoise = localOctave(x + 5200, z - 3100, 3, 78, .56, 241);
        const ridgeA = Math.abs(localOctave(x + 1800, z - 1200, 2, 420, .57, 211) - .5);
        const ridgeB = Math.abs(localOctave(x - 2600, z + 900, 2, 270, .56, 223) - .5);
        const ridgeC = Math.abs(localOctave(x + 700, z + 2400, 2, 680, .58, 227) - .5);
        const ridgeD = Math.abs(localOctave(x - 900, z - 2100, 2, 185, .55, 233) - .5);
        const riverStrength = Math.max(
            Math.max(THREE.MathUtils.clamp((.115-ridgeA)/.115,0,1),THREE.MathUtils.clamp((.095-ridgeB)/.095,0,1)*.86),
            Math.max(THREE.MathUtils.clamp((.082-ridgeC)/.082,0,1)*.70,THREE.MathUtils.clamp((.072-ridgeD)/.072,0,1)*.58)
        );
        let baseHeight = 21 + (continentalness - .5) * 21;
        baseHeight += (.5 - erosion) * 10;
        baseHeight += (hillNoise - .5) * 9;
        const mountainMask = Math.max(0, (peaks - .53) / .47);
        baseHeight += mountainMask * mountainMask * 44;
        baseHeight += (detail - .5) * 5;
        baseHeight -= riverStrength * 18;
        const oceanMask = Math.max(0, .09 - continentalness) / .09;
        baseHeight -= oceanMask * 4;
        return Math.floor(THREE.MathUtils.clamp(baseHeight, MIN_Y + 4, WORLD_TOP - 8));
    };

    const originX = -50 + Math.floor(localHash2D(0, 0, 2001) * 100);
    const originZ = -50 + Math.floor(localHash2D(0, 0, 2003) * 100);
    let minH = Infinity, maxH = -Infinity;

    for (let rz = 0; rz < sampleRows; rz++) {
        for (let rx = 0; rx < sampleCols; rx++) {
            const x = originX + rx * 3;
            const z = originZ + rz * 3;
            const h = localTerrain(x, z);
            heights.push(h);
            biomes.push(localBiome(x, z));
            minH = Math.min(minH, h);
            maxH = Math.max(maxH, h);
        }
    }

    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#7ca7c2");
    sky.addColorStop(.58, "#b9d4df");
    sky.addColorStop(1, "#e2e7d8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,250,205,.88)";
    ctx.beginPath();
    ctx.arc(canvas.width * .80, canvas.height * .20, Math.max(12, canvas.height * .08), 0, Math.PI * 2);
    ctx.fill();

    const sortedDepth = [];
    for (let rz = 0; rz < sampleRows - 1; rz++) {
        for (let rx = 0; rx < sampleCols - 1; rx++) sortedDepth.push([rx, rz]);
    }

    const scaleX = Math.min(canvas.width / (sampleCols * 1.55), canvas.height / 10);
    const scaleZ = scaleX * .72;
    const centerX = canvas.width * .52;
    const baseY = canvas.height * .79;
    const heightScale = Math.max(1.9, (canvas.height * .34) / Math.max(8, maxH - minH));

    const colorFor = biome => ({
        forest: "#4d7b43",
        plains: "#6f914f",
        desert: "#c9ac69",
        badlands: "#ad7355",
        snow: "#dfe7e7",
        tundra: "#aab3a5"
    }[biome] || "#6f914f");

    const drawCell = (rx, rz) => {
        const i = rz * sampleCols + rx;
        const h = heights[i];
        const biome = biomes[i];
        const x = centerX + (rx - rz) * scaleX;
        const y = baseY + (rx + rz) * scaleZ * .34 - (h - minH) * heightScale;
        const neighborX = heights[Math.min(sampleRows * sampleCols - 1, i + 1)];
        const neighborZ = heights[Math.min(sampleRows * sampleCols - 1, i + sampleCols)];
        const slopeX = ((neighborX ?? h) - h) * heightScale;
        const slopeZ = ((neighborZ ?? h) - h) * heightScale;
        const halfX = scaleX * .92;
        const halfZ = scaleZ * .92;
        const topY = y;
        const leftY = y + halfZ + slopeX * .08;
        const rightY = y + halfZ + slopeZ * .08;
        const bottomY = y + halfZ * 1.65 + (slopeX + slopeZ) * .04;
        const surface = colorFor(biome);

        ctx.fillStyle = surface;
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x + halfX, leftY);
        ctx.lineTo(x, bottomY);
        ctx.lineTo(x - halfX, leftY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(35,35,35,.12)";
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x + halfX, leftY);
        ctx.lineTo(x, bottomY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(20,20,20,.13)";
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x - halfX, leftY);
        ctx.lineTo(x, bottomY);
        ctx.closePath();
        ctx.fill();

        if (h < waterLevel) {
            const waterY = baseY + (rx + rz) * scaleZ * .34 - (waterLevel - minH) * heightScale;
            ctx.fillStyle = "rgba(55,145,205,.68)";
            ctx.beginPath();
            ctx.moveTo(x, waterY);
            ctx.lineTo(x + halfX, waterY + halfZ * .52);
            ctx.lineTo(x, waterY + halfZ);
            ctx.lineTo(x - halfX, waterY + halfZ * .52);
            ctx.closePath();
            ctx.fill();
        }

        if ((biome === "forest" || biome === "plains") && h > waterLevel + 2 && localHash2D(originX + rx * 3, originZ + rz * 3, 1301) < .055) {
            const treeH = 5 + Math.floor(localHash2D(originX + rx * 3, originZ + rz * 3, 1303) * 3);
            const tx = x, ty = topY - 5;
            ctx.fillStyle = "#65452b";
            ctx.fillRect(tx - 1.3, ty, 2.6, 9);
            ctx.fillStyle = biome === "forest" ? "#315a32" : "#3d6c38";
            ctx.beginPath();
            ctx.arc(tx, ty - 2, 7 + treeH * .7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,.07)";
            ctx.beginPath();
            ctx.arc(tx - 4, ty - 4, 4 + treeH * .25, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    for (let depth = 0; depth < sampleRows + sampleCols - 2; depth++) {
        for (let rz = 0; rz < sampleRows - 1; rz++) {
            const rx = depth - rz;
            if (rx < 0 || rx >= sampleCols - 1) continue;
            drawCell(rx, rz);
        }
    }

    ctx.fillStyle = "rgba(0,0,0,.16)";
    ctx.fillRect(0, canvas.height - 3, canvas.width, 3);

    try {
        localStorage.setItem(`${WORLD_TYPE_PREFIX}${WORLD_SEED}`, flat ? "flat" : (savedFlat || ""));
    } catch {}
    WORLD_SEED = savedSeed;
    return canvas;
}
function shouldCarveCave(x,y,z,surfaceY){if(isFlatWorld())return false;if(y>surfaceY-6||y>42||y<MIN_Y+3)return false;const depth=surfaceY-y,giant=octave3D(x,y,z,3,44,.55,121),spaghetti=octave3D(x,y,z,2,24,.53,157);if(depth>22&&giant>.67&&giant<.78)return true;if(depth>9&&Math.abs(spaghetti-.5)<.032)return true;return false;}
function oreChance(x,y,z,salt,scale){return octave3D(x,y,z,2,scale,.55,salt);}
function chooseStoneVariant(x,y,z,surfaceY){if(isFlatWorld())return BLOCK.STONE;const variation=hash3D(x,y,z,911),gravel=octave3D(x,y,z,2,13,.55,313);if(y<surfaceY-3){if(y<=18&&oreChance(x,y,z,211,22)>.765)return BLOCK.IRON_ORE;if(y>-8&&oreChance(x+73,y-19,z-51,239,16)>.79)return BLOCK.COAL_ORE;if(variation>.93&&gravel>.57)return BLOCK.COBBLESTONE;if(gravel<.2)return BLOCK.GRAVEL;}return BLOCK.STONE;}
function getUnderwaterBlock(x,y,z,surfaceY){
    const depth=surfaceY-y;
    const patch=getSandPatchStrength(x,z);
    const surfaceRoll=hash3D(x,y,z,1701);
    const blockRoll=hash3D(x,y,z,1707);

    // Underwater sand also follows the same connected 2D patches.
    if(patch>.80){
        if(depth<=2)return BLOCK.SAND;
        if(depth<=4)return BLOCK.SANDSTONE;
    }

    if(depth<=0){
        if(surfaceRoll<.62)return BLOCK.DIRT;
        if(surfaceRoll<.68)return BLOCK.SAND;
        if(surfaceRoll<.94)return BLOCK.GRAVEL;
        return BLOCK.STONE;
    }
    if(depth<=4){
        if(blockRoll<.64)return BLOCK.DIRT;
        if(blockRoll<.68)return BLOCK.SAND;
        if(blockRoll<.91)return BLOCK.GRAVEL;
        return BLOCK.STONE;
    }
    if(blockRoll<.40)return BLOCK.DIRT;
    if(blockRoll<.44)return BLOCK.SAND;
    if(blockRoll<.82)return BLOCK.GRAVEL;
    return chooseStoneVariant(x,y,z,surfaceY);
}
function getSurfaceBlock(biome,y,surfaceY,x,z){
    if(isFlatWorld()){
        if(y===surfaceY)return BLOCK.GRASS;
        if(y>=surfaceY-3)return BLOCK.DIRT;
        return BLOCK.STONE;
    }

    const submerged=surfaceY<SEA_LEVEL;
    if(submerged)return getUnderwaterBlock(x,y,z,surfaceY);

    const sandPatch=getSandPatchStrength(x,z);
    const largeSandPatch=sandPatch>.78;
    const desertSandPatch=sandPatch>.57;

    // Sand is a connected terrain region, not a random edge block.
    // When a sand patch exists, the whole top layer is sand with sandstone
    // underneath, so you do not get grass/sand checkerboarding.
    if(biome==="desert" && desertSandPatch){
        if(y>=surfaceY-2)return BLOCK.SAND;
        if(y>=surfaceY-4)return BLOCK.SANDSTONE;
        return chooseStoneVariant(x,y,z,surfaceY);
    }

    if((biome==="plains"||biome==="forest"||biome==="badlands") && largeSandPatch){
        if(y>=surfaceY-2)return BLOCK.SAND;
        if(y>=surfaceY-3)return BLOCK.SANDSTONE;
    }

    if(biome==="badlands"){
        if(y>=surfaceY-1 && sandPatch>.72)return BLOCK.SAND;
        if(y>=surfaceY-5)return BLOCK.SANDSTONE;
        return chooseStoneVariant(x,y,z,surfaceY);
    }

    if(biome==="snow"||biome==="tundra"){
        if(y===surfaceY)return BLOCK.SNOW;
        if(y>=surfaceY-4)return BLOCK.DIRT;
        return chooseStoneVariant(x,y,z,surfaceY);
    }
    if(biome==="beach"){
        if(y>=surfaceY-2)return BLOCK.SAND;
        if(y>=surfaceY-4)return BLOCK.SANDSTONE;
        return chooseStoneVariant(x,y,z,surfaceY);
    }

    if(y===surfaceY)return BLOCK.GRASS;
    if(y>=surfaceY-3)return BLOCK.DIRT;
    return chooseStoneVariant(x,y,z,surfaceY);
}
function setBlockData(x,y,z,type){if(y<MIN_Y||y>WORLD_TOP)return false;const{chunkX,chunkZ,localX,localZ}=getChunkCoords(x,z),chunk=getChunk(chunkX,chunkZ);if(!chunk)return false;chunk.blocks[blockIndex(localX,y,localZ)]=type;if(type!==BLOCK.AIR){const columnIndex=localZ*CHUNK_SIZE+localX;if(y>chunk.columnTop[columnIndex])chunk.columnTop[columnIndex]=y;}return true;}
function getBlockType(x,y,z){x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);if(y<MIN_Y||y>WORLD_TOP)return BLOCK.AIR;const{chunkX,chunkZ,localX,localZ}=getChunkCoords(x,z),chunk=getChunk(chunkX,chunkZ);if(!chunk||(!chunk.generated&&chunk!==activeGenerationChunk))return BLOCK.AIR;return chunk.blocks[blockIndex(localX,y,localZ)]||BLOCK.AIR;}
export function getBlockAt(x,y,z){return getBlockType(x,y,z);}
export function getBlockTypes(){return{...BLOCK};}
export function isPointInWater(x,y,z){if(isFlatWorld())return false;const profile=getTerrainProfile(Math.floor(x),Math.floor(z));if(profile.height>=SEA_LEVEL)return false;const waterSurface=SEA_LEVEL+.42,solidFloor=profile.height+.5;return y<waterSurface-.02&&y>solidFloor+.05;}
function treeChance(x,z){if(isFlatWorld())return 0;const{temperature,humidity}=getClimate(x,z);if(temperature<.28||humidity<.3)return 0;const forest=THREE.MathUtils.clamp((humidity-.34)/.34,0,1),base=hash2D(x,z,1201),jitter=hash2D(x+137,z-411,1207),density=humidity>.6?.18+forest*.14:.045+forest*.045;return(base*.78+jitter*.22)<density?1:0;}
function addTree(x,y,z){const heightRoll=hash2D(x,z,1301),sizeRoll=hash2D(x,z,1303),shapeRoll=hash2D(x,z,1307),trunkHeight=4+Math.floor(heightRoll*4),canopyRadius=sizeRoll>.78?3:sizeRoll>.38?2:1,canopyLayers=shapeRoll>.68?4:shapeRoll>.32?3:2;for(let i=0;i<trunkHeight;i++)setBlockData(x,y+i,z,BLOCK.OAK);const top=y+trunkHeight-1;for(let layer=0;layer<canopyLayers;layer++){const layerY=top-layer,layerRadius=layer===canopyLayers-1?Math.max(1,canopyRadius-1):canopyRadius;for(let dx=-layerRadius;dx<=layerRadius;dx++){for(let dz=-layerRadius;dz<=layerRadius;dz++){const distance=Math.sqrt(dx*dx+dz*dz),edgeNoise=hash2D(x+dx*31+layer*17,z+dz*37-layer*11,1313),edgeLimit=layerRadius+.35+edgeNoise*.35;if(distance>edgeLimit)continue;if(layer===0&&dx===0&&dz===0)continue;setBlockData(x+dx,layerY,z+dz,BLOCK.LEAVES);}}}setBlockData(x,top+1,z,BLOCK.LEAVES);if(shapeRoll>.56){setBlockData(x-1,top,z,BLOCK.LEAVES);setBlockData(x+1,top,z,BLOCK.LEAVES);}if(canopyRadius>=3&&sizeRoll>.86){setBlockData(x,top-1,z-2,BLOCK.LEAVES);setBlockData(x,top-1,z+2,BLOCK.LEAVES);}}
function* generateTerrainSteps(chunk) {
    const startX = chunk.x * CHUNK_SIZE;
    const startZ = chunk.z * CHUNK_SIZE;

    // Generate one column per scheduler step instead of constructing an entire
    // chunk in one uninterrupted main-thread task.
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            yield;
            const x = startX + lx;
            const z = startZ + lz;
            const biome = getBiome(x, z);
            const surfaceY = getTerrainProfile(x, z).height;
            chunk.surfaceHeights[lz * CHUNK_SIZE + lx] = surfaceY;

            for (let y = MIN_Y; y <= surfaceY; y++) {
                let type = y === MIN_Y ? BLOCK.BEDROCK : getSurfaceBlock(biome, y, surfaceY, x, z);
                if (type !== BLOCK.BEDROCK && shouldCarveCave(x, y, z, surfaceY)) type = BLOCK.AIR;
                setBlockData(x, y, z, type);
            }
        }
    }

    if (isFlatWorld()) return;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            yield;
            const x = startX + lx;
            const z = startZ + lz;
            const biome = getBiome(x, z);
            const surfaceY = getTerrainProfile(x, z).height;
            if (surfaceY <= SEA_LEVEL + 1) continue;
            if (biome === "desert" || biome === "badlands" || biome === "snow" || biome === "tundra" || biome === "beach") continue;

            const patch = octave2D(x - 400, z + 900, 2, 11, .55, 1409);
            if (patch > .82) {
                const depth = 2 + Math.floor(hash2D(x, z, 1411) * 2);
                for (let d = 0; d < depth; d++) {
                    if (getBlockType(x, surfaceY - d, z) === BLOCK.DIRT) {
                        setBlockData(x, surfaceY - d, z, BLOCK.GRASS);
                    }
                }
            }
        }
    }
}

function* generateTreeSteps(chunk) {
    if (isFlatWorld()) return;
    const startX = chunk.x * CHUNK_SIZE;
    const startZ = chunk.z * CHUNK_SIZE;

    for (let lx = 3; lx < CHUNK_SIZE - 3; lx++) {
        for (let lz = 3; lz < CHUNK_SIZE - 3; lz++) {
            yield;
            const x = startX + lx;
            const z = startZ + lz;
            const biome = getBiome(x, z);
            if (biome !== "forest" && biome !== "plains" && biome !== "taiga" && biome !== "jungle" && biome !== "swamp" && biome !== "meadow") continue;
            const surfaceY = getTerrainProfile(x, z).height;
            if (surfaceY < SEA_LEVEL + 1 || getBlockType(x, surfaceY, z) !== BLOCK.GRASS || !treeChance(x, z)) continue;

            let crowded = false;
            for (let dx = -1; dx <= 1 && !crowded; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    if (dx === 0 && dz === 0) continue;
                    if (treeChance(x + dx, z + dz) && hash2D(x + dx, z + dz, 1417) > .48) {
                        crowded = true;
                        break;
                    }
                }
            }
            if (!crowded) addTree(x, surfaceY + 1, z);
        }
    }
}

function* applyWorldOverridesSteps(chunk) {
    const overrides = worldOverridesByChunk.get(chunkKey(chunk.x, chunk.z));
    if (!overrides) return;
    for (const [overrideKey, type] of overrides) {
        yield;
        const [x, y, z] = overrideKey.split(",").map(Number);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || y < MIN_Y || y > WORLD_TOP) continue;
        const localX = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const localZ = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const columnIndex = localZ * CHUNK_SIZE + localX;
        chunk.blocks[blockIndex(localX, y, localZ)] = type;
        if (type !== BLOCK.AIR && y > chunk.columnTop[columnIndex]) chunk.columnTop[columnIndex] = y;
    }
}

function createChunkData(chunkX, chunkZ) {
    const chunk = {
        x: chunkX,
        z: chunkZ,
        blocks: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT),
        surfaceHeights: new Int16Array(CHUNK_SIZE * CHUNK_SIZE),
        columnTop: new Int16Array(CHUNK_SIZE * CHUNK_SIZE),
        generated: false
    };
    chunk.columnTop.fill(MIN_Y - 1);
    chunks.set(chunkKey(chunkX, chunkZ), chunk);
    return chunk;
}

function* generateChunkDataSteps(chunk) {
    yield* generateTerrainSteps(chunk);
    yield* generateTreeSteps(chunk);
    yield* applyWorldOverridesSteps(chunk);
    chunk.generated = true;
    return chunk;
}

export function isSlabBlock(type){return Number(type)>=BLOCK.STONE_SLAB&&Number(type)<=BLOCK.REINFORCED_DEEPSLATE_SLAB;}
export function isStairBlock(type){
    const n=Number(type);
    return Number.isFinite(n)&&n>=BLOCK.OAK_PLANKS_STAIRS&&n<=BLOCK.WARPED_PLANKS_STAIRS_TOP_W;
}
export function stairHalf(type){
    const n=Number(type);
    return isStairBlock(n)&&n>=115 ? 1 : 0;
}
export function stairBaseType(type){
    const n=Number(type);
    if(!Number.isFinite(n)||!isStairBlock(n))return n;
    const lower=n>=115?n-40:n;
    return 75+((Math.floor(lower)-75)%10);
}
function stairPlankType(type){
    const base=stairBaseType(type);
    if(!isStairBlock(base))return base;
    return [BLOCK.OAK_PLANKS,BLOCK.ACACIA_PLANKS,BLOCK.BAMBOO_PLANKS,BLOCK.BIRCH_PLANKS,BLOCK.CRIMSON_PLANKS,BLOCK.DARK_OAK_PLANKS,BLOCK.JUNGLE_PLANKS,BLOCK.MANGROVE_PLANKS,BLOCK.SPRUCE_PLANKS,BLOCK.WARPED_PLANKS][base-75] ?? BLOCK.OAK_PLANKS;
}
export function stairFacing(type){
    const n=Number(type);
    if(!Number.isFinite(n)||!isStairBlock(n))return 0;
    const lower=n>=115?n-40:n;
    return Math.floor((lower-75)/10)%4;
}
export function stairOrientedType(baseType,facing=0,half=0){
    const base=stairBaseType(baseType);
    if(!isStairBlock(base))return base;
    const normalizedFacing=((Math.floor(facing)%4)+4)%4;
    return 75+((base-75)%10)+normalizedFacing*10+(half?40:0);
}
function blockShape(type,y){
    const slab=isSlabBlock(type);
    return{minY:y-0.5,maxY:slab?y:y+0.5};
}
function rotateStairMask(mask,quarter){
    let out=0;
    for(let zi=0;zi<2;zi++){
        for(let xi=0;xi<2;xi++){
            const bit=1<<(zi*2+xi);
            if(!(mask&bit))continue;
            let rx=xi,rz=zi;
            for(let i=0;i<quarter;i++){
                const nx=1-rz;
                const nz=rx;
                rx=nx;rz=nz;
            }
            out|=1<<(rz*2+rx);
        }
    }
    return out;
}
function stairShapeMaskFor(type,x,y,z){
    if(!isStairBlock(type))return 0;
    const facing=stairFacing(type);
    const half=stairHalf(type);
    const dirs=[[0,-1],[-1,0],[0,1],[1,0]];
    const [fx,fz]=dirs[facing]||dirs[0];
    const leftFacing=(facing+1)%4;
    const rightFacing=(facing+3)%4;

    // Keep the shape in one canonical orientation. appendStairGeometry()
    // rotates that shape by the stair's facing, so rotating it here would
    // apply the direction twice.
    const forward=getBlockType(x+fx,y,z+fz);
    if(isStairBlock(forward)&&stairHalf(forward)===half){
        const nf=stairFacing(forward);
        if(nf===leftFacing)return 0x1;
        if(nf===rightFacing)return 0x2;
    }

    const backward=getBlockType(x-fx,y,z-fz);
    if(isStairBlock(backward)&&stairHalf(backward)===half){
        const nb=stairFacing(backward);
        if(nb===leftFacing)return 0x7;
        if(nb===rightFacing)return 0xb;
    }

    return 0x3;
}
export function stairShapeMask(type,x,y,z){
    const n=Number(type);
    if(!isStairBlock(n))return 0;
    return rotateStairMask(
        stairShapeMaskFor(n,Math.floor(x),Math.floor(y),Math.floor(z)),
        stairFacing(n)
    );
}
function stairCollisionBoxes(type,x,y,z){
    const mask=rotateStairMask(stairShapeMaskFor(type,x,y,z),stairFacing(type));
    const half=stairHalf(type);
    const boxes=[];
    if(half===0){
        boxes.push({minX:x-.5,maxX:x+.5,minY:y-.5,maxY:y,minZ:z-.5,maxZ:z+.5});
        for(let zi=0;zi<2;zi++)for(let xi=0;xi<2;xi++){
            if(!(mask&(1<<(zi*2+xi))))continue;
            boxes.push({
                minX:x-.5+xi*.5,maxX:x-.5+(xi+1)*.5,
                minY:y,maxY:y+.5,
                minZ:z-.5+zi*.5,maxZ:z-.5+(zi+1)*.5
            });
        }
    }else{
        boxes.push({minX:x-.5,maxX:x+.5,minY:y,maxY:y+.5,minZ:z-.5,maxZ:z+.5});
        for(let zi=0;zi<2;zi++)for(let xi=0;xi<2;xi++){
            if(!(mask&(1<<(zi*2+xi))))continue;
            boxes.push({
                minX:x-.5+xi*.5,maxX:x-.5+(xi+1)*.5,
                minY:y-.5,maxY:y,
                minZ:z-.5+zi*.5,maxZ:z-.5+(zi+1)*.5
            });
        }
    }
    return boxes;
}
export function getBlockCollisionBoxes(type,x,y,z){
    const n=Number(type);
    if(!Number.isFinite(n)||n===BLOCK.AIR)return [];
    if(isStairBlock(n))return stairCollisionBoxes(n,x,y,z);
    const bounds=blockShape(n,y);
    return [{minX:x-.5,maxX:x+.5,minY:bounds.minY,maxY:bounds.maxY,minZ:z-.5,maxZ:z+.5}];
}
export function getBlockCollisionBounds(type,y){
    const boxes=getBlockCollisionBoxes(type,0,y,0);
    if(!boxes.length)return{minY:y-.5,maxY:y-.5};
    return{
        minY:Math.min(...boxes.map(box=>box.minY)),
        maxY:Math.max(...boxes.map(box=>box.maxY))
    };
}

export function slabParentType(type){switch(type){
    case BLOCK.STONE_SLAB:return BLOCK.STONE; case BLOCK.COBBLESTONE_SLAB:return BLOCK.COBBLESTONE;
    case BLOCK.STONE_BRICKS_SLAB:return BLOCK.STONE_BRICKS; case BLOCK.CRACKED_STONE_BRICKS_SLAB:return BLOCK.CRACKED_STONE_BRICKS; case BLOCK.MOSSY_STONE_BRICKS_SLAB:return BLOCK.MOSSY_STONE_BRICKS;
    case BLOCK.OAK_PLANKS_SLAB:return BLOCK.OAK_PLANKS; case BLOCK.ACACIA_PLANKS_SLAB:return BLOCK.ACACIA_PLANKS; case BLOCK.BAMBOO_PLANKS_SLAB:return BLOCK.BAMBOO_PLANKS;
    case BLOCK.BIRCH_PLANKS_SLAB:return BLOCK.BIRCH_PLANKS; case BLOCK.CRIMSON_PLANKS_SLAB:return BLOCK.CRIMSON_PLANKS; case BLOCK.DARK_OAK_PLANKS_SLAB:return BLOCK.DARK_OAK_PLANKS;
    case BLOCK.JUNGLE_PLANKS_SLAB:return BLOCK.JUNGLE_PLANKS; case BLOCK.MANGROVE_PLANKS_SLAB:return BLOCK.MANGROVE_PLANKS; case BLOCK.SPRUCE_PLANKS_SLAB:return BLOCK.SPRUCE_PLANKS;
    case BLOCK.WARPED_PLANKS_SLAB:return BLOCK.WARPED_PLANKS; case BLOCK.CHISELED_DEEPSLATE_SLAB:return BLOCK.CHISELED_DEEPSLATE; case BLOCK.COBBLED_DEEPSLATE_SLAB:return BLOCK.COBBLED_DEEPSLATE;
    case BLOCK.CRACKED_DEEPSLATE_BRICKS_SLAB:return BLOCK.CRACKED_DEEPSLATE_BRICKS; case BLOCK.CRACKED_DEEPSLATE_TILES_SLAB:return BLOCK.CRACKED_DEEPSLATE_TILES;
    case BLOCK.DEEPSLATE_SLAB:return BLOCK.DEEPSLATE; case BLOCK.DEEPSLATE_BRICKS_SLAB:return BLOCK.DEEPSLATE_BRICKS;
    case BLOCK.DEEPSLATE_TILES_SLAB:return BLOCK.DEEPSLATE_TILES; case BLOCK.POLISHED_DEEPSLATE_SLAB:return BLOCK.POLISHED_DEEPSLATE; case BLOCK.REINFORCED_DEEPSLATE_SLAB:return BLOCK.REINFORCED_DEEPSLATE;
    default:return type;
}}
function materialIndexFor(type,faceIndex){
    const stair = isStairBlock(type);
    if(stair){
        const stairIndex = stairMaterialIndex.get(stairPlankType(type));
        if(stairIndex !== undefined) return stairIndex;
    }
    type=stair?stairPlankType(type):slabParentType(type);
    const extraIndices = extraMaterialIndex.get(Number(type));
    if (extraIndices) return extraIndices[faceIndex] ?? extraIndices[0];
    switch(type){
    case BLOCK.GRASS:return faceIndex===2?1:faceIndex===3?2:0;
    case BLOCK.DIRT:return 2;
    case BLOCK.STONE:return 3;
    case BLOCK.SAND:return 4;
    case BLOCK.OAK:return faceIndex===2||faceIndex===3?6:5;
    case BLOCK.LEAVES:return 7;
    case BLOCK.COBBLESTONE:return 8;
    case BLOCK.GRAVEL:return 9;
    case BLOCK.SANDSTONE:return faceIndex===2?11:faceIndex===3?12:10;
    case BLOCK.BEDROCK:return 13;
    case BLOCK.COAL_ORE:return 14;
    case BLOCK.IRON_ORE:return 15;
    case BLOCK.OAK_PLANKS:return 16;
    case BLOCK.SNOW:return 17;
    case BLOCK.TNT:return faceIndex===2?19:faceIndex===3?20:18;
    case BLOCK.BRICKS:return 21;
    case BLOCK.STONE_BRICKS:return 22;
    case BLOCK.CRACKED_STONE_BRICKS:return 23;
    case BLOCK.MOSSY_STONE_BRICKS:return 24;
    case BLOCK.DIRT_PATH:return faceIndex===2?26:25;
    case BLOCK.ACACIA_PLANKS:return 27;
    case BLOCK.BAMBOO_PLANKS:return 28;
    case BLOCK.BIRCH_PLANKS:return 29;
    case BLOCK.CRIMSON_PLANKS:return 30;
    case BLOCK.DARK_OAK_PLANKS:return 31;
    case BLOCK.JUNGLE_PLANKS:return 32;
    case BLOCK.MANGROVE_PLANKS:return 33;
    case BLOCK.SPRUCE_PLANKS:return 34;
    case BLOCK.WARPED_PLANKS:return 35;
    case BLOCK.BLAST_FURNACE:return faceIndex===2?38:faceIndex===4?36:37;
    case BLOCK.CHISELED_DEEPSLATE:return 39;
    case BLOCK.COBBLED_DEEPSLATE:return 40;
    case BLOCK.CRACKED_DEEPSLATE_BRICKS:return 41;
    case BLOCK.CRACKED_DEEPSLATE_TILES:return 42;
    case BLOCK.DEEPSLATE:return faceIndex===2?44:43;
    case BLOCK.DEEPSLATE_BRICKS:return 45;
    case BLOCK.DEEPSLATE_COAL_ORE:return 46;
    case BLOCK.DEEPSLATE_COPPER_ORE:return 47;
    case BLOCK.DEEPSLATE_DIAMOND_ORE:return 48;
    case BLOCK.DEEPSLATE_EMERALD_ORE:return 49;
    case BLOCK.DEEPSLATE_GOLD_ORE:return 50;
    case BLOCK.DEEPSLATE_IRON_ORE:return 51;
    case BLOCK.DEEPSLATE_LAPIS_ORE:return 52;
    case BLOCK.DEEPSLATE_REDSTONE_ORE:return 53;
    case BLOCK.DEEPSLATE_TILES:return 54;
    case BLOCK.POLISHED_DEEPSLATE:return 55;
    case BLOCK.REINFORCED_DEEPSLATE:return faceIndex===2?58:faceIndex===3?56:57;
    case BLOCK.FURNACE:return faceIndex===2?61:faceIndex===4?59:60;
    default:return 0;
}}
function isSolid(type){return type!==BLOCK.AIR&&type!==BLOCK.OAK_DOOR;}
function horizontalFaceVisible(currentMin,currentMax,neighborType,neighborY){
    if(!isSolid(neighborType)||neighborType===BLOCK.LEAVES)return{minY:currentMin,maxY:currentMax};
    const neighbor=blockShape(neighborType,neighborY);
    const overlapMin=Math.max(currentMin,neighbor.minY);
    const overlapMax=Math.min(currentMax,neighbor.maxY);
    if(overlapMax-overlapMin<=0.0001)return{minY:currentMin,maxY:currentMax};
    if(overlapMin<=currentMin+0.0001&&overlapMax>=currentMax-0.0001)return null;
    if(overlapMin<=currentMin+0.0001)return{minY:overlapMax,maxY:currentMax};
    if(overlapMax>=currentMax-0.0001)return{minY:currentMin,maxY:overlapMin};
    return{minY:currentMin,maxY:currentMax};
}
function getUnderwaterShade(surfaceY,y,x,z){if(surfaceY>=SEA_LEVEL||y>surfaceY)return 1;const depth=Math.max(0,SEA_LEVEL-(y+.5)),depthT=THREE.MathUtils.clamp(depth/24,0,1),shade=THREE.MathUtils.lerp(1,.43,depthT),variation=.96+hash3D(x,y,z,1911)*.06;return THREE.MathUtils.clamp(shade*variation,.40,1);}
function appendBoxGeometry(positions,normals,uvs,colors,groups,vertexRef,x,y,z,minX,maxX,minY,maxY,minZ,maxZ,materialType,underwaterShade,skipBottom=false,verticalTextureScale=1){
    const faces = [
        { normal:[1,0,0], corners:[[maxX,maxY,minZ],[maxX,minY,minZ],[maxX,minY,maxZ],[maxX,maxY,maxZ]] },
        { normal:[-1,0,0], corners:[[minX,maxY,maxZ],[minX,minY,maxZ],[minX,minY,minZ],[minX,maxY,minZ]] },
        { normal:[0,1,0], corners:[[minX,maxY,maxZ],[maxX,maxY,maxZ],[maxX,maxY,minZ],[minX,maxY,minZ]] },
        { normal:[0,-1,0], corners:[[minX,minY,minZ],[maxX,minY,minZ],[maxX,minY,maxZ],[minX,minY,maxZ]] },
        { normal:[0,0,1], corners:[[maxX,maxY,maxZ],[maxX,minY,maxZ],[minX,minY,maxZ],[minX,maxY,maxZ]] },
        { normal:[0,0,-1], corners:[[minX,maxY,minZ],[minX,minY,minZ],[maxX,minY,minZ],[maxX,maxY,minZ]] }
    ];
    for(let faceIndex=0;faceIndex<6;faceIndex++){
        if(skipBottom&&faceIndex===3)continue;
        const face=faces[faceIndex],base=vertexRef.count;
        for(const corner of face.corners){
            positions.push(x+corner[0],y+corner[1],z+corner[2]);
            normals.push(face.normal[0],face.normal[1],face.normal[2]);
            colors.push(underwaterShade,underwaterShade,underwaterShade);
        }
        const vScale=(faceIndex===2||faceIndex===3)?1:verticalTextureScale;
        uvs.push(0,0,0,vScale,1,vScale,1,0);
        const matIndex=materialIndexFor(materialType,faceIndex);
        groups[matIndex].push(base,base+1,base+2,base,base+2,base+3);
        vertexRef.count+=4;
    }
}
function stairUpperBounds(facing){
    if(facing===0)return[-0.5,0.5,-0.5,0];
    if(facing===1)return[0,0.5,-0.5,0.5];
    if(facing===2)return[-0.5,0.5,0,0.5];
    return[-0.5,0,-0.5,0.5];
}
function appendStairGeometry(positions,normals,uvs,colors,groups,vertexRef,x,y,z,materialType,underwaterShade,facing,shapeMask,half){
    const quarter=((Math.floor(Number(facing))%4)+4)%4;
    const cos=Math.cos(-quarter*Math.PI/2);
    const sin=Math.sin(-quarter*Math.PI/2);
    const transformPoint=(p)=>{
        const rx=p[0]*cos-p[2]*sin;
        const rz=p[0]*sin+p[2]*cos;
        return [rx,half?-p[1]:p[1],rz];
    };
    const rotateNormal=(n)=>{
        const rx=n[0]*cos-n[2]*sin;
        const rz=n[0]*sin+n[2]*cos;
        // A TOP stair mirrors the geometry across Y. Because that reflection
        // reverses winding, emit triangles in reverse order below so every
        // outside face remains a FrontSide face. The resulting vertex normal
        // is the reflected source normal with the corrected winding.
        return half?[rx,-n[1],rz]:[rx,n[1],rz];
    };

    const emitQuad=(points,normal,faceIndex,uv)=>{
        const base=vertexRef.count;
        const rn=rotateNormal(normal);
        for(let i=0;i<4;i++){
            const p=transformPoint(points[i]);
            positions.push(x+p[0],y+p[1],z+p[2]);
            normals.push(rn[0],rn[1],rn[2]);
            colors.push(underwaterShade,underwaterShade,underwaterShade);
            uvs.push(uv[i][0],uv[i][1]);
        }
        const matIndex=materialIndexFor(materialType,faceIndex);
        // Mirroring a TOP stair across Y flips the winding. Reverse the
        // triangle order so the outward side still renders with FrontSide
        // backface culling enabled.
        if(half){
            groups[matIndex].push(base,base+3,base+2,base,base+2,base+1);
        }else{
            groups[matIndex].push(base,base+1,base+2,base,base+2,base+3);
        }
        vertexRef.count+=4;
    };

    // Map UVs from the canonical block-space coordinates instead of
    // restarting at (0,0) for every half-cell. Corner stairs are made from
    // several coplanar half-cells, so this keeps the texture continuous across
    // the whole one-block face while still using half the texture on a half-
    // sized section.
    const stairVertexUv=(faceIndex,p)=>{
        const px=p[0], py=p[1], pz=p[2];
        const clamp01=value=>Math.max(0,Math.min(1,value));
        let u,v;
        switch(faceIndex){
            case 0: // +X: U increases toward +Z
                u=pz+0.5; v=py+0.5; break;
            case 1: // -X: U increases toward -Z
                u=0.5-pz; v=py+0.5; break;
            case 2: // +Y
                u=px+0.5; v=0.5-pz; break;
            case 3: // -Y
                u=px+0.5; v=pz+0.5; break;
            case 4: // +Z: U increases toward -X
                u=0.5-px; v=py+0.5; break;
            case 5: // -Z: U increases toward +X
                u=px+0.5; v=py+0.5; break;
            default:
                u=px+0.5; v=py+0.5;
        }
        return [clamp01(u),clamp01(v)];
    };


    // Build the stair from exposed half-block cells. Keeping the shape in
    // canonical orientation and rotating the actual geometry once prevents
    // the facing direction from being applied twice.
    const occupied=new Set();
    const key=(layer,xi,zi)=>`${layer}:${xi}:${zi}`;
    for(let zi=0;zi<2;zi++)for(let xi=0;xi<2;xi++)occupied.add(key(0,xi,zi));
    for(let zi=0;zi<2;zi++)for(let xi=0;xi<2;xi++){
        if(shapeMask&(1<<(zi*2+xi)))occupied.add(key(1,xi,zi));
    }

    const cells=[];
    for(const item of occupied){
        const [layer0,xi,zi]=item.split(":").map(Number);
        const layer=half?1-layer0:layer0;
        const minX=-0.5+xi*0.5,maxX=minX+0.5;
        const minZ=-0.5+zi*0.5,maxZ=minZ+0.5;
        const minY=layer===0?-0.5:0;
        const maxY=layer===0?0:0.5;
        cells.push({layer0,xi,zi,minX,maxX,minY,maxY,minZ,maxZ});
    }

    for(const cell of cells){
        const {layer0,xi,zi,minX,maxX,minY,maxY,minZ,maxZ}=cell;
        const faces=[
            [layer0,xi+1,zi,
                [[maxX,minY,minZ],[maxX,maxY,minZ],[maxX,maxY,maxZ],[maxX,minY,maxZ]],
                [1,0,0],0],
            [layer0,xi-1,zi,
                [[minX,minY,maxZ],[minX,maxY,maxZ],[minX,maxY,minZ],[minX,minY,minZ]],
                [-1,0,0],1],
            [half?layer0-1:layer0+1,xi,zi,
                [[minX,maxY,maxZ],[maxX,maxY,maxZ],[maxX,maxY,minZ],[minX,maxY,minZ]],
                [0,1,0],2],
            [half?layer0+1:layer0-1,xi,zi,
                [[minX,minY,minZ],[maxX,minY,minZ],[maxX,minY,maxZ],[minX,minY,maxZ]],
                [0,-1,0],3],
            [layer0,xi,zi+1,
                [[maxX,minY,maxZ],[maxX,maxY,maxZ],[minX,maxY,maxZ],[minX,minY,maxZ]],
                [0,0,1],4],
            [layer0,xi,zi-1,
                [[minX,minY,minZ],[minX,maxY,minZ],[maxX,maxY,minZ],[maxX,minY,minZ]],
                [0,0,-1],5]
        ];

        for(const [nl,nx,nz,points,normal,faceIndex] of faces){
            if(occupied.has(key(nl,nx,nz)))continue;

            // Size the texture to the actual stair face. Faces that are
            // half-sized in either dimension use half the texture range.
            const minX=Math.min(...points.map(p=>p[0]));
            const maxX=Math.max(...points.map(p=>p[0]));
            const minY=Math.min(...points.map(p=>p[1]));
            const maxY=Math.max(...points.map(p=>p[1]));
            const minZ=Math.min(...points.map(p=>p[2]));
            const maxZ=Math.max(...points.map(p=>p[2]));

            emitQuad(
                points,
                normal,
                faceIndex,
                points.map(point=>stairVertexUv(faceIndex,point))
            );
        }
    }
}
function getChunkNeighborType(chunk,lx,y,lz,dx,dz){
    const nx=lx+dx,nz=lz+dz;
    if(nx>=0&&nx<CHUNK_SIZE&&nz>=0&&nz<CHUNK_SIZE&&y>=MIN_Y&&y<=WORLD_TOP){
        return chunk.blocks[blockIndex(nx,y,nz)]||BLOCK.AIR;
    }
    return getBlockType(chunk.x*CHUNK_SIZE+nx,y,chunk.z*CHUNK_SIZE+nz);
}
function* makeGeometryForChunkSteps(chunk){
    const positions=[],normals=[],uvs=[],colors=[],groups=Array.from({length:chunkMaterials.length},()=>[]);
    const vertexRef={count:0};
    for(let lx=0;lx<CHUNK_SIZE;lx++)for(let lz=0;lz<CHUNK_SIZE;lz++){
        yield;
        const columnIndex=lz*CHUNK_SIZE+lx;
        const x=chunk.x*CHUNK_SIZE+lx,z=chunk.z*CHUNK_SIZE+lz,surfaceY=chunk.surfaceHeights[columnIndex] ?? getTerrainProfile(x,z).height;
        const maxY=Math.min(WORLD_TOP,Math.max(surfaceY,chunk.columnTop[columnIndex] ?? surfaceY));
        for(let y=MIN_Y;y<=maxY;y++){
            const type=chunk.blocks[blockIndex(lx,y,lz)];
            if(!isSolid(type))continue;
            const underwaterShade=getUnderwaterShade(surfaceY,y,x,z);
            if(isStairBlock(type)){
                appendStairGeometry(positions,normals,uvs,colors,groups,vertexRef,x,y,z,type,underwaterShade,stairFacing(type),stairShapeMaskFor(type,x,y,z),stairHalf(type));
                continue;
            }
            const shape=blockShape(type,y);
            for(let faceIndex=0;faceIndex<6;faceIndex++){
                const face=FACES[faceIndex],neighborY=y+face.normal[1],neighbor=getChunkNeighborType(chunk,lx,neighborY,lz,face.normal[0],face.normal[2]);
                let faceMinY=shape.minY,faceMaxY=shape.maxY;
                if(faceIndex===0||faceIndex===1||faceIndex===4||faceIndex===5){
                    const visible=horizontalFaceVisible(faceMinY,faceMaxY,neighbor,neighborY);
                    if(!visible)continue;
                    faceMinY=visible.minY;faceMaxY=visible.maxY;
                }else if(isSolid(neighbor)&&neighbor!==BLOCK.LEAVES){
                    const neighborShape=blockShape(neighbor,neighborY);
                    if(faceIndex===2&&neighborShape.minY<=shape.maxY+0.0001)continue;
                    if(faceIndex===3&&neighborShape.maxY>=shape.minY-0.0001)continue;
                }
                const base=vertexRef.count;
                for(const corner of face.corners){
                    const px=x+corner[0],pz=z+corner[2];
                    let py=y+corner[1];
                    if(faceIndex===2)py=shape.maxY;
                    else if(faceIndex===3)py=shape.minY;
                    else py=corner[1]>0?faceMaxY:faceMinY;
                    positions.push(px,py,pz);
                    normals.push(face.normal[0],face.normal[1],face.normal[2]);
                    colors.push(underwaterShade,underwaterShade,underwaterShade);
                }
                const sideTopV=type===BLOCK.DIRT_PATH&&faceIndex!==2?(15/16):(isSlabBlock(type)&&faceIndex!==2&&faceIndex!==3?0.5:1);
                uvs.push(0,0,0,sideTopV,1,sideTopV,1,0);
                const matIndex=materialIndexFor(type,faceIndex);
                groups[matIndex].push(base,base+1,base+2,base,base+2,base+3);
                vertexRef.count+=4;
            }
        }
    }
    if(vertexRef.count===0)return null;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    const index=[];for(let i=0;i<groups.length;i++){const startIndex=index.length;const group=groups[i];for(let j=0;j<group.length;j++)index.push(group[j]);if(group.length)geometry.addGroup(startIndex,group.length,i);}
    geometry.setIndex(index);geometry.computeBoundingSphere();geometry.computeBoundingBox();return geometry;
}
function makeGeometryForChunk(chunk){
    const iterator = makeGeometryForChunkSteps(chunk);
    let step = iterator.next();
    while (!step.done) step = iterator.next();
    return step.value;
}
function disposeChunkMesh(chunk){if(!chunk||!worldScene)return;const key=chunkKey(chunk.x,chunk.z),mesh=chunkMeshes.get(key);if(mesh){worldScene.remove(mesh);mesh.geometry.dispose();chunkMeshes.delete(key);}}
function attachChunkMesh(chunk, geometry) {
    if (!chunk || !worldScene || !geometry) return;
    const key = chunkKey(chunk.x, chunk.z);
    const oldMesh = chunkMeshes.get(key);
    if (oldMesh) {
        worldScene.remove(oldMesh);
        oldMesh.geometry?.dispose();
        chunkMeshes.delete(key);
    }
    const mesh = new THREE.Mesh(geometry, chunkMaterials);
    mesh.userData.isChunk = true;
    mesh.userData.chunkX = chunk.x;
    mesh.userData.chunkZ = chunk.z;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    applyChunkShadowFlags(mesh);
    worldScene.add(mesh);
    chunkMeshes.set(key, mesh);
}

function rebuildChunkMesh(chunk) {
    if (!chunk || !worldScene) return;
    disposeChunkMesh(chunk);
    const geometry = makeGeometryForChunk(chunk);
    if (geometry) attachChunkMesh(chunk, geometry);
}
function queueNeededChunks(playerChunkX,playerChunkZ){const wanted=[];for(let dx=-RENDER_DISTANCE;dx<=RENDER_DISTANCE;dx++){for(let dz=-RENDER_DISTANCE;dz<=RENDER_DISTANCE;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))>RENDER_DISTANCE)continue;const x=playerChunkX+dx,z=playerChunkZ+dz,key=chunkKey(x,z);if(chunks.has(key)||queuedKeys.has(key))continue;wanted.push({x,z,distanceSquared:dx*dx+dz*dz});}}wanted.sort((a,b)=>a.distanceSquared-b.distanceSquared);for(const item of wanted){const key=chunkKey(item.x,item.z);queuedKeys.add(key);generationQueue.push(item);}generationQueue.sort((a,b)=>{const adx=a.x-playerChunkX,adz=a.z-playerChunkZ,bdx=b.x-playerChunkX,bdz=b.z-playerChunkZ;return (adx*adx+adz*adz)-(bdx*bdx+bdz*bdz);});}
function startNextChunkTask() {
    const startRebuildTask = () => {
        while (meshRebuildQueue.length) {
            const candidate = meshRebuildQueue.shift();
            const key = chunkKey(candidate.x, candidate.z);
            queuedMeshRebuildKeys.delete(key);
            const chunk = chunks.get(key);
            if (!chunk?.generated) continue;
            if (Math.max(Math.abs(candidate.x - lastPlayerChunkX), Math.abs(candidate.z - lastPlayerChunkZ)) > UNLOAD_DISTANCE) continue;
            const task = { chunk, phase: "mesh", iterator: makeGeometryForChunkSteps(chunk), rebuildOnly: true };
            activeMeshTasksByChunk.set(key, task);
            activeChunkTasks.push(task);
            return true;
        }
        return false;
    };
    const startGenerationTask = () => {
        while (generationQueue.length) {
            const candidate = generationQueue.shift();
            const key = chunkKey(candidate.x, candidate.z);
            queuedKeys.delete(key);
            if (chunks.has(key)) continue;
            if (Math.max(Math.abs(candidate.x - lastPlayerChunkX), Math.abs(candidate.z - lastPlayerChunkZ)) > UNLOAD_DISTANCE) continue;
            const chunk = createChunkData(candidate.x, candidate.z);
            activeChunkTasks.push({ chunk, phase: "data", iterator: generateChunkDataSteps(chunk), rebuildOnly: false });
            return true;
        }
        return false;
    };
    const started = preferMeshRebuild
        ? (startRebuildTask() || startGenerationTask())
        : (startGenerationTask() || startRebuildTask());
    if (started) preferMeshRebuild = !activeChunkTasks[activeChunkTasks.length - 1].rebuildOnly;
    return started;
}

function processChunkQueue() {
    const startTime = performance.now();
    // The concurrency setting does not increase the strict per-frame time budget.
    const budgetMs = IS_TOUCH_DEVICE ? 0.9 : (IS_LOW_POWER_DEVICE ? 1.25 : 2.5);
    let steps = 0;
    while (performance.now() - startTime < budgetMs && steps < 256) {
        while (activeChunkTasks.length < CHUNK_LOAD_CONCURRENCY) {
            if (!startNextChunkTask()) break;
        }
        if (!activeChunkTasks.length) break;
        const task = activeChunkTasks.shift();
        steps++;
        try {
            if (task.phase === "data") {
                const previous = activeGenerationChunk;
                activeGenerationChunk = task.chunk;
                let step;
                try {
                    step = task.iterator.next();
                } finally {
                    activeGenerationChunk = previous;
                }
                if (step.done) {
                    task.phase = "mesh";
                    task.iterator = makeGeometryForChunkSteps(task.chunk);
                    activeMeshTasksByChunk.set(chunkKey(task.chunk.x, task.chunk.z), task);
                }
                activeChunkTasks.push(task);
            } else {
                const step = task.iterator.next();
                if (step.done) {
                    const key = chunkKey(task.chunk.x, task.chunk.z);
                    if (activeMeshTasksByChunk.get(key) === task) activeMeshTasksByChunk.delete(key);
                    attachChunkMesh(task.chunk, step.value);
                    if (task.repeatAfterBuild) queueMeshRebuild(task.chunk.x, task.chunk.z);
                } else {
                    activeChunkTasks.push(task);
                }
            }
        } catch (error) {
            activeGenerationChunk = null;
            const failedKey = chunkKey(task.chunk.x, task.chunk.z);
            if (activeMeshTasksByChunk.get(failedKey) === task) activeMeshTasksByChunk.delete(failedKey);
            if (!task.rebuildOnly) {
                disposeChunkMesh(task.chunk);
                chunks.delete(chunkKey(task.chunk.x, task.chunk.z));
            }
            console.warn("Chunk streaming task failed:", error);
        }
    }
    lastChunkProcessTime = performance.now() - startTime;
}
function unloadFarChunks(playerChunkX,playerChunkZ){
    for(let i=activeChunkTasks.length-1;i>=0;i--){
        const task=activeChunkTasks[i];
        const distance=Math.max(Math.abs(task.chunk.x-playerChunkX),Math.abs(task.chunk.z-playerChunkZ));
        if(distance>UNLOAD_DISTANCE){
            const key=chunkKey(task.chunk.x,task.chunk.z);
            disposeChunkMesh(task.chunk);
            if (activeMeshTasksByChunk.get(key) === task) activeMeshTasksByChunk.delete(key);
            chunks.delete(key);
            activeChunkTasks.splice(i,1);
        }
    }
    for(const[key,chunk]of chunks){
        const distance=Math.max(Math.abs(chunk.x-playerChunkX),Math.abs(chunk.z-playerChunkZ));
        if(distance>UNLOAD_DISTANCE){disposeChunkMesh(chunk);chunks.delete(key);}
    }
    for(let i=generationQueue.length-1;i>=0;i--){
        const item=generationQueue[i];
        if(Math.max(Math.abs(item.x-playerChunkX),Math.abs(item.z-playerChunkZ))>UNLOAD_DISTANCE){
            queuedKeys.delete(chunkKey(item.x,item.z));
            generationQueue.splice(i,1);
        }
    }
    for(let i=meshRebuildQueue.length-1;i>=0;i--){
        const item=meshRebuildQueue[i];
        if(Math.max(Math.abs(item.x-playerChunkX),Math.abs(item.z-playerChunkZ))>UNLOAD_DISTANCE){
            queuedMeshRebuildKeys.delete(chunkKey(item.x,item.z));
            meshRebuildQueue.splice(i,1);
        }
    }
}
function updateFacingVisibility(playerPosition,camera){if(!camera)return;const now=performance.now();const interval=IS_LOW_POWER_DEVICE?100:50;if(now-lastFacingVisibilityUpdate<interval)return;lastFacingVisibilityUpdate=now;const direction=new THREE.Vector3();camera.getWorldDirection(direction);direction.y=0;const directionLengthSq=direction.lengthSq();if(directionLengthSq<.0001)return;const invLength=1/Math.sqrt(directionLengthSq);direction.x*=invLength;direction.z*=invLength;const playerChunk=getChunkCoords(playerPosition.x,playerPosition.z),maxDistance=RENDER_DISTANCE+1,maxDistanceSq=maxDistance*maxDistance;for(const chunk of chunks.values()){const mesh=chunkMeshes.get(chunkKey(chunk.x,chunk.z));if(!mesh)continue;const dx=chunk.x-playerChunk.chunkX,dz=chunk.z-playerChunk.chunkZ;if(Math.max(Math.abs(dx),Math.abs(dz))>maxDistance){mesh.visible=false;continue;}const distanceSq=dx*dx+dz*dz;let shouldKeep=distanceSq<2.4*2.4;if(!shouldKeep){const invDistance=1/Math.sqrt(distanceSq);const dot=(dx*invDistance)*direction.x+(dz*invDistance)*direction.z;shouldKeep=dot>-.72;}mesh.visible=shouldKeep;}
    // Dynamic water uses separate meshes, so explicitly mirror the visibility
    // of its owning terrain chunk. Otherwise water remains visible in the
    // unload buffer beyond the player's configured render distance.
    if (worldScene) {
        worldScene.traverse(object => {
            if (!object.userData?.isDynamicWater) return;
            const waterKey = object.userData.waterChunk;
            const terrainMesh = waterKey ? chunkMeshes.get(waterKey) : null;
            object.visible = !!terrainMesh?.visible;
        });
    }
}
export function beginWorldEditBatch() { worldEditBatchDepth++; }
export function endWorldEditBatch() {
    if (worldEditBatchDepth <= 0) return;
    worldEditBatchDepth--;
    if (worldEditBatchDepth !== 0) return;
    const rebuilds = [...pendingChunkRebuilds];
    pendingChunkRebuilds.clear();
    for (const key of rebuilds) {
        const parts = key.split(",").map(Number);
        const chunk = getChunk(parts[0], parts[1]);
        if (chunk?.generated) queueMeshRebuild(parts[0], parts[1]);
    }
}

function queueChunkRebuild(chunkX, chunkZ) { pendingChunkRebuilds.add(chunkKey(chunkX, chunkZ)); }

function queueMeshRebuild(chunkX, chunkZ) {
    const key = chunkKey(chunkX, chunkZ);
    const chunk = chunks.get(key);
    if (!chunk?.generated) return;

    // Let the current mesh build finish and schedule one follow-up for all
    // edits received during that build. Never restart its iterator per block.
    const activeMeshTask = activeMeshTasksByChunk.get(key);
    if (activeMeshTask) {
        activeMeshTask.repeatAfterBuild = true;
        return;
    }

    if (queuedMeshRebuildKeys.has(key)) return;
    queuedMeshRebuildKeys.add(key);
    meshRebuildQueue.push({ x: chunkX, z: chunkZ });
}

export function setBlockAt(x,y,z,type){x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);type=Math.floor(Number(type));if(![x,y,z,type].every(Number.isFinite)||y<MIN_Y||y>WORLD_TOP)return false;const overrideKey=`${x},${y},${z}`;worldOverrides.set(overrideKey,type);const{chunkX,chunkZ,localX,localZ}=getChunkCoords(x,z);const overrideChunkKey=chunkKey(chunkX,chunkZ);let chunkOverrides=worldOverridesByChunk.get(overrideChunkKey);if(!chunkOverrides){chunkOverrides=new Map();worldOverridesByChunk.set(overrideChunkKey,chunkOverrides);}chunkOverrides.set(overrideKey,type);const chunk=getChunk(chunkX,chunkZ);if(!chunk||!chunk.generated)return true;chunk.blocks[blockIndex(localX,y,localZ)]=type;if(type!==BLOCK.AIR){const columnIndex=localZ*CHUNK_SIZE+localX;if(y>chunk.columnTop[columnIndex])chunk.columnTop[columnIndex]=y;}if(worldEditBatchDepth>0){queueChunkRebuild(chunkX,chunkZ);if(localX===0)queueChunkRebuild(chunkX-1,chunkZ);if(localX===CHUNK_SIZE-1)queueChunkRebuild(chunkX+1,chunkZ);if(localZ===0)queueChunkRebuild(chunkX,chunkZ-1);if(localZ===CHUNK_SIZE-1)queueChunkRebuild(chunkX,chunkZ+1);return true;}queueMeshRebuild(chunkX,chunkZ);if(localX===0){const neighbor=getChunk(chunkX-1,chunkZ);if(neighbor?.generated)queueMeshRebuild(chunkX-1,chunkZ);}if(localX===CHUNK_SIZE-1){const neighbor=getChunk(chunkX+1,chunkZ);if(neighbor?.generated)queueMeshRebuild(chunkX+1,chunkZ);}if(localZ===0){const neighbor=getChunk(chunkX,chunkZ-1);if(neighbor?.generated)queueMeshRebuild(chunkX,chunkZ-1);}if(localZ===CHUNK_SIZE-1){const neighbor=getChunk(chunkX,chunkZ+1);if(neighbor?.generated)queueMeshRebuild(chunkX,chunkZ+1);}return true;}
export function clearWorld(){
    for(const chunk of chunks.values())disposeChunkMesh(chunk);
    chunks.clear();
    chunkMeshes.clear();
    activeChunkTasks.length = 0;
    activeMeshTasksByChunk.clear();
    activeGenerationChunk = null;
    generationQueue.length=0;
    queuedKeys.clear();
    pendingChunkRebuilds.clear();
    meshRebuildQueue.length = 0;
    queuedMeshRebuildKeys.clear();
    preferMeshRebuild = false;
    worldOverrides.clear();
    worldOverridesByChunk.clear();
    lastPlayerChunkX=Infinity;
    lastPlayerChunkZ=Infinity;
    lastFacingVisibilityUpdate=0;
    if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("webminecraft:worldreset"));
}
export function createWorld(scene){worldScene=scene;clearWorld();queueNeededChunks(0,0);}
export function updateChunkVisibility(position,camera){if(!worldScene||!position)return;const{chunkX,chunkZ}=getChunkCoords(position.x,position.z);if(chunkX!==lastPlayerChunkX||chunkZ!==lastPlayerChunkZ){lastPlayerChunkX=chunkX;lastPlayerChunkZ=chunkZ;setChunkShadowRendering(chunkShadowsEnabled,position.x,position.z);queueNeededChunks(chunkX,chunkZ);unloadFarChunks(chunkX,chunkZ);}processChunkQueue();updateFacingVisibility(position,camera);}
export function getPerformanceStats(){
    let loadedChunks=0;
    for(const[key,chunk]of chunks){if(chunk.generated&&chunkMeshes.has(key))loadedChunks++;}
    return {
        loadedChunks,
        queuedChunks:generationQueue.length+meshRebuildQueue.length+activeChunkTasks.length,
        queuedGenerationChunks:generationQueue.length,
        queuedMeshRebuilds:meshRebuildQueue.length,
        activeChunkTasks:activeChunkTasks.length,
        chunkLoadConcurrency:CHUNK_LOAD_CONCURRENCY,
        activeGenerationChunks:activeChunkTasks.filter(task=>task.phase==="data").length,
        activeMeshChunks:activeChunkTasks.filter(task=>task.phase==="mesh").length,
        activeChunkPhase:activeChunkTasks.length ? activeChunkTasks.map(task=>task.phase).join(",") : "idle",
        chunkProcessMs:lastChunkProcessTime,
        renderDistance:RENDER_DISTANCE,
        seed:WORLD_SEED,
        generatingChunks:activeChunkTasks.filter(task=>task.phase==="data").length
    };
}
export function getWorldSeed(){return WORLD_SEED;}
