# Lilac & Line 🎨

**[Try it live → lilacline.vercel.app](https://lilacline.vercel.app)**

![Lilac & Line](og-image.png)

A browser-based drawing application built with [p5.js](https://p5js.org/), featuring a rich set of creative tools, a colour palette, undo/redo history, and image import/export — all running entirely in the browser with no backend required.

---

## Features

A soft lilac-and-plum interface (with a nod to Procreate's layout): tools in the top right, brush size and opacity sliders floating on the left, and tool options in a pill under the top bar.

| Tool | Shortcut | Description |
|---|---|---|
| ✏️ **Brush** | B | Smooth freehand strokes with adjustable smoothing |
| 📏 **Line** | L | Click-and-drag straight lines, hold ⇧ to snap to 15° |
| 🔷 **Shape** | S | Rectangle, ellipse, triangle, right triangle; outline or fill; ⇧ for even sides, ⌥ to draw from the centre |
| 🌀 **Spray can** | | Spray with adjustable density |
| 🪞 **Symmetry** | M | Vertical, horizontal or quadrant mirror drawing (X switches) |
| 🖼️ **Stamp** | | Click to stamp, drag for a trail, with a live preview |
| 📐 **Perspective** | P | One- or two-point perspective grid with draggable vanishing points; lines snap to the guides |
| 🧹 **Eraser** | E | Continuous, smooth eraser |
| 💧 **Eyedropper** | I | Pick a colour from the canvas, then return to the previous tool |

**Plus:**
- Every tool remembers its own size and opacity. Strokes are drawn on a separate layer and merged when you let go, so semi-transparent strokes stay even.
- Colour wheel and palette in the colour circle (top right)
- Undo / redo (30 steps): ⌘Z / ⇧⌘Z
- Insert a photo (⌘I, drag and drop, or paste), scaled to fit without stretching
- Export as PNG or JPEG (⌘S)
- `[` and `]` change the brush size, Space toggles the perspective grid, Esc cancels a stroke

---

## Getting Started

Lilac & Line runs entirely in the browser — no build step or install needed.

1. Clone the repository:
   ```bash
   git clone https://github.com/Katerina137/draw-app.git
   cd draw-app
   ```

2. Serve the files with any local server. For example, with VS Code:
   - Install the **Live Server** extension
   - Right-click `index.html` → **Open with Live Server**

   Or via Python:
   ```bash
   python3 -m http.server 5500
   ```

3. Open `http://localhost:5500` in your browser.

> **Note:** Opening `index.html` directly as a `file://` URL may cause issues loading assets. Always use a local server.

---

## Install as an app

Lilac & Line is a Progressive Web App: once it's deployed, it can be installed and works offline.

- **Chrome / Edge (Mac or Windows):** Actions → Install app, or the install icon in the address bar
- **Safari (Mac):** File → Add to Dock
- **iPad / iPhone:** Share → Add to Home Screen

When you change the code, bump `VERSION` in `sw.js` and the `?v=` numbers in `index.html` so installed copies update.

---

## Project Structure

```
draw-app/
├── index.html              # App entry point and layout
├── sketch.js               # p5.js setup, layers, event routing, shortcuts
├── toolbox.js              # Tool registry, toolbar, size/opacity sliders
├── style.css               # All styling
├── manifest.json           # App name, colours and icons for installing
├── sw.js                   # Service worker: offline support
├── icons/                  # App icons
├── tools/
│   ├── helperFunctions.js  # Undo/redo history, clear, insert photo, export
│   ├── icons.js            # SVG toolbar icons
│   ├── freehandTool.js
│   ├── lineToTool.js
│   ├── shapeTool.js
│   ├── sprayCanTool.js
│   ├── mirrorDrawTool.js
│   ├── stampTool.js
│   ├── perspectiveTool.js
│   ├── eraserTool.js
│   ├── colorPickerTool.js  # eyedropper
│   ├── colourPalette.js
│   └── colorWheel.js
├── assets/                 # Stamp images and original tool icons
└── lib/                    # p5.js and iro.js
```

---

## Adding Your Own Tool

Each tool is a constructor function exposing a standard interface:

```js
function MyTool() {
  this.name = "myTool";
  this.icon = "assets/myTool.png";

  this.size = 10; this.minSize = 1; this.maxSize = 50; // optional: enables the size slider
  this.opacity = 1;                                     // optional: enables the opacity slider

  this.onMousePressed = function () { /* start drawing on strokeLayer */ };
  this.onMouseDragged = function () { /* keep drawing; set strokeDirty = true */ };
  this.onMouseReleased = function () { /* the stroke layer is merged and an undo step saved */ };
  this.populateOptions = function () { /* fill the options pill */ };
  this.drawGuides = function (g) { /* optional helpers that aren't part of the drawing */ };
}
```

Register it in `sketch.js`:
```js
toolbox.addTool(new MyTool());
```

---

## Built With

- [p5.js](https://p5js.org/) — creative coding library for canvas drawing
- [iro.js](https://iro.js.org/) — colour wheel component

---

## Author

Katerina — [@Katerina137](https://github.com/Katerina137)
