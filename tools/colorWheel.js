// Colour wheel (iro.js) inside the colour popover in the top-right corner.
var iroColorPicker = null;

function setupColorWheel() {
  iroColorPicker = new iro.ColorPicker("#colorWheelContainer", {
    width: 220,
    color: selectedColour,
    borderWidth: 2,
    borderColor: "#eadff6",
    layout: [
      { component: iro.ui.Wheel },
      { component: iro.ui.Slider, options: { sliderType: "value" } }
    ]
  });

  iroColorPicker.on("color:change", function (color) {
    setSelectedColour(color.hexString, 'wheel');
  });
}
