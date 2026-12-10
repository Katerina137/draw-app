// Global state shared by the tools
var toolbox = null;
var colourP = null;
var helpers = null;
var selectedColour = "#000000";

// Layers, from bottom to top:
//   main canvas  – the actual drawing
//   strokeLayer  – the stroke you're drawing right now. It's shown at the
//                  tool's opacity and merged into the main canvas when you let
//                  go, so a 40% stroke is evenly 40% (no dark overlaps).
//   guideLayer   – helpers that are never part of the drawing (brush outline,
//                  mirror axis, perspective snapping hint)
var mainCanvas = null;
var strokeLayer = null;
var guideLayer = null;

var strokeActive = false; // true between pressing on the canvas and letting go
var strokeDirty = false;  // true once the current stroke has drawn something
var mouseOnCanvas = false;

function stageSize() {
  var stage = document.getElementById('content');
  var style = getComputedStyle(stage);
  var w = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  var h = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  return { w: Math.max(200, Math.floor(w)), h: Math.max(200, Math.floor(h)) };
}

// Create an extra p5.Graphics layer and stack it on top of the main canvas.
function makeLayer(cls) {
  var g = createGraphics(width, height);
  g.elt.className = 'layer ' + cls;
  g.elt.style.display = 'block';
  document.getElementById('stage').appendChild(g.elt);
  return g;
}

function setup() {
  var size = stageSize();
  mainCanvas = createCanvas(size.w, size.h);
  mainCanvas.parent('stage');

  strokeLayer = makeLayer('stroke-layer');
  guideLayer = makeLayer('guide-layer');

  background(255);

  helpers = new HelperFunctions();
  helpers.pushState(); // the blank canvas is the first undo step

  colourP = new ColourPalette();
  setupColorWheel();

  toolbox = new Toolbox();
  toolbox.addTool(new FreehandTool());
  toolbox.addTool(new LineToTool());
  toolbox.addTool(new ShapeTool());
  toolbox.addTool(new SprayCanTool());
  toolbox.addTool(new MirrorDrawTool());
  toolbox.addTool(new StampTool());
  toolbox.addTool(new PerspectiveTool());
  toolbox.addTool(new EraserTool());
  toolbox.addTool(new ColorPickerTool());

  setupChrome();
  setupKeyboard();
  setupInstall();
}

// ---------------------------------------------------------------------------
// Strokes
// ---------------------------------------------------------------------------

// Merge the stroke layer into the drawing at the tool's opacity, then save an
// undo step.
function commitStroke() {
  var tool = toolbox.selectedTool;
  if (strokeDirty) {
    var alpha = tool && tool.opacity !== undefined ? tool.opacity : 1;
    push();
    imageMode(CORNER);
    drawingContext.globalAlpha = alpha;
    image(strokeLayer, 0, 0, width, height);
    drawingContext.globalAlpha = 1;
    pop();
    helpers.pushState();
  }
  strokeLayer.clear();
  strokeDirty = false;
}

// Throw away a stroke in progress (Escape, undo mid-stroke, switching tools).
function cancelActiveStroke() {
  if (!strokeActive && !strokeDirty) return;
  var tool = toolbox && toolbox.selectedTool;
  if (tool && typeof tool.onCancel === 'function') tool.onCancel();
  strokeActive = false;
  strokeDirty = false;
  if (strokeLayer) strokeLayer.clear();
}

// Only react to presses that start on the drawing itself. This stops clicks
// on dropdowns, sliders and buttons from drawing.
function mousePressed(event) {
  if (!event || event.target !== mainCanvas.elt) return;
  if (event.button !== undefined && event.button !== 0) return;
  closePopovers();
  var tool = toolbox.selectedTool;
  strokeActive = true;
  strokeDirty = false;
  strokeLayer.clear();
  strokeLayer.elt.style.opacity = tool.opacity !== undefined ? tool.opacity : 1;
  if (typeof tool.onMousePressed === 'function') tool.onMousePressed();
  return false;
}

function mouseDragged() {
  if (!strokeActive) return;
  var tool = toolbox.selectedTool;
  if (typeof tool.onMouseDragged === 'function') tool.onMouseDragged();
  return false;
}

function mouseReleased() {
  if (!strokeActive) return;
  strokeActive = false;
  var tool = toolbox.selectedTool;
  if (typeof tool.onMouseReleased === 'function') tool.onMouseReleased();
  if (tool.commitsStroke !== false) commitStroke();
}

function mouseWheel(event) {
  var tool = toolbox && toolbox.selectedTool;
  if (tool && typeof tool.onWheel === 'function') tool.onWheel(event.delta);
}

function draw() {
  var tool = toolbox && toolbox.selectedTool;
  if (!tool) return;

  if (typeof tool.draw === 'function') {
    try { tool.draw(); } catch (e) { console.error('tool.draw error:', e); }
  }

  // guides are redrawn from scratch every frame
  guideLayer.clear();
  if (typeof tool.drawGuides === 'function') tool.drawGuides(guideLayer);

  // brush outline, like Procreate's cursor
  if (mouseOnCanvas && tool.size !== undefined && tool.showOutline !== false) {
    var d = typeof tool.outlineSize === 'function' ? tool.outlineSize() : tool.size;
    if (d >= 4) {
      guideLayer.push();
      guideLayer.noFill();
      guideLayer.strokeWeight(1.5);
      guideLayer.stroke(255, 200);
      guideLayer.circle(mouseX, mouseY, d + 1);
      guideLayer.strokeWeight(0.75);
      guideLayer.stroke(0, 160);
      guideLayer.circle(mouseX, mouseY, d);
      guideLayer.pop();
    }
  }
}

// Resizing a p5 canvas wipes it, so copy the drawing first and put it back.
function windowResized() {
  cancelActiveStroke();
  var snapshot = get();
  var size = stageSize();
  resizeCanvas(size.w, size.h);
  background(255);
  image(snapshot, 0, 0);

  strokeLayer.remove();
  guideLayer.remove();
  strokeLayer = makeLayer('stroke-layer');
  guideLayer = makeLayer('guide-layer');

  for (var i = 0; i < toolbox.tools.length; i++) {
    var t = toolbox.tools[i];
    if (typeof t.onResize === 'function') t.onResize(size.w, size.h);
  }
}

// ---------------------------------------------------------------------------
// Popovers, colour button, eyedropper button
// ---------------------------------------------------------------------------

function closePopovers(except) {
  var pops = document.querySelectorAll('.popover');
  for (var i = 0; i < pops.length; i++) {
    if (pops[i] !== except) pops[i].hidden = true;
  }
}

function togglePopover(id) {
  var el = document.getElementById(id);
  var open = el.hidden;
  closePopovers(el);
  el.hidden = !open;
}

// keep the colour circle in the top bar showing the current colour
function setSelectedColour(c, source) {
  c = toHex(c);
  selectedColour = c;
  document.getElementById('colourButton').style.background = c;
  var hex = document.getElementById('colourHex');
  if (hex) hex.textContent = c.toUpperCase();
  if (source !== 'wheel' && typeof iroColorPicker !== 'undefined' && iroColorPicker) {
    iroColorPicker.color.set(c);
  }
  if (colourP && source !== 'palette') colourP.highlight(c);
}

// turn any CSS colour ("teal", "rgb(...)") into #rrggbb
function toHex(c) {
  var col = color(c);
  return '#' + [red(col), green(col), blue(col)].map(function (v) {
    return ('0' + Math.round(v).toString(16)).slice(-2);
  }).join('');
}

function setupChrome() {
  document.getElementById('actionsButton').addEventListener('click', function (e) {
    e.stopPropagation();
    togglePopover('actionsMenu');
  });
  document.getElementById('colourButton').addEventListener('click', function (e) {
    e.stopPropagation();
    togglePopover('colourPanel');
  });
  // clicks inside a popover shouldn't close it
  var pops = document.querySelectorAll('.popover');
  for (var i = 0; i < pops.length; i++) {
    pops[i].addEventListener('click', function (e) { e.stopPropagation(); });
  }
  document.addEventListener('click', function () { closePopovers(); });

  var eye = document.getElementById('eyedropperButton');
  eye.innerHTML = ICONS.colorPicker;
  eye.addEventListener('click', function () { toolbox.selectTool('colorPicker'); });

  mainCanvas.elt.addEventListener('mouseenter', function () { mouseOnCanvas = true; });
  mainCanvas.elt.addEventListener('mouseleave', function () { mouseOnCanvas = false; });
  mainCanvas.elt.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  setSelectedColour(selectedColour);

  // range inputs show their filled part with a CSS variable
  document.addEventListener('input', function (e) {
    if (e.target.type === 'range') updateRangeFill(e.target);
  });
  new MutationObserver(refreshRangeFills).observe(document.querySelector('.options'), { childList: true });
  refreshRangeFills();
}

function updateRangeFill(el) {
  var min = Number(el.min || 0), max = Number(el.max || 100);
  el.style.setProperty('--fill', ((el.value - min) / (max - min)) * 100 + '%');
}

function refreshRangeFills() {
  var ranges = document.querySelectorAll('input[type=range]');
  for (var i = 0; i < ranges.length; i++) updateRangeFill(ranges[i]);
}

// ---------------------------------------------------------------------------
// Keyboard shortcuts
// ---------------------------------------------------------------------------

function setupKeyboard() {
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' && e.target.type !== 'range') return;
    if (tag === 'textarea' || tag === 'select') return;

    var mod = e.metaKey || e.ctrlKey;
    var k = e.key.toLowerCase();

    if (mod && k === 'z') {
      e.preventDefault();
      if (e.shiftKey) helpers.redo(); else helpers.undo();
      return;
    }
    if (mod && k === 'y') { e.preventDefault(); helpers.redo(); return; }
    if (mod && k === 's') { e.preventDefault(); helpers.saveImage(); return; }
    if (mod && k === 'i') { e.preventDefault(); document.getElementById('importImageInput').click(); return; }
    if (mod) return;

    if (k === 'escape') { cancelActiveStroke(); closePopovers(); return; }
    if (k === '[') { toolbox.nudgeSize(-1); return; }
    if (k === ']') { toolbox.nudgeSize(1); return; }
    if (e.key === ' ') {
      e.preventDefault();
      toolbox.getTool('perspective').toggleGrid();
      return;
    }
    if (k === 'c') { togglePopover('colourPanel'); return; }

    // let the selected tool handle the key first (e.g. mirror axis)
    var t = toolbox.selectedTool;
    if (t && typeof t.onKeyPressed === 'function' && t.onKeyPressed(e)) {
      e.preventDefault();
      return;
    }
    toolbox.selectByShortcut(k);
  });
}

// ---------------------------------------------------------------------------
// Helpers the tools share
// ---------------------------------------------------------------------------

// Draw a smooth path through points on a layer, using quadratic curves through
// the midpoints so fast mouse movements don't look jagged.
function drawSmoothPath(g, pts, weight, colour) {
  if (pts.length === 0) return;
  var ctx = g.drawingContext;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = weight;
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, weight / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) / 2;
      var my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    var last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
  ctx.restore();
}

// Snap the end of a line to the nearest 15° angle (used while holding Shift).
function snapAngle(x0, y0, x1, y1) {
  var dx = x1 - x0, dy = y1 - y0;
  var len = Math.hypot(dx, dy);
  var step = Math.PI / 12;
  var a = Math.round(Math.atan2(dy, dx) / step) * step;
  return { x: x0 + Math.cos(a) * len, y: y0 + Math.sin(a) * len };
}

// ---------------------------------------------------------------------------
// Installable app
// ---------------------------------------------------------------------------

function setupInstall() {
  // the service worker caches the app so it opens offline
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function (e) {
      console.warn('Service worker not registered:', e);
    });
  }

  var btn = document.getElementById('installButton');
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return; // already running as an installed app

  // Chrome and Edge: offer their install prompt from the Actions menu
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    btn.hidden = false;
  });

  // Safari doesn't have an install prompt, so explain how instead
  var isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  if (isSafari) btn.hidden = false;

  btn.addEventListener('click', function () {
    closePopovers();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        btn.hidden = true;
      });
    } else if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && isSafari)) {
      showToast('Tap Share, then “Add to Home Screen”', 4000);
    } else {
      showToast('In Safari choose File → Add to Dock', 4000);
    }
  });

  window.addEventListener('appinstalled', function () {
    btn.hidden = true;
    showToast('Lilac & Line installed');
  });
}
