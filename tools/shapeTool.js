// Shapes: rectangle, ellipse, triangle, right triangle. Drag to size the shape.
// Hold Shift for a perfect square / circle / equal-sided triangle, hold Alt to
// draw from the centre. Shapes can be filled or outlined.
function ShapeTool() {
  this.name = "shapeTool";
  this.label = "Shape";
  this.icon = "assets/shapetool.png";
  this.shortcut = "s";

  this.size = 4;          // outline thickness
  this.minSize = 1;
  this.maxSize = 40;
  this.opacity = 1;
  this.shapeType = "rectangle";
  this.filled = false;

  var start = null;

  this.populateOptions = function () {
    var self = this;
    var panel = document.querySelector(".options");
    var shapes = [
      ["rectangle", '<rect x="4" y="6" width="16" height="12" rx="1"/>'],
      ["ellipse", '<ellipse cx="12" cy="12" rx="8" ry="6"/>'],
      ["triangle", '<path d="M12 5l8 14H4z"/>'],
      ["right triangle", '<path d="M5 5v14h14z"/>']
    ];
    var html = '<div class="segmented" role="group" aria-label="Shape">';
    shapes.forEach(function (s) {
      html += '<button class="seg' + (s[0] === self.shapeType ? ' on' : '') + '" data-shape="' + s[0] + '" title="' + s[0] + '">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">' + s[1] + '</svg></button>';
    });
    html += '</div><div class="segmented" role="group" aria-label="Style">' +
      '<button class="seg' + (!this.filled ? ' on' : '') + '" data-fill="0">Outline</button>' +
      '<button class="seg' + (this.filled ? ' on' : '') + '" data-fill="1">Fill</button></div>' +
      '<span class="opt-hint">⇧ even sides · ⌥ from centre</span>';
    panel.innerHTML = html;

    panel.querySelectorAll('[data-shape]').forEach(function (b) {
      b.addEventListener('click', function () {
        self.shapeType = b.dataset.shape;
        self.populateOptions();
      });
    });
    panel.querySelectorAll('[data-fill]').forEach(function (b) {
      b.addEventListener('click', function () {
        self.filled = b.dataset.fill === '1';
        self.populateOptions();
      });
    });
  };

  // When filled, the outline size doesn't matter, so hide the brush outline.
  this.outlineSize = function () { return this.filled ? 0 : this.size; };

  this.onMousePressed = function () {
    start = { x: mouseX, y: mouseY };
  };

  this.onMouseDragged = function () {
    if (start) this.render();
  };

  this.onMouseReleased = function () {
    if (start && (Math.abs(mouseX - start.x) > 2 || Math.abs(mouseY - start.y) > 2)) this.render();
    start = null;
  };

  this.onCancel = function () { start = null; };

  // Work out the shape's bounding box from the drag, applying Shift / Alt.
  this.bounds = function () {
    var dx = mouseX - start.x;
    var dy = mouseY - start.y;
    if (keyIsDown(SHIFT)) {
      var m = Math.max(Math.abs(dx), Math.abs(dy));
      dx = (dx < 0 ? -1 : 1) * m;
      dy = (dy < 0 ? -1 : 1) * m;
      if (this.shapeType === "triangle") dy = (dy < 0 ? -1 : 1) * m * Math.sqrt(3) / 2;
    }
    if (keyIsDown(ALT)) {
      return { x0: start.x - dx, y0: start.y - dy, x1: start.x + dx, y1: start.y + dy };
    }
    return { x0: start.x, y0: start.y, x1: start.x + dx, y1: start.y + dy };
  };

  this.render = function () {
    var b = this.bounds();
    var g = strokeLayer;
    g.clear();
    g.push();
    if (this.filled) {
      g.noStroke();
      g.fill(selectedColour);
    } else {
      g.noFill();
      g.stroke(selectedColour);
      g.strokeWeight(this.size);
      g.strokeJoin(ROUND);
    }
    this.drawShape(g, b.x0, b.y0, b.x1, b.y1);
    g.pop();
    strokeDirty = true;
  };

  this.drawShape = function (g, x0, y0, x1, y1) {
    if (this.shapeType === "rectangle") {
      g.rectMode(CORNERS);
      g.rect(x0, y0, x1, y1);
    } else if (this.shapeType === "ellipse") {
      g.ellipseMode(CORNERS);
      g.ellipse(x0, y0, x1, y1);
    } else if (this.shapeType === "triangle") {
      // point at the top of the drag box, flat base at the bottom
      g.triangle((x0 + x1) / 2, y0, x1, y1, x0, y1);
    } else if (this.shapeType === "right triangle") {
      g.triangle(x0, y0, x0, y1, x1, y1);
    }
  };
}
