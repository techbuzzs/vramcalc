export const modelPresets = {
  custom: { name: "Custom model", params: 7, layers: 28, heads: 4, headDim: 128, maxContext: 131072 },
  llama3b: { name: "Llama 3.2 3B", params: 3.21, layers: 28, heads: 8, headDim: 128, maxContext: 131072 },
  qwen7b: { name: "Qwen 2.5 Coder 7B", params: 7.61, layers: 28, heads: 4, headDim: 128, maxContext: 32768 },
  gemma9b: { name: "Gemma 2 9B", params: 9.24, layers: 42, heads: 8, headDim: 256, maxContext: 8192 },
  qwen14b: { name: "Qwen 2.5 14B", params: 14.7, layers: 48, heads: 8, headDim: 128, maxContext: 32768 },
  gemma27b: { name: "Gemma 2 27B", params: 27.2, layers: 46, heads: 16, headDim: 128, maxContext: 8192 },
  deepseek32b: { name: "DeepSeek-R1 Distill 32B", params: 32.8, layers: 64, heads: 8, headDim: 128, maxContext: 131072 },
  llama70b: { name: "Llama 3.3 70B", params: 70.6, layers: 80, heads: 8, headDim: 128, maxContext: 131072 },
};

export const weightFormats = {
  F16: { name: "FP16 / BF16", bits: 16 },
  Q8_0: { name: "Q8_0", bits: 8 },
  Q6_K: { name: "Q6_K", bits: 6.5 },
  Q5_K_M: { name: "Q5_K_M", bits: 5.5 },
  Q4_K_M: { name: "Q4_K_M", bits: 4.5 },
  IQ3_XXS: { name: "IQ3_XXS", bits: 3.1 },
  IQ2_XS: { name: "IQ2_XS", bits: 2.4 },
};

export const cacheFormats = {
  f16: { name: "FP16", bytes: 2 },
  q8_0: { name: "Q8_0", bytes: 34 / 32 },
  q4_0: { name: "Q4_0", bytes: 18 / 32 },
};

export const contexts = [2048, 4096, 8192, 16384, 32768, 65536, 131072];
export const customName = "Custom VRAM";
export const hardware = [
  { name: "Quadro P2200", gb: 5 },
  { name: "RTX 3060", gb: 12 },
  { name: "RTX 4070 Ti", gb: 12 },
  { name: "RTX 4070 Ti SUPER", gb: 16 },
  { name: "RTX 3090 / 4090", gb: 24 },
  { name: "Dual RTX 3090", gb: 48 },
  { name: "Apple M-series · 16 GB", gb: 16, unified: true },
  { name: "Apple M-series · 32 GB", gb: 32, unified: true },
  { name: "Apple M-series · 64 GB", gb: 64, unified: true },
];

export interface Model {
  preset: keyof typeof modelPresets;
  params: number;
  layers: number;
  heads: number;
  headDim: number;
  format: keyof typeof weightFormats;
  cache: keyof typeof cacheFormats;
  context: number;
  batch: number;
  overhead: number;
}

export interface Hardware {
  name: string;
  gb: number;
  unified?: boolean;
}

export interface SavedEstimate {
  name: string;
  model: Model;
}

export interface State {
  version: 1;
  model: Model;
  target: string;
  customGb: number;
  profiles: Hardware[];
  estimates: SavedEstimate[];
}

export const defaultState: State = {
  version: 1,
  model: { preset: "custom", params: 7, layers: 28, heads: 4, headDim: 128,
    format: "Q4_K_M", cache: "f16", context: 4096, batch: 1, overhead: 0.8 },
  target: "RTX 3060",
  customGb: 8,
  profiles: [],
  estimates: [],
};

const inRange = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const integer = (value: unknown, min: number, max: number) => Number.isInteger(value) && inRange(value, min, max);
const nameValid = (value: unknown): value is string =>
  typeof value === "string" && value === value.trim() && value.length > 0 && value.length <= 40;

export function isModel(value: unknown): value is Model {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Model>;
  return typeof row.preset === "string" && Object.hasOwn(modelPresets, row.preset) &&
    inRange(row.params, 0.5, 405) && integer(row.layers, 1, 256) &&
    integer(row.heads, 1, 128) && integer(row.headDim, 32, 512) &&
    typeof row.format === "string" && Object.hasOwn(weightFormats, row.format) &&
    typeof row.cache === "string" && Object.hasOwn(cacheFormats, row.cache) &&
    typeof row.context === "number" && contexts.includes(row.context) &&
    integer(row.batch, 1, 8) && inRange(row.overhead, 0.5, 1.2);
}

export function isState(value: unknown): value is State {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<State>;
  if (state.version !== 1 || !isModel(state.model) || !inRange(state.customGb, 0.5, 1024) ||
      !Array.isArray(state.profiles) || state.profiles.length > 20 ||
      !Array.isArray(state.estimates) || state.estimates.length > 20 ||
      !state.profiles.every((row) => row && nameValid(row.name) && inRange(row.gb, 0.5, 1024) &&
        (row.unified === undefined || typeof row.unified === "boolean")) ||
      !state.estimates.every((row) => row && nameValid(row.name) && isModel(row.model))) return false;
  const profileNames = [...hardware.map((row) => row.name), customName, ...state.profiles.map((row) => row.name)];
  return typeof state.target === "string" && profileNames.includes(state.target) &&
    new Set(profileNames).size === profileNames.length &&
    new Set(state.estimates.map((row) => row.name)).size === state.estimates.length;
}

export function estimate(model: Model) {
  const weights = model.params * weightFormats[model.format].bits / 8;
  const elements = 2 * model.context * model.batch * model.layers * model.heads * model.headDim;
  const cache = elements * cacheFormats[model.cache].bytes / 1e9;
  const saved = elements * cacheFormats.f16.bytes / 1e9 - cache;
  const overhead = model.overhead;
  return { weights, cache, overhead, total: weights + cache + overhead, saved,
    savingPercent: (1 - cacheFormats[model.cache].bytes / cacheFormats.f16.bytes) * 100 };
}

export function hardwareFit(target: Hardware, model: Model, memory: ReturnType<typeof estimate>) {
  const available = target.unified ? target.gb - Math.max(4, target.gb * 0.25) : target.gb;
  const fraction = Math.max(0, Math.min(1, (available - memory.overhead) / (memory.weights + memory.cache)));
  const layers = Math.floor(fraction * model.layers + 1e-9);
  const status: "fits" | "tight" | "partial" | "over" = fraction === 1 ? (memory.total <= available * 0.9 ? "fits" : "tight")
    : target.unified || layers === 0 ? "over" : "partial";
  return { available, layers, status, percent: Math.round(layers / model.layers * 100) };
}

export function commands(model: Model, layers: number) {
  // llama-server shares its context pool across slots. Ollama's num_ctx is per sequence.
  const gpuLayers = layers === model.layers ? model.layers + 1 : layers;
  return {
    llama: "llama-server -m ./model.gguf --ctx-size " + (model.context * model.batch) +
      " --parallel " + model.batch + " --cache-type-k " + model.cache + " --cache-type-v " +
      model.cache + " --n-gpu-layers " + gpuLayers + (model.cache !== "f16" ? " --flash-attn on" : ""),
    ollama: [
      "# Terminal 1: stop any running Ollama server, then start it with:",
      "OLLAMA_NUM_PARALLEL=" + model.batch + " OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=" + model.cache + " ollama serve",
      "",
      "# Terminal 2: run from the directory containing model.gguf.",
      "cat > Modelfile.vramcalc <<'VRAMCALC'",
      "FROM ./model.gguf",
      "PARAMETER num_ctx " + model.context,
      "PARAMETER num_gpu " + gpuLayers,
      "VRAMCALC",
      "ollama create vramcalc-local -f Modelfile.vramcalc && ollama run vramcalc-local",
    ].join("\n"),
  };
}

export const formatGb = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 }) + " GB";
