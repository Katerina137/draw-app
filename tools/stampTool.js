// Stamps: click to place a picture, or drag to paint a trail of them.
// A preview of the stamp follows the mouse.
function StampTool() {
  this.name = "stamp";
  this.label = "Stamp";
  this.icon = "assets/stamptool.png";

  this.size = 80;
  this.minSize = 16;
  this.maxSize = 400;
  this.opacity = 1;
  this.showOutline = false; // the stamp preview replaces the circle cursor

  this.choices = [
    ["heart", "assets/heartstamp.png"],
    ["star", "assets/starstamp.png"],
    ["butterfly", "assets/butterflystamp.png"],
    ["butterflies", "assets/manybutterfliesstamp.png"]
  ];
  this.stamps = {};
  this.currentStamp = "heart";

  var self = this;
  var last = null;

  this.choices.forEach(function (c) {
    self.stamps[c[0]] = loadImage(c[1]);
  });

  this.populateOptions = function () {
    var panel = document.querySelector(".options");
    var html = '<div class="segmented stamps" role="group" aria-label="Stamp">';
    this.choices.forEach(function (c) {
      html += '<button class="seg' + (c[0] === self.currentStamp ? ' on' : '') + '" data-stamp="' + c[0] + '" title="' + c[0] + '">' +
        '<img src="' + c[1] + '" alt="' + c[0] + '"></button>';
    });
    panel.innerHTML = html + '</div><span class="opt-hint">Click to stamp · drag for a trail</span>';
    panel.querySelectorAll('[data-stamp]').forEach(function (b) {
      b.addEventListener('click', function () {
        self.currentStamp = b.dataset.stamp;
        self.populateOptions();
      });
    });
  };

  this.place = function (x, y) {
    var img = this.stamps[this.currentStamp];
    if (!img || !img.width) return;
    // keep the picture's proportions; size is the longest side
    var s = this.size / Math.max(img.width, img.height);
    strokeLayer.push();
    strokeLayer.imageMode(CENTER);
    strokeLayer.image(img, x, y, img.width * s, img.height * s);
    strokeLayer.pop();
    strokeDirty = true;
    last = { x: x, y: y };
  };

  this.onMousePressed = function () { this.place(mouseX, mouseY); };

  // while dragging, add a stamp every time we've moved most of a stamp's width
  this.onMouseDragged = function () {
    if (last && Math.hypot(mouseX - last.x, mouseY - last.y) > this.size * 0.8) {
      this.place(mouseX, mouseY);
    }
  };

  this.onMouseReleased = function () { last = null; };
  this.onCancel = function () { last = null; };

  // faint preview under the mouse
  this.drawGuides = function (g) {
    if (!mouseOnCanvas || strokeActive) return;
    var img = this.stamps[this.currentStamp];
    if (!img || !img.width) return;
    var s = this.size / Math.max(img.width, img.height);
    g.push();
    g.imageMode(CENTER);
    g.drawingContext.globalAlpha = 0.45; // cheaper than tint() every frame
    g.image(img, mouseX, mouseY, img.width * s, img.height * s);
    g.drawingContext.globalAlpha = 1;
    g.pop();
  };
}
