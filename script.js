const STORAGE_KEY = "prestige-ascension-save";
const TOTAL_LAYERS = 24;
const TOTAL_FEATURES = 50;

const featureNames = [
  "Copper Touch", "Silver Focus", "Golden Path", "Prism Pulse", "Void Spark",
  "Quantum Seed", "Nova Lens", "Solar Coil", "Lunar Array", "Stellar Forge",
  "Atlas Gear", "Titan Core", "Comet Drive", "Nebula Grid", "Orion Relay",
  "Cosmic Hand", "Echo Engine", "Phase Core", "Aether Loom", "Time Dial",
  "Fate Matrix", "Dream Circuit", "Omega Pin", "Infinity Valve", "Crown Engine",
  "Celestial Eye", "Paradox Knot", "Singularity", "Entropy Gate", "Reality Thread",
  "Absolute Zero", "Perfect Mirror", "First Light", "World Seed", "Ancient Key",
  "Divine Clock", "Ascendant Lens", "Causal Loop", "Creation Glyph", "Existence Forge",
  "Meta Circuit", "Beyond Array", "Terminal Star", "Impossible Crown", "True Horizon",
  "Origin Engine", "Final Number", "Transcendent Node", "Endless Key", "Ascension"
];

const defaultState = {
  points: 0,
  layer: 0,
  unlocked: [],
  lastTick: Date.now()
};

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return { ...defaultState };
    return {
      points: Number.isFinite(saved.points) ? saved.points : 0,
      layer: Math.min(TOTAL_LAYERS, Math.max(0, saved.layer || 0)),
      unlocked: Array.isArray(saved.unlocked) ? saved.unlocked : [],
      lastTick: Number.isFinite(saved.lastTick) ? saved.lastTick : Date.now()
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  state.lastTick = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatPoints(value) {
  if (value < 1000) return Math.floor(value).toLocaleString();
  if (value < 1e6) return `${(value / 1000).toFixed(2)}K`;
  if (value < 1e9) return `${(value / 1e6).toFixed(2)}M`;
  if (value < 1e12) return `${(value / 1e9).toFixed(2)}B`;
  if (value < 1e15) return `${(value / 1e12).toFixed(2)}T`;
  return `1e${Math.floor(Math.log10(value)).toLocaleString()}`;
}

function prestigeRequirement(layer) {
  return 1000 * (10 ** Math.min(layer, 20)) * (layer + 1);
}

function gainPerSecond() {
  const featureMultiplier = 1 + state.unlocked.length * 0.12;
  const layerMultiplier = 1 + state.layer * 1.5;
  return featureMultiplier * layerMultiplier;
}

function featureCost(index) {
  const requiredLayer = Math.floor(index / 2);
  return {
    requiredLayer,
    cost: 100 * (10 ** Math.floor(index / 5))
  };
}

function renderFeatures() {
  const grid = document.getElementById("featureGrid");
  grid.innerHTML = "";

  featureNames.forEach((name, index) => {
    const info = featureCost(index);
    const unlocked = state.unlocked.includes(index);
    const available = state.layer >= info.requiredLayer;

    const feature = document.createElement("button");
    feature.type = "button";
    feature.className = `feature ${unlocked ? "unlocked" : ""} ${available ? "" : "locked"}`;
    feature.disabled = unlocked || !available;
    feature.innerHTML = `
      <span class="feature-icon">${index + 1}</span>
      <span>
        <strong>${name}</strong>
        <small>${unlocked ? "Unlocked · +12% gain" : available ? `Buy · ${formatPoints(info.cost)} points` : `Unlocks at layer ${info.requiredLayer + 1}`}</small>
      </span>
    `;
    feature.addEventListener("click", () => {
      if (state.points >= info.cost && !unlocked) {
        state.points -= info.cost;
        state.unlocked.push(index);
        saveState();
        render();
      }
    });
    grid.appendChild(feature);
  });

  document.getElementById("unlockedCount").textContent = `${state.unlocked.length} / ${TOTAL_FEATURES} unlocked`;
}

function renderLayers() {
  const grid = document.getElementById("layerGrid");
  grid.innerHTML = "";

  for (let index = 1; index <= TOTAL_LAYERS; index += 1) {
    const layer = document.createElement("div");
    layer.className = "layer";
    if (index <= state.layer) layer.classList.add("complete");
    if (index === state.layer + 1) layer.classList.add("current");
    layer.textContent = index;
    grid.appendChild(layer);
  }

  document.getElementById("layerCount").textContent = `${state.layer} / ${TOTAL_LAYERS}`;
}

function renderPrestige() {
  const currentRequirement = prestigeRequirement(state.layer);
  const button = document.getElementById("prestigeButton");
  const canPrestige = state.layer < TOTAL_LAYERS && state.points >= currentRequirement;

  button.disabled = !canPrestige;
  document.getElementById("prestigeButtonLabel").textContent =
    state.layer >= TOTAL_LAYERS ? "Endgame Reached" : "Prestige Reset";
  document.getElementById("prestigeRequirement").textContent =
    state.layer >= TOTAL_LAYERS
      ? "10^10^10000 Points"
      : `Requires ${formatPoints(currentRequirement)} points`;
}

function render() {
  document.getElementById("points").textContent = formatPoints(state.points);
  document.getElementById("gain").textContent = formatPoints(gainPerSecond());
  renderFeatures();
  renderLayers();
  renderPrestige();
}

document.getElementById("prestigeButton").addEventListener("click", () => {
  if (state.layer >= TOTAL_LAYERS) return;
  const requirement = prestigeRequirement(state.layer);
  if (state.points >= requirement) {
    state.layer += 1;
    state.points = 0;
    saveState();
    render();
  }
});

setInterval(() => {
  const elapsed = Math.min((Date.now() - state.lastTick) / 1000, 10);
  state.points += gainPerSecond() * elapsed;
  saveState();
  render();
}, 1000);

window.addEventListener("beforeunload", saveState);
render();
