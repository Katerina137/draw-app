// Perspective guide with drawing assist.
//
// The grid is drawn on its own canvas stacked above the drawing, so it is never
// part of the picture. SPACE shows or hides it from any tool, so you can keep it
// on while using the brush.
//
// With this tool selected:
//   - drag a vanishing point to change the perspective (up/down also moves
//     the horizon)
//   - switch between one-point and two-point perspective
//   - every line you draw snaps to the nearest guide direction: towards a
//     vanishing point, straight up and down, or (one-point only) flat across
function PerspectiveTool() {
  this.name = "perspective";
  this.label = "Perspective";
  this.icon = "assets/perspectivetool.png";
  this.shortcut = "p";

  this.size = 3;
  this.minSize = 1;
  this.maxSize = 40;
  this.opacity = 1;

  this.overlayVisible = false;
  this.mode = "two";        // "one" or "two" point perspective
  this.gridDivisions = 5;
  this.gridAlpha = 0.12;

  // Vanishing points are stored as fractions of the canvas so they stay in the
  // same place when the window is resized.
  var DEFAULTS = {
    two: [{ x: 0.025, y: 0.5 }, { x: 0.975, y: 0.5 }],
    one: [{ x: 0.5, y: 0.5 }]
  };
  this.vpFrac = {
    two: DEFAULTS.two.map(function (p) { return { x: p.x, y: p.y }; }),
    one: DEFAULTS.one.map(function (p) { return { x: p.x, y: p.y }; })
  };

  // pixel positions, worked out from the fractions in layout()
  this.vp = [];
  this.h = 0;
  this.topBase = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  this.botBase = [{ x: 0, y: 0 }, { x: 0, y: 0 }];

  this.overlayCanvas = null;
  this.ctx = null;

  var start = null;       // start of a line being drawn
  var dragging = -1;      // index of the vanishing point being dragged
  var hover = -1;         // index of the vanishing point under the mouse
  var HIT_RADIUS = 14;

  // ---- overlay canvas (stacked above the main canvas) ----
  var ensureOverlayCanvas = () => {
    if (this.overlayCanvas) return;
    var ov = document.createElement('canvas');
    ov.className = 'layer perspective-layer';
    ov.style.display = 'none';
    document.getElementById('stage').appendChild(ov);
    this.overlayCanvas = ov;
    this.ctx = ov.getContext('2d');
  };

  // handle HiDPI so lines look crisp
  var resizeOverlayCanvas = (w, h) => {
    var dpr = window.devicePixelRatio || 1;
    this.overlayCanvas.width = Math.floor(w * dpr);
    this.overlayCanvas.height = Math.floor(h * dpr);
    this.overlayCanvas.style.width = w + 'px';
    this.overlayCanvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // turn the stored fractions into pixel positions
  this.layout = () => {
    var w = width, h = height;
    var sidePad = Math.round(w * 0.02);
    this.topBase[0] = { x: sidePad, y: 2 };
    this.topBase[1] = { x: w - sidePad, y: 2 };
    this.botBase[0] = { x: sidePad, y: h - 2 };
    this.botBase[1] = { x: w - sidePad, y: h - 2 };
    this.vp = this.vpFrac[this.mode].map(function (p) { return { x: p.x * w, y: p.y * h }; });
    this.h = this.vp[0].y;
  };

  this.onResize = (w, h) => {
    ensureOverlayCanvas();
    resizeOverlayCanvas(w, h);
    this.redrawOverlay();
  };

  // ---- small drawing helpers for the 2D context ----
  var setStroke = (rgba, w) => {
    this.ctx.strokeStyle = rgba;
    this.ctx.lineWidth = w || 1;
  };
  var line2d = (x1, y1, x2, y2) => {
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
  };
  var circle2d = (cx, cy, r) => {
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, r, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
  };

  // two-point: lines fanning out from evenly spaced points on A–B to both
  // vanishing points
  var drawFan = (A, B, vpL, vpR) => {
    var dx = B.x - A.x, dy = B.y - A.y;
    var seg = Math.hypot(dx, dy);
    if (seg <= 0.0001) return;
    var ux = dx / seg, uy = dy / seg;
    var step = seg / this.gridDivisions;
    var ext = this.gridDivisions * 3;

    setStroke('rgba(140,31,142,' + this.gridAlpha + ')', 1);
    for (var i = -ext; i <= ext; i++) {
      var px = A.x + ux * step * i;
      var py = A.y + uy * step * i;
      line2d(px, py, vpL.x, vpL.y);
      line2d(px, py, vpR.x, vpR.y);
    }
  };

  // one-point: lines from points spaced around the canvas edge into the
  // single vanishing point, plus a few horizontals and verticals
  var drawRadial = (vp, w, h) => {
    var n = this.gridDivisions * 4;
    setStroke('rgba(140,31,142,' + this.gridAlpha * 1.4 + ')', 1);
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      line2d(t * w, 0, vp.x, vp.y);
      line2d(t * w, h, vp.x, vp.y);
      line2d(0, t * h, vp.x, vp.y);
      line2d(w, t * h, vp.x, vp.y);
    }
    // receding "floor" lines: closer together near the horizon
    setStroke('rgba(140,31,142,' + this.gridAlpha + ')', 1);
    for (var k = 1; k <= this.gridDivisions * 2; k++) {
      var f = Math.pow(k / (this.gridDivisions * 2), 2);
      line2d(0, vp.y + (h - vp.y) * f, w, vp.y + (h - vp.y) * f);
      line2d(0, vp.y - vp.y * f, w, vp.y - vp.y * f);
    }
  };

  this.redrawOverlay = () => {
    if (!this.overlayCanvas) return;
    var w = parseInt(this.overlayCanvas.style.width, 10);
    var h = parseInt(this.overlayCanvas.style.height, 10);
    this.ctx.clearRect(0, 0, w, h);
    this.overlayCanvas.style.display = this.overlayVisible ? 'block' : 'none';
    if (!this.overlayVisible) return;

    this.layout();

    if (this.mode === "two") {
      drawFan(this.topBase[0], this.topBase[1], this.vp[0], this.vp[1]);
      drawFan(this.botBase[0], this.botBase[1], this.vp[0], this.vp[1]);
    } else {
      drawRadial(this.vp[0], w, h);
    }

    // horizon through the vanishing point(s)
    setStroke('rgba(123,27,125,0.8)', 1.25);
    if (this.mode === "two") {
      // extend the line through both points across the whole canvas
      var a = this.vp[0], b = this.vp[1];
      var slope = (b.x - a.x) === 0 ? 0 : (b.y - a.y) / (b.x - a.x);
      line2d(0, a.y - slope * a.x, w, a.y + slope * (w - a.x));
    } else {
      line2d(0, this.vp[0].y, w, this.vp[0].y);
    }

    // the vanishing points themselves (bigger when you can grab them)
    for (var i = 0; i < this.vp.length; i++) {
      var active = (i === hover || i === dragging) && toolbox.selectedTool === this;
      this.ctx.fillStyle = 'rgba(140,31,142,0.95)';
      setStroke('rgba(255,255,255,0.95)', 2);
      circle2d(this.vp[i].x, this.vp[i].y, active ? 9 : 6);
      if (active) {
        setStroke('rgba(140,31,142,0.35)', 6);
        this.ctx.beginPath();
        this.ctx.arc(this.vp[i].x, this.vp[i].y, 15, 0, Math.PI * 2);
        this.ctx.stroke();
      }
    }
  };

  this.toggleGrid = function (force) {
    ensureOverlayCanvas();
    if (!this.overlayCanvas.style.width) this.onResize(width, height);
    this.overlayVisible = force === undefined ? !this.overlayVisible : force;
    this.redrawOverlay();
    if (toolbox.selectedTool === this) this.populateOptions();
    showToast(this.overlayVisible ? 'Perspective grid on' : 'Perspective grid off');
  };

  // ---- tool behaviour ----
  this.onSelect = function () {
    ensureOverlayCanvas();
    if (!this.overlayCanvas.style.width) this.onResize(width, height);
    if (!this.overlayVisible) this.overlayVisible = true;
    this.redrawOverlay();
  };

  this.onDeselect = function () {
    hover = -1;
    dragging = -1;
    mainCanvas.elt.style.cursor = '';
    this.redrawOverlay();
  };

  this.populateOptions = function () {
    var self = this;
    var panel = document.querySelector('.options');
    panel.innerHTML =
      '<div class="segmented" role="group" aria-label="Perspective type">' +
      '<button class="seg' + (this.mode === 'one' ? ' on' : '') + '" data-mode="one">1-point</button>' +
      '<button class="seg' + (this.mode === 'two' ? ' on' : '') + '" data-mode="two">2-point</button>' +
      '</div>' +
      '<button class="pill' + (this.overlayVisible ? ' on' : '') + '" id="gridToggle">Grid ' + (this.overlayVisible ? 'on' : 'off') + '</button>' +
      '<span class="opt-label">Density</span>' +
      '<input type="range" id="gridDensity" class="opt-range" min="2" max="14" value="' + this.gridDivisions + '">' +
      '<button class="pill" id="gridReset">Reset</button>' +
      '<span class="opt-hint">Drag a point to change the perspective</span>';

    panel.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        self.mode = b.dataset.mode;
        self.overlayVisible = true;
        self.redrawOverlay();
        self.populateOptions();
      });
    });
    document.getElementById('gridToggle').addEventListener('click', function () { self.toggleGrid(); });
    document.getElementById('gridDensity').addEventListener('input', function (e) {
      self.gridDivisions = parseInt(e.target.value, 10);
      self.redrawOverlay();
    });
    document.getElementById('gridReset').addEventListener('click', function () {
      self.vpFrac[self.mode] = DEFAULTS[self.mode].map(function (p) { return { x: p.x, y: p.y }; });
      self.redrawOverlay();
    });
  };

  // which vanishing point (if any) is under the mouse
  var hitTest = () => {
    if (!this.overlayVisible) return -1;
    for (var i = 0; i < this.vp.length; i++) {
      if (Math.hypot(mouseX - this.vp[i].x, mouseY - this.vp[i].y) <= HIT_RADIUS) return i;
    }
    return -1;
  };

  // Pick the guide direction closest to the drag and project the mouse onto it.
  this.snappedEnd = function () {
    var dx = mouseX - start.x, dy = mouseY - start.y;
    var len = Math.hypot(dx, dy);
    if (len < 1) return { x: start.x, y: start.y };
    var dirs = [{ x: 0, y: 1 }]; // vertical
    if (this.mode === "one") dirs.push({ x: 1, y: 0 }); // horizontal
    for (var i = 0; i < this.vp.length; i++) {
      var vx = this.vp[i].x - start.x, vy = this.vp[i].y - start.y;
      var vl = Math.hypot(vx, vy);
      if (vl > 1) dirs.push({ x: vx / vl, y: vy / vl });
    }
    var best = null, bestDot = -1;
    dirs.forEach(function (d) {
      var dot = Math.abs((dx * d.x + dy * d.y) / len);
      if (dot > bestDot) { bestDot = dot; best = d; }
    });
    var t = dx * best.x + dy * best.y;
    return { x: start.x + best.x * t, y: start.y + best.y * t };
  };

  this.onMousePressed = function () {
    this.layout();
    dragging = hitTest();
    if (dragging === -1) start = { x: mouseX, y: mouseY };
    else mainCanvas.elt.style.cursor = 'grabbing';
  };

  this.onMouseDragged = function () {
    if (dragging !== -1) {
      // keep the point on the canvas
      var fx = constrain(mouseX, 0, width) / width;
      var fy = constrain(mouseY, 0, height) / height;
      var pts = this.vpFrac[this.mode];
      pts[dragging].x = fx;
      // both points share one horizon, so moving one up or down moves both
      for (var i = 0; i < pts.length; i++) pts[i].y = fy;
      this.redrawOverlay();
      return;
    }
    if (!start) return;
    strokeLayer.clear();
    drawSmoothPath(strokeLayer, [start, this.snappedEnd()], this.size, selectedColour);
    strokeDirty = true;
  };

  this.onMouseReleased = function () {
    if (dragging !== -1) mainCanvas.elt.style.cursor = 'grab';
    start = null;
    dragging = -1;
  };

  this.onCancel = function () {
    start = null;
    dragging = -1;
  };

  // Show a "grab" cursor and highlight a vanishing point when hovering it.
  this.draw = function () {
    if (strokeActive) return;
    var h = mouseOnCanvas ? hitTest() : -1;
    if (h !== hover) {
      hover = h;
      mainCanvas.elt.style.cursor = h === -1 ? '' : 'grab';
      this.redrawOverlay();
    }
  };

  // no brush outline while hovering a point
  this.outlineSize = function () { return hover === -1 ? this.size : 0; };
}
