# FoldAtlas — Protein Folding Research & Quantum-Classical Workbench

FoldAtlas combines an autonomous Gemini Deep Research studio (with collaborative plan review, iterative refinement, live reasoning/search tracking, and chained follow-up interrogation) with four interactive biophysical modules:

1. **Q-CBio Environmental Folding Simulator** — Models classical biophysical chemistry (temperature, urea, pH, ionic strength, macromolecular crowding, redox disulfides, co-translational ribosomal emergence) coupled with quantum thermodynamic corrections (zero-point vibrational energy, proton tunneling κ_Q, open quantum bath decoherence, and D₂O kinetic isotope probes).
2. **3D Polypeptide Folding Trajectory & Contact Map Viewer** — Procedural Three.js PBR visualization coupled directly to the Q-CBio environment and synchronized with a 2D Cα distance matrix.
3. **Multi-Physics Gap Explorer** — Comparative 2016–2026 STEM analysis across Quantum Thermodynamics, Classical Thermodynamics, Relativistic Mechanics, Electrodynamics, Biophysical Chemistry, and Mathematics.
4. **Modular AI/ML & Quantum-Classical Blueprint Builder** — 6-layer hybrid software architecture composer with a 5-axis capability radar chart and Markdown/JSON export.

## Run Locally on Your Laptop

### Prerequisites
- [Node.js](https://nodejs.org/) v20 or newer

### Steps
1. Unzip this folder and open a terminal inside it.
2. Install dependencies:
   ```bash
   npm install
   ```
3. *(Optional, for live Gemini Deep Research & Follow-Up Q&A)* Copy `.env.example` to `.env` and add a billing-enabled Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env`:
   ```env
   GEMINI_API_KEY="your_api_key_here"
   ```
   *(All four interactive simulators, the 3D viewer, physics gap matrix, and blueprint builder work offline without an API key.)*
4. Start the local server:
   ```bash
   npm run dev
   ```
5. Open your browser to **http://localhost:3000**.

### Production Build
```bash
npm run build
NODE_ENV=production npm start
```
