// Straight line: press, drag, release. Hold Shift to snap to 15° angles.
// The preview lives on the stroke layer, so the drawing underneath is never
// touched until you let go.
function LineToTool() {
  this.name = "lineTo";
  this.label = "Line";
  this.icon = "assets/lineTo.png";
  this.shortcut = "l";

  this.size = 4;
  this.minSize = 1;
  this.maxSize = 60;
  this.opacity = 1;

  var start = null;

  this.populateOptions = function () {
    document.querySelector(".options").innerHTML =
      '<span class="opt-hint">Drag to draw a line · hold ⇧ to snap the angle</span>';
  };

  this.endPoint = function () {
    if (keyIsDown(SHIFT)) return snapAngle(start.x, start.y, mouseX, mouseY);
    return { x: mouseX, y: mouseY };
  };

  this.render = function () {
    var end = this.endPoint();
    strokeLayer.clear();
    drawSmoothPath(strokeLayer, [start, end], this.size, selectedColour);
    strokeDirty = true;
  };

  this.onMousePressed = function () {
    start = { x: mouseX, y: mouseY };
  };

  this.onMouseDragged = function () {
    if (start) this.render();
  };

  this.onMouseReleased = function () {
    // a click without a drag draws nothing
    if (start && Math.hypot(mouseX - start.x, mouseY - start.y) > 1) this.render();
    start = null;
  };

  this.onCancel = function () { start = null; };
}
