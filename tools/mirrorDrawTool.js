// Mirror drawing (Procreate calls this Symmetry). Draws your stroke and its
// reflection across the axis. The axis is drawn on the guide layer, so it never
// ends up in the drawing.
function MirrorDrawTool() {
  FreehandTool.call(this); // same smoothing as the brush

  this.name = "mirrorDraw";
  this.label = "Symmetry";
  this.icon = "assets/mirrorDraw.png";
  this.shortcut = "m";

  this.size = 6;
  this.axis = "vertical"; // "vertical", "horizontal" or "quadrant"

  this.populateOptions = function () {
    var self = this;
    var panel = document.querySelector(".options");
    var modes = [["vertical", "Vertical"], ["horizontal", "Horizontal"], ["quadrant", "Quadrant"]];
    var html = '<div class="segmented" role="group" aria-label="Symmetry axis">';
    modes.forEach(function (m) {
      html += '<button class="seg' + (m[0] === self.axis ? ' on' : '') + '" data-axis="' + m[0] + '">' + m[1] + '</button>';
    });
    panel.innerHTML = html + '</div><span class="opt-hint">Press X to switch</span>';
    panel.querySelectorAll('[data-axis]').forEach(function (b) {
      b.addEventListener('click', function () {
        self.axis = b.dataset.axis;
        self.populateOptions();
      });
    });
  };

  // X cycles the axis
  this.onKeyPressed = function (e) {
    if (e.key.toLowerCase() !== 'x') return false;
    var order = ["vertical", "horizontal", "quadrant"];
    this.axis = order[(order.indexOf(this.axis) + 1) % order.length];
    this.populateOptions();
    return true;
  };

  // all the copies of the stroke for the current axis setting
  this.reflections = function (pts) {
    var cx = width / 2, cy = height / 2;
    var flipX = pts.map(function (p) { return { x: 2 * cx - p.x, y: p.y }; });
    var flipY = pts.map(function (p) { return { x: p.x, y: 2 * cy - p.y }; });
    if (this.axis === "vertical") return [pts, flipX];
    if (this.axis === "horizontal") return [pts, flipY];
    var both = pts.map(function (p) { return { x: 2 * cx - p.x, y: 2 * cy - p.y }; });
    return [pts, flipX, flipY, both];
  };

  this.render = function () {
    var self = this;
    strokeLayer.clear();
    this.reflections(this.points).forEach(function (path) {
      drawSmoothPath(strokeLayer, path, self.size, selectedColour);
    });
    strokeDirty = true;
  };

  this.drawGuides = function (g) {
    g.push();
    g.stroke(140, 31, 142, 200); // plum, like the original axis
    g.strokeWeight(1.5);
    g.drawingContext.setLineDash([6, 6]);
    if (this.axis !== "horizontal") g.line(width / 2, 0, width / 2, height);
    if (this.axis !== "vertical") g.line(0, height / 2, width, height / 2);
    g.drawingContext.setLineDash([]);
    g.pop();
  };
}
