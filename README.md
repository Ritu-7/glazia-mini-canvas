# Mini Design Canvas

A full-stack design canvas application built as a take-home internship assignment.
Draw rectangles, circles and text on a canvas, style them in the properties panel, and save/reload your work via a REST API backed by MongoDB.

---

## Features

- **Canvas editor** — Add rectangles, circles, and text elements
- **Selection & Transform** — Click to select (shows Konva Transformer), drag to move, resize and rotate via handles
- **Delete** — Delete button or `Delete`/`Backspace` key
- **Properties panel** — Live two-way sync: edit x/y/rotation/fill/size/text; changes reflect on canvas immediately
- **Canvas management** — Create, list, open, save, delete canvases
- **Persistence** — MongoDB; reopen any canvas and all positions, sizes, colours, and rotation are restored exactly
- **UX polish** — Unsaved-changes indicator, loading spinners, toast notifications, error states
- **Bonus 1: Undo / Redo** — Full history stack in Zustand with `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` and toolbar buttons
- **Bonus 2: Layering (z-order)** — Bring Forward (`]`), Send Backward (`[`), Bring to Front (`}`), Send to Back (`{`)
- **Bonus 3: PNG Export** — Download canvas composition directly as a PNG image
- **Bonus 4: Grid & Snapping** — Toggleable dot grid with automatic coordinate and dimension snapping
- **Bonus 5: Zoom & Pan** — Mouse wheel zoom towards cursor, TopBar zoom controls, Space+Drag panning
- **Bonus 6: Auto-Save** — Debounced auto-save (2.5s) for saved canvases with status indicator

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript |
| Canvas | React Konva / Konva.js |
| State | Zustand |
| API client | Axios |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB (Mongoose) |
| Validation | Zod |
| Security | Helmet, CORS |
| Logging | Morgan |

---

## Local Setup

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally **or** a MongoDB Atlas connection string

### 1. Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/glazia-mini-canvas.git
cd glazia-mini-canvas

# Install server deps
cd server && npm install && cd ..

# Install client deps
cd client && npm install && cd ..
```

### 2. Configure environment

**Server** (`server/.env`):
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/glazia-mini-canvas
CLIENT_ORIGIN=http://localhost:5173
```

**Client** (`client/.env`) — optional (Vite proxy handles `/api` in dev):
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run

```bash
# Terminal 1 — backend
cd server && npm run dev

# Terminal 2 — frontend
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Architecture

### Frontend State Flow

```
User action on canvas (drag, resize, rotate)
  → Konva event (onDragEnd / onTransformEnd)
    → store.updateElement(id, patch)   ← scale normalised HERE
      → Zustand re-renders all subscribers
        → CanvasStage re-renders shape with new props (controlled)
        → PropertiesPanel shows new values

User edits PropertiesPanel input
  → store.updateElement(id, patch)
    → both CanvasStage and PropertiesPanel re-render from same store
```

**Single source of truth:** `elements[]` in the Zustand store. No duplicated state anywhere.

### Backend Layers

```
Request → Express middleware (Helmet, Morgan, CORS, body parser)
        → Zod validation middleware (validate.ts)
        → Route handler (canvas.routes.ts)
        → Controller (canvas.controller.ts)
        → Mongoose model (Canvas.model.ts)
        → MongoDB
        
Errors → createHttpError(status, message) → errorHandler middleware
       → { error: { message, details? } }
```

---

## API Documentation

### Base URL
`http://localhost:5000/api`

### Endpoints

#### `POST /canvases` — Create canvas
```json
// Request
{
  "name": "My Canvas",
  "width": 1200,
  "height": 700,
  "elements": []
}

// Response 201
{
  "_id": "6659abc123...",
  "name": "My Canvas",
  "width": 1200,
  "height": 700,
  "elements": [],
  "createdAt": "2026-11-28T10:00:00.000Z",
  "updatedAt": "2026-11-28T10:00:00.000Z"
}
```

#### `GET /canvases` — List all (lightweight)
```json
// Response 200
[
  { "_id": "6659abc123...", "name": "My Canvas", "updatedAt": "2026-11-28T10:00:00.000Z" }
]
```

#### `GET /canvases/:id` — Retrieve full canvas
```json
// Response 200 — full document with elements array
// 400 if :id is not a valid ObjectId
// 404 if not found
```

#### `PUT /canvases/:id` — Update / save
```json
// Request — any subset of fields; elements replaces the whole array
{
  "name": "Renamed",
  "elements": [
    {
      "id": "abc123",
      "type": "rect",
      "x": 100, "y": 100,
      "width": 200, "height": 120,
      "rotation": 15,
      "fill": "#3b82f6"
    }
  ]
}
// Response 200 — full updated document
// 400 validation error: { "error": { "message": "Validation failed", "details": [...] } }
// 404 not found
```

#### `DELETE /canvases/:id` — Delete
```
Response 204 No Content
400 if bad ObjectId, 404 if not found
```

---

## Design Decisions

1. **Zustand over Redux** — Minimal boilerplate, synchronous updates, no Provider nesting. Easy to understand and explain in an interview.

2. **Single element array as source of truth** — `elements[]` in Zustand drives both Konva and the Properties Panel. No duplicated React state anywhere.

3. **Scale normalisation on `transformEnd`** — Konva's Transformer mutates `scaleX`/`scaleY` on the node rather than `width`/`height`. On `onTransformEnd`, we compute `newWidth = node.width() * node.scaleX()`, persist real dimensions, then call `node.scaleX(1)` and `node.scaleY(1)`. This keeps stored data clean (no accumulated scale drift).

4. **Discriminated union Zod schema** — `z.discriminatedUnion('type', [...])` enforces per-type required fields (rect needs width/height, circle needs radius, text needs text/fontSize). TypeScript narrows on the client for type-safe rendering.

5. **Controller-thin pattern** — Route handlers validate (via Zod middleware), call a Mongoose method, and format the response. No business logic leaks into routes.

6. **`isDirty` flag** — Set by every store mutation (`addElement`, `updateElement`, `deleteElement`, `setCanvasName`). Cleared only on successful API save (`markSaved`). Surfaces as a `●` dot in the TopBar.

7. **`nanoid` for element IDs** — Stable, collision-safe, URL-safe. Generated client-side so the UI doesn't depend on a round-trip to get an ID before adding a shape.

8. **Vite dev proxy** — `vite.config.ts` proxies `/api` to `http://localhost:5000`, so CORS issues don't arise in development and no `.env` file is needed for the client during local dev.

9. **CSS Modules** — Scoped styles, zero runtime cost, no Tailwind config overhead. Easy to find which CSS belongs to which component.

---

## Running Tests

### Schema / API Validation Tests (no DB required)
```bash
cd server
npx ts-node --transpile-only src/api-test.ts
# Expected: 12 passed, 0 failed
```

This validates all Zod schemas: ObjectId format, discriminated union element types, required fields per type, default values, and rejection of bad data.

### Manual End-to-End Test

With MongoDB running and server started (`npm run dev`):

```bash
# 1. Create a canvas
curl -s -X POST http://localhost:5000/api/canvases \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Canvas","width":1200,"height":700}' | jq .

# 2. List canvases
curl -s http://localhost:5000/api/canvases | jq .

# 3. Save with elements (replace ID from step 1)
curl -s -X PUT http://localhost:5000/api/canvases/CANVAS_ID \
  -H "Content-Type: application/json" \
  -d '{"elements":[{"id":"el1","type":"rect","x":100,"y":100,"width":200,"height":120,"rotation":0,"fill":"#3b82f6"}]}' | jq .

# 4. Retrieve
curl -s http://localhost:5000/api/canvases/CANVAS_ID | jq .

# 5. Test 400 on bad ObjectId
curl -s http://localhost:5000/api/canvases/notanid | jq .

# 6. Delete
curl -s -X DELETE http://localhost:5000/api/canvases/CANVAS_ID -w "%{http_code}"
```

---

## Known Limitations / Incomplete Features

- Text is not double-click editable directly on canvas (edited cleanly via Properties Panel instead)
- Authentication is omitted (intentionally skipped per assignment specification)
- Canvas dimensions are configured at creation time (1200x700 by default)
- Bundle size is ~519KB minified (~165KB gzipped), primarily due to Konva.js


---

## Deployment

### Backend (Render / Railway)

1. Push repo to GitHub
2. Create a new **Web Service** on [Render](https://render.com) or [Railway](https://railway.app)
3. Set root directory to `server`
4. Build command: `npm install && npm run build`
5. Start command: `node dist/index.js`
6. Add environment variables:
   - `MONGODB_URI` — your Atlas connection string
   - `CLIENT_ORIGIN` — your Vercel/Netlify frontend URL
   - `PORT` — usually auto-set by platform

### Frontend (Vercel / Netlify)

1. Create a new project on [Vercel](https://vercel.com) or [Netlify](https://netlify.com)
2. Set root directory to `client`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add environment variable:
   - `VITE_API_URL` — your Render/Railway backend URL + `/api`

---

## Interview Cheat Sheet

| Question | Answer |
|----------|--------|
| Why Zustand? | Minimal API, synchronous, no boilerplate, no Provider needed. Easy to test and explain. |
| How does Konva stay in sync with React state? | Shapes are fully controlled components — their props come from the store. Any store mutation triggers a re-render which Konva picks up. |
| Why normalise scale on transformEnd? | Konva applies resize by scaling nodes, not changing width/height directly. If you save scaleX=2 instead of doubled width, the stored data is misleading and stacks on reload. |
| What's the single source of truth? | `elements[]` array in the Zustand store. The Properties Panel reads from it; Konva renders from it. No duplicate state anywhere. |
| How does the Properties Panel sync back? | Each input calls `store.updateElement(id, patch)`. Since Konva shapes are controlled, they re-render with the new value immediately. |
| How do you validate elements per-type server-side? | Zod `discriminatedUnion('type', [...])` — each union arm declares its own required/optional fields. The middleware runs `.safeParse()` and returns 400 with details on failure. |
| What happens if you open a saved canvas? | `loadCanvas(doc)` replaces the whole store state atomically — `elements`, `canvasId`, `canvasName`, `isDirty: false`. |
| How do you prevent saving invalid element data? | The `validate` middleware wraps every route. For PUT, it validates both the `:id` param (ObjectId regex) and the request body (Zod). The controller only runs if both pass. |
| Why nanoid for element IDs, not Mongo ObjectId? | Elements are sub-documents, not top-level collections. We need a stable ID before saving. nanoid is generated client-side, collision-resistant, and human-readable. |
| How would you add undo/redo? | Store a `history: CanvasElement[][]` stack. Push a snapshot before each mutation. Ctrl+Z calls `undo()` which pops from history and replaces `elements`. |
| How is z-order (layering) implemented? | Elements render in array order in Konva (`elements[0]` is bottom). Moving an element forward/backward simply swaps adjacent indices in the store array, preserving full undo/redo. |
| How does grid snapping work? | A pure function `snap(val, gridSize, enabled)` rounds coordinates/dimensions on `dragEnd` and `transformEnd`. A CSS radial-gradient renders the dot grid efficiently. |
| How does zoom and pan work? | The Konva `<Stage>` is controlled via `scaleX`/`scaleY` (zoom) and `x`/`y` (pan). Wheel events calculate pointer-relative zoom so zooming focuses naturally on the cursor. Space+drag pans the stage. |
| How does debounced auto-save work? | A `useEffect` watches `elements`, `canvasName`, and `isDirty`. When `canvasId` exists and the canvas is dirty, a 2.5s timer triggers `handleSave(silent=true)`, resetting on new input. |
