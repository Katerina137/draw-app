// Eraser: works like the brush but paints the paper colour. The stroke is
// continuous (the old version stamped a circle each frame, which left gaps
// when you moved quickly).
function EraserTool() {
  FreehandTool.call(this); // reuse the brush's smoothing and stroke logic

  this.name = "eraser";
  this.label = "Eraser";
  this.icon = "assets/eraser.png";
  this.shortcut = "e";

  this.size = 30;
  this.minSize = 4;
  this.maxSize = 200;
  this.opacity = 1;
  this.streamline = 0.3;

  this.colour = function () { return "#ffffff"; };
  this.populateOptions = function () { };
}
