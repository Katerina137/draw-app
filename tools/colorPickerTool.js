// Eyedropper: click anywhere on the drawing to pick up that colour, then it
// switches back to the tool you were using (like Procreate's eyedropper).
function ColorPickerTool() {
  this.name = "colorPicker";
  this.label = "Eyedropper";
  this.icon = "assets/colorwheel.png";
  this.shortcut = "i";
  this.hidden = true;          // it lives in the side bar, not the top bar
  this.commitsStroke = false;  // never draws anything

  this.populateOptions = function () {
    document.querySelector(".options").innerHTML =
      '<span class="opt-hint">Click the canvas to pick a colour</span>';
  };

  this.sample = function () {
    var c = get(constrain(Math.round(mouseX), 0, width - 1), constrain(Math.round(mouseY), 0, height - 1));
    return '#' + [c[0], c[1], c[2]].map(function (v) {
      return ('0' + v.toString(16)).slice(-2);
    }).join('');
  };

  this.onMousePressed = function () { setSelectedColour(this.sample()); };
  this.onMouseDragged = function () { setSelectedColour(this.sample()); };
  this.onMouseReleased = function () { toolbox.selectPrevious(); };

  // magnifier ring showing the colour under the mouse
  this.drawGuides = function (g) {
    if (!mouseOnCanvas) return;
    var c = this.sample();
    g.push();
    g.noFill();
    g.strokeWeight(10);
    g.stroke(c);
    g.circle(mouseX, mouseY, 44);
    g.strokeWeight(1.5);
    g.stroke(255);
    g.circle(mouseX, mouseY, 55);
    g.stroke(0, 90);
    g.circle(mouseX, mouseY, 33);
    g.pop();
  };
}
