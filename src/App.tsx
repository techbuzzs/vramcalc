import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Activity, Clipboard, Cpu, Download, HardDrive, Layers3, Save, Share2, Terminal, Upload } from "lucide-react";
import AppShell from "./components/AppShell";
import NetworkFooter from "./components/NetworkFooter";
import RelatedToolsBar from "./components/RelatedToolsBar";
import { APP_CONFIG } from "./lib/appConfig";
import { cacheFormats, commands, contexts, customName, defaultState, estimate, formatGb, hardware, hardwareFit, isState, modelPresets, weightFormats } from "./lib/estimate";
import type { Hardware, Model, State } from "./lib/estimate";
import type { RegistryApp } from "./lib/registry";
import { initializeSeo } from "./lib/seo";
import { playTone } from "./lib/sound";
import { createStorage } from "./lib/storage";
import { installTracking, trackEvent } from "./lib/track";

const storage = createStorage(APP_CONFIG.APP_SLUG + ":estimate:v1", isState);
const fitLabels = { fits: "Fits", tight: "Tight fit", partial: "Partial offload", over: "Over budget" };

function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h2 className="panel-title">{icon}{children}</h2>;
}

function NumberField({ label, value, min, max, step = 1, set }: {
  label: string; value: number; min: number; max: number; step?: number; set: (value: number) => void;
}) {
  // Keep an intermediate empty or partial value editable until the field loses focus.
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);
  return <label className="control">{label}<input type="number" min={min} max={max} step={step}
    value={editing ? draft : value}
    onFocus={() => { setDraft(String(value)); setEditing(true); }}
    onChange={(event) => {
      setDraft(event.currentTarget.value);
      const next = event.currentTarget.valueAsNumber;
      if (Number.isFinite(next) && next >= min && next <= max && (step !== 1 || Number.isInteger(next))) set(next);
    }}
    onBlur={() => setEditing(false)}
  /></label>;
}

export default function App() {
  const [state, setState] = useState(() => storage.read() ?? defaultState);
  const [apps, setApps] = useState<RegistryApp[]>([]);
  const [notice, setNotice] = useState("");
  const [profileName, setProfileName] = useState("");
  const [estimateName, setEstimateName] = useState("");
  const [runtime, setRuntime] = useState<"llama" | "ollama">("llama");
  const fileInput = useRef<HTMLInputElement>(null);
  const { model } = state;
  const devices: Hardware[] = [...hardware, { name: customName, gb: state.customGb }, ...state.profiles];
  const selected = devices.find((row) => row.name === state.target) ?? devices[0];
  const memory = estimate(model);
  const fit = hardwareFit(selected, model, memory);
  const maxMemory = Math.max(memory.total, fit.available);
  const preset = modelPresets[model.preset];
  const contextWarning = model.preset !== "custom" && model.context > preset.maxContext;
  const cli = commands(model, fit.layers)[runtime];

  useEffect(() => {
    let active = true;
    const cleanup = installTracking();
    void initializeSeo().then((entries) => { if (active) setApps(entries); }).catch(() => undefined);
    return () => { active = false; cleanup(); };
  }, []);

  function save(next: State, message = "") {
    setState(next);
    if (!storage.write(next)) setNotice("Browser storage is unavailable. Export JSON to keep these settings.");
    else if (message) setNotice(message);
    else setNotice("");
  }

  function setModel(next: Partial<Model>) {
    save({ ...state, model: { ...model, ...next } });
  }

  function selectPreset(id: Model["preset"]) {
    const { params, layers, heads, headDim, maxContext } = modelPresets[id];
    setModel(id === "custom" ? { preset: id }
      : { preset: id, params, layers, heads, headDim, context: Math.min(model.context, maxContext) });
    trackEvent("activate");
    playTone("click");
  }

  async function copy(text: string, action: "share" | "activate", message: string) {
    try {
      await navigator.clipboard.writeText(text);
      trackEvent(action);
      playTone("success");
      setNotice(message);
    } catch {
      if (action === "share") {
        const uri = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = uri;
        link.download = "vramcalc-estimate.txt";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(uri), 10_000);
        trackEvent("share");
        setNotice("Estimate downloaded.");
      } else {
        setNotice("Clipboard unavailable. Select the command text to copy it.");
      }
    }
  }

  function share() {
    void copy([
      APP_CONFIG.APP_NAME,
      `${preset.name} · ${model.params}B parameters · ${weightFormats[model.format].name}`,
      `${model.context.toLocaleString()} tokens per sequence · ${model.batch} sequences · ${cacheFormats[model.cache].name} KV`,
      `Weights ${formatGb(memory.weights)} | KV cache ${formatGb(memory.cache)} | Overhead ${formatGb(memory.overhead)}`,
      `Estimated total ${formatGb(memory.total)} · ${selected.name}: ${fitLabels[fit.status]}, ${fit.percent}% layers`,
      "https://vramcalc.0040444.xyz",
    ].join("\n"), "share", "Estimate copied.");
  }

  function saveProfile() {
    const name = profileName.trim().slice(0, 40);
    if (!name) return;
    if ([...hardware.map((row) => row.name), customName].includes(name)) {
      setNotice("Choose a name different from the built-in hardware profiles.");
      return;
    }
    const profiles = [{ name, gb: state.customGb }, ...state.profiles.filter((row) => row.name !== name)].slice(0, 20);
    save({ ...state, profiles, target: name }, "Hardware profile saved.");
    setProfileName("");
  }

  function saveEstimate() {
    const name = estimateName.trim().slice(0, 40);
    if (!name) return;
    const estimates = [{ name, model }, ...state.estimates.filter((row) => row.name !== name)].slice(0, 20);
    save({ ...state, estimates }, "Model configuration saved.");
    setEstimateName("");
  }

  return <AppShell footer={<NetworkFooter apps={apps} />}>
    <header className="calc-intro">
      <div className="calc-kicker"><Activity size={17} /> Local inference</div>
      <h1>Local LLM VRAM Calculator<span>.</span></h1>
      <p>{APP_CONFIG.APP_TAGLINE}</p>
    </header>

    <div className="calc-grid">
      <section className="ui-card calc-panel" aria-label="Model configuration">
        <PanelTitle icon={<Layers3 size={18} />}>Model configuration</PanelTitle>
        <div className="panel-inner">
          <label className="control wide">Architecture preset<select value={model.preset} onChange={(event) => selectPreset(event.target.value as Model["preset"])}>
            {Object.entries(modelPresets).map(([id, item]) => <option key={id} value={id}>{item.name}</option>)}
          </select></label>

          <label className="control parameter-slider"><span>Parameter count <output>{model.params}B</output></span>
            <input type="range" min="0" max="1000" step="1" value={Math.round(Math.log(model.params / .5) / Math.log(810) * 1000)}
              aria-label="Parameter count" aria-valuetext={model.params + " billion"}
              onChange={(event) => setModel({ params: Number((.5 * 810 ** (event.target.valueAsNumber / 1000)).toFixed(2)), preset: "custom" })} />
            <span className="slider-bounds"><span>0.5B</span><span>405B</span></span>
          </label>
          <div className="form-grid">
            <NumberField label="Exact parameter count (B)" min={0.5} max={405} step={0.01} value={model.params} set={(params) => setModel({ params, preset: "custom" })} />
            <label className="control">Weight quantization<select value={model.format} onChange={(event) => setModel({ format: event.target.value as Model["format"] })}>
              {Object.entries(weightFormats).map(([id, spec]) => <option key={id} value={id}>{spec.name} ({spec.bits}-bit)</option>)}
            </select></label>
            <label className="control">Context per sequence<select value={model.context} onChange={(event) => setModel({ context: Number(event.target.value) })}>
              {contexts.map((n) => <option key={n} value={n}>{n / 1024}k tokens</option>)}
            </select></label>
            <label className="control">KV-cache format<select value={model.cache} onChange={(event) => setModel({ cache: event.target.value as Model["cache"] })}>
              {Object.entries(cacheFormats).map(([id, spec]) => <option key={id} value={id}>{spec.name}</option>)}
            </select></label>
            <NumberField label="Concurrent sequences" min={1} max={8} value={model.batch} set={(batch) => setModel({ batch })} />
            <NumberField label="Runtime overhead (GB)" min={0.5} max={1.2} step={0.05} value={model.overhead} set={(overhead) => setModel({ overhead })} />
          </div>
          <details className="architecture">
            <summary>Attention architecture</summary>
            <div className="form-grid architecture-grid">
              <NumberField label="Layers" min={1} max={256} value={model.layers} set={(layers) => setModel({ layers, preset: "custom" })} />
              <NumberField label="KV heads" min={1} max={128} value={model.heads} set={(heads) => setModel({ heads, preset: "custom" })} />
              <NumberField label="Head dimension" min={32} max={512} value={model.headDim} set={(headDim) => setModel({ headDim, preset: "custom" })} />
            </div>
          </details>
          {contextWarning && <p className="hint" role="status">This context exceeds the preset’s {preset.maxContext.toLocaleString()}-token limit. Check your model and runtime before using the command.</p>}
        </div>
      </section>

      <section className="ui-card calc-panel results" aria-label="Memory estimate">
        <PanelTitle icon={<Cpu size={18} />}>Memory estimate</PanelTitle>
        <div className="panel-inner">
          <p className="result-label">Total required VRAM</p>
          <output className="vram-total">{formatGb(memory.total)}</output>
          <div className="memory-track" role="img" aria-label={`Weights ${formatGb(memory.weights)}, KV cache ${formatGb(memory.cache)}, overhead ${formatGb(memory.overhead)}`}>
            <span className="segment segment-weights" style={{ width: memory.weights / maxMemory * 100 + "%" }} />
            <span className="segment segment-cache" style={{ width: memory.cache / maxMemory * 100 + "%" }} />
            <span className="segment segment-runtime" style={{ width: memory.overhead / maxMemory * 100 + "%" }} />
          </div>
          <dl className="memory-legend">
            <div><dt><i className="segment-weights" />Model weights</dt><dd>{formatGb(memory.weights)}</dd></div>
            <div><dt><i className="segment-cache" />KV-cache context</dt><dd>{formatGb(memory.cache)}</dd></div>
            <div><dt><i className="segment-runtime" />Runtime overhead</dt><dd>{formatGb(memory.overhead)}</dd></div>
          </dl>
          <p className="cache-saving">{memory.saved > 0 ? `KV cache saves ${formatGb(memory.saved)} (${memory.savingPercent.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}%) vs. FP16.` : "KV cache uses FP16. Choose a smaller cache format to see the savings."}</p>
          <div className="result-actions"><button className="ui-btn-primary" type="button" onClick={share}><Share2 size={17} />Share Estimate</button></div>
          <details className="architecture methodology"><summary>How memory is estimated</summary>
            <p>GB are decimal. Weights use nominal bits per parameter, so GGUF sizes vary. KV bytes use K and V, context, concurrent sequences, layers, KV heads, and head dimension. Quantized cache blocks include their scales. The estimate allocates full context for every layer; a runtime using sliding windows can allocate less.</p>
          </details>
        </div>
      </section>
    </div>

    <section className="ui-card calc-panel hardware-panel">
      <PanelTitle icon={<HardDrive size={18} />}>Hardware fit</PanelTitle>
      <div className="panel-inner">
        <div className="form-grid hardware-options">
          <label className="control">Target for CLI<select value={state.target} onChange={(event) => save({ ...state, target: event.target.value })}>
            {devices.map((row) => <option key={row.name}>{row.name}</option>)}
          </select></label>
          <NumberField label="Custom VRAM (GB)" min={0.5} max={1024} step={0.5} value={state.customGb}
            set={(customGb) => save({ ...state, customGb, target: customName })} />
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Hardware</th><th>Budget</th><th>Fit</th><th>GPU layers</th></tr></thead>
          <tbody>{devices.map((row) => {
            const result = hardwareFit(row, model, memory);
            return <tr key={row.name} data-selected={row.name === state.target}>
              <th scope="row">{row.name}</th><td>{formatGb(result.available)}</td>
              <td><span className="fit-pill" data-fit={result.status}>{fitLabels[result.status]}</span></td>
              <td>{result.layers}/{model.layers} · {result.percent}%</td>
            </tr>;
          })}</tbody>
        </table></div>
        <p className="hint">Unified memory reserves 25% or 4 GB, whichever is larger. Dedicated GPU offload spreads weights and cache evenly across layers and assumes spare system RAM for the rest. Dual GPU figures are aggregate and depend on runtime support.</p>
      </div>
    </section>

    <section className="ui-card calc-panel commands">
      <PanelTitle icon={<Terminal size={18} />}>Run locally</PanelTitle>
      <div className="panel-inner">
        <div className="command-tabs">
          <div className="action-row" role="group" aria-label="Runtime">
            <button type="button" className="button-outline" aria-pressed={runtime === "llama"} onClick={() => setRuntime("llama")}>llama.cpp</button>
            <button type="button" className="button-outline" aria-pressed={runtime === "ollama"} onClick={() => setRuntime("ollama")}>Ollama</button>
          </div>
          <button type="button" className="button-outline" onClick={() => void copy(cli, "activate", "Command copied.")}><Clipboard size={16} />Copy command</button>
        </div>
        <pre><code>{cli}</code></pre>
        <p className="hint">Use a matching GGUF named <code>model.gguf</code> in your current directory. {runtime === "ollama" ? "The snippet uses a POSIX shell." : "The context pool is split across parallel sequences."}</p>
      </div>
    </section>

    <section className="ui-card calc-panel saves">
      <PanelTitle icon={<Save size={18} />}>Saved setups</PanelTitle>
      <div className="panel-inner">
        <div className="form-grid">
          <form onSubmit={(event) => { event.preventDefault(); saveProfile(); }}>
            <label className="control">Save custom hardware<input value={profileName} maxLength={40} onChange={(event) => setProfileName(event.target.value)} placeholder={state.customGb + " GB profile name"} required /></label>
            <button type="submit" className="button-outline">Save profile</button>
          </form>
          <form onSubmit={(event) => { event.preventDefault(); saveEstimate(); }}>
            <label className="control">Save model configuration<input value={estimateName} maxLength={40} onChange={(event) => setEstimateName(event.target.value)} placeholder="Configuration name" required /></label>
            <button type="submit" className="button-outline">Save configuration</button>
          </form>
          {state.estimates.length > 0 && <label className="control">Load saved configuration<select value="" onChange={(event) => {
            const saved = state.estimates.find((item) => item.name === event.target.value);
            if (saved) save({ ...state, model: saved.model }, "Configuration loaded.");
          }}><option value="">Choose a configuration</option>{state.estimates.map(({ name }) => <option key={name}>{name}</option>)}</select></label>}
        </div>
        <div className="action-row backup-actions">
          <button type="button" className="button-outline" onClick={() => {
            storage.exportJson(state, "vramcalc-setups.json");
            setNotice("Setups exported.");
          }}><Download size={16} />Export JSON</button>
          <button type="button" className="button-outline" onClick={() => fileInput.current?.click()}><Upload size={16} />Import JSON</button>
          <button type="button" className="button-outline" onClick={() => {
            setState(defaultState);
            setNotice(storage.reset() ? "Settings reset." : "Settings reset for this session.");
          }}>Reset</button>
          <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            try { save(await storage.importJson(file), "Setups imported."); }
            catch (error) { setNotice(error instanceof Error ? error.message : "Couldn’t import the file."); }
          }} />
        </div>
      </div>
    </section>
    <p className="notice" role="status">{notice}</p>
    <RelatedToolsBar apps={apps} />
  </AppShell>;
}
