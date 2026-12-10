// Freehand brush with StreamLine-style smoothing: the pen follows the mouse
// with a little lag, which irons out wobbles. The whole stroke is redrawn on
// the stroke layer each time it grows, so it stays smooth and evenly opaque.
function FreehandTool() {
  this.name = "freehand";
  this.label = "Brush";
  this.icon = "assets/freehand.png";
  this.shortcut = "b";

  this.size = 6;
  this.minSize = 1;
  this.maxSize = 80;
  this.opacity = 1;
  this.streamline = 0.5; // 0 = raw mouse, 1 = very smooth

  this.points = [];
  var pen = null;

  this.populateOptions = function () {
    var self = this;
    var panel = document.querySelector(".options");
    panel.innerHTML =
      '<span class="opt-label">StreamLine</span>' +
      '<input type="range" id="streamline" class="opt-range" min="0" max="90" value="' + Math.round(this.streamline * 100) + '">';
    document.getElementById("streamline").addEventListener("input", function (e) {
      self.streamline = e.target.value / 100;
    });
  };

  this.colour = function () { return selectedColour; };

  this.onMousePressed = function () {
    pen = { x: mouseX, y: mouseY };
    this.points = [{ x: mouseX, y: mouseY }];
    this.render();
  };

  this.onMouseDragged = function () {
    if (!pen) return;
    // move the pen part of the way towards the mouse
    var follow = 1 - this.streamline * 0.9;
    pen.x += (mouseX - pen.x) * follow;
    pen.y += (mouseY - pen.y) * follow;
    var last = this.points[this.points.length - 1];
    if (Math.hypot(pen.x - last.x, pen.y - last.y) > 0.75) {
      this.points.push({ x: pen.x, y: pen.y });
      this.render();
    }
  };

  this.onMouseReleased = function () {
    if (!pen) return;
    // finish the stroke where the mouse actually is
    if (this.points.length > 1) this.points.push({ x: mouseX, y: mouseY });
    this.render();
    pen = null;
    this.points = [];
  };

  this.onCancel = function () {
    pen = null;
    this.points = [];
  };

  this.render = function () {
    strokeLayer.clear();
    drawSmoothPath(strokeLayer, this.points, this.size, this.colour());
    strokeDirty = true;
  };
}
