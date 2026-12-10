// Palette swatches inside the colour popover.
function ColourPalette() {
  var self = this;

  // the original DrawApp palette
  this.colours = ["black", "silver", "gray", "white", "maroon", "red",
    "purple", "orange", "pink", "fuchsia", "green", "lime",
    "olive", "yellow", "navy", "blue", "teal", "aqua"];

  var container = document.querySelector(".colourPalette");

  this.colours.forEach(function (c) {
    var swatch = document.createElement("button");
    swatch.className = "colourSwatches";
    swatch.style.background = c;
    swatch.dataset.colour = c;
    swatch.title = c;
    swatch.addEventListener("click", function () {
      setSelectedColour(c, 'palette');
      self.highlight(c);
    });
    container.appendChild(swatch);
  });

  // outline the swatch that matches the current colour (if any)
  this.highlight = function (c) {
    var swatches = container.querySelectorAll(".colourSwatches");
    for (var i = 0; i < swatches.length; i++) {
      swatches[i].classList.toggle("selected", toHex(swatches[i].dataset.colour) === toHex(c));
    }
  };
}
