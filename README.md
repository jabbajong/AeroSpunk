# AeroSpunk — Virtual Wind Tunnel

Import a 3D model — a Meshy AI export, a Blender scene, or anything else in glTF/GLB, OBJ, or FBX — and watch an approximate airflow visualization move around it in a virtual wind tunnel. Runs in the browser, installs as an app on desktop and mobile (PWA), and can also be packaged as a native desktop download (Windows/macOS/Linux) via Electron.

## What it does

- **Import models**: drag & drop, or tap "Load Model" — supports `.glb`, `.gltf` (+ its `.bin`/textures), `.obj` (+ `.mtl`/textures), `.fbx`. Multi-file drops (e.g. a whole exported folder) are supported so external textures resolve correctly.
- **Airflow visualization**: thousands of particles stream through the tunnel and deflect around the model's actual surface (using a BVH-accelerated closest-point query), with a turbulent wake behind it and a boundary-layer slowdown near the surface. There's also a static **streamlines** mode and a **surface pressure heatmap** (colors faces by how directly they face the wind).
- **Aero readouts**: frontal area and an estimated drag coefficient, computed from the model's silhouette and shape. These are **educational approximations** — this is a shader/particle-based visual simulation, not a CFD (Navier–Stokes) solver, so treat the numbers as illustrative, not lab-accurate.
- **Turntable controls**: the wind always flows one direction through the tunnel; you yaw/pitch the model (or auto-rotate it) to see it from every angle, just like a real wind-tunnel turntable.
- **Mobile-first UI**: touch-friendly orbit camera, responsive control drawer, works on phones/tablets.

## Getting a model from Meshy AI (or Blender)

Export as **glTF Binary (.glb)** — it's self-contained (mesh + textures in one file) and is the most reliable format here. `.gltf` (with separate `.bin`/texture files), `.obj` (+ `.mtl`) and `.fbx` also work. Raw `.blend` files aren't readable directly in a browser — export to `.glb` from Blender first (`File → Export → glTF 2.0`).

## Running it

```bash
npm install
npm run dev          # local dev server at http://localhost:5173
```

### Build the web app / PWA

```bash
npm run build         # outputs to dist/ — a fully static, installable PWA
npm run preview        # serve the production build locally
```

Deploy `dist/` to any static host (Netlify, Vercel, GitHub Pages, S3, etc.). Visiting it on a phone or desktop browser will offer an "Install app" / "Add to Home Screen" prompt — that's the downloadable, offline-capable version.

### Build a native desktop app (Electron)

```bash
npm run electron:dev       # live-reloading desktop dev shell
npm run dist:mac           # → release/*.dmg, *.zip
npm run dist:win           # → release/*.exe (installer + portable)
npm run dist:linux         # → release/*.AppImage, *.deb
```

`electron-builder` cross-compiles somewhat, but for fully trustworthy signed builds it's best to build each target on its native OS. Output lands in `release/`.

## Tech stack

- React + TypeScript + Vite
- three.js via `@react-three/fiber` / `@react-three/drei` for the 3D scene
- `three-mesh-bvh` for fast closest-surface-point queries driving the flow deflection
- Zustand for state
- Tailwind CSS for the UI
- `vite-plugin-pwa` for the installable/offline web app
- Electron + `electron-builder` for native desktop installers

## How the "aerodynamics" work (and their limits)

This is a **visual approximation**, built for intuition and exploration — not a fluid dynamics solver:

- Airflow is a particle system with a base freestream velocity, deflected away from the model's surface based on distance-to-nearest-triangle (via a BVH), plus a simplified turbulent wake region behind the model.
- The pressure heatmap colors each face by the dot product of its normal with the wind direction — a rough stand-in for stagnation/suction regions, not a solved pressure field.
- The drag coefficient estimate is a heuristic based on the model's fineness ratio (length vs. frontal-area-equivalent diameter), interpolated between typical bluff-body and streamlined-body values. It ignores surface detail, Reynolds number, and boundary-layer separation — real Cd requires actual CFD or wind-tunnel testing.

Use it to build intuition about shape and flow, not as an engineering-grade aerodynamics tool.
