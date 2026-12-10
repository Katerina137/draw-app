// Spray can: scatters dots inside a circle while the mouse is held down.
// Size = spray radius. Dots cluster towards the middle like a real can.
function SprayCanTool() {
  this.name = "sprayCan";
  this.label = "Spray can";
  this.icon = "assets/stamptool.png"; // the old sprayCan.png never existed; the toolbar uses ICONS.sprayCan

  this.size = 40;       // diameter of the spray
  this.minSize = 8;
  this.maxSize = 200;
  this.opacity = 1;
  this.density = 0.5;   // 0–1

  this.populateOptions = function () {
    var self = this;
    document.querySelector(".options").innerHTML =
      '<span class="opt-label">Density</span>' +
      '<input type="range" id="sprayDensity" class="opt-range" min="5" max="100" value="' + Math.round(this.density * 100) + '">';
    document.getElementById("sprayDensity").addEventListener("input", function (e) {
      self.density = e.target.value / 100;
    });
  };

  // called every frame by sketch.js
  this.draw = function () {
    if (!strokeActive) return;
    var r = this.size / 2;
    // more dots for bigger sprays so the coverage looks the same
    var count = Math.ceil(this.density * r * 1.2);
    var ctx = strokeLayer.drawingContext;
    ctx.save();
    ctx.fillStyle = selectedColour;
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var dist = r * Math.pow(Math.random(), 0.8);
      var dot = 0.6 + Math.random() * 0.9;
      ctx.fillRect(mouseX + Math.cos(angle) * dist, mouseY + Math.sin(angle) * dist, dot, dot);
    }
    ctx.restore();
    strokeDirty = true;
  };
}
