// Container for the tools: renders their buttons in the top bar, keeps track of
// the selected tool and keeps the size / opacity sliders in sync with it.
//
// A tool is a constructor that sets at least `name` and `icon`. Optional:
//   label                 tooltip text
//   shortcut              single key that selects the tool
//   size, minSize, maxSize   brush size (enables the size slider)
//   opacity               0–1 (enables the opacity slider)
//   onSelect / onDeselect / populateOptions
//   onMousePressed / onMouseDragged / onMouseReleased / onCancel
//   draw()                called every frame
//   drawGuides(g)         draw helpers (axis lines, previews) on the guide layer
function Toolbox() {
  var self = this;

  this.tools = [];
  this.selectedTool = null;
  this.previousTool = null;

  var sizeSlider = document.getElementById('sizeSlider');
  var opacitySlider = document.getElementById('opacitySlider');
  var bubble = document.getElementById('sliderBubble');
  var bubbleTimer = null;

  // ---- size slider uses a curve so small sizes get more of the slider ----
  function sizeFromSlider(tool, v) {
    var t = Math.pow(v / 100, 2);
    return Math.round(tool.minSize + (tool.maxSize - tool.minSize) * t);
  }
  function sliderFromSize(tool) {
    var t = (tool.size - tool.minSize) / (tool.maxSize - tool.minSize);
    return Math.round(Math.sqrt(Math.max(0, Math.min(1, t))) * 100);
  }

  function showBubble(text, slider) {
    var r = slider.parentElement.getBoundingClientRect();
    bubble.textContent = text;
    bubble.style.top = (r.top + r.height / 2 - 16) + 'px';
    bubble.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.hidden = true; }, 900);
  }

  sizeSlider.addEventListener('input', function () {
    var t = self.selectedTool;
    if (!t || t.size === undefined) return;
    t.size = sizeFromSlider(t, sizeSlider.value);
    showBubble(t.size + ' px', sizeSlider);
  });

  opacitySlider.addEventListener('input', function () {
    var t = self.selectedTool;
    if (!t || t.opacity === undefined) return;
    t.opacity = opacitySlider.value / 100;
    showBubble(opacitySlider.value + '%', opacitySlider);
  });

  // Called by the [ and ] keys.
  this.nudgeSize = function (direction) {
    var t = this.selectedTool;
    if (!t || t.size === undefined) return;
    var v = Math.max(0, Math.min(100, Number(sizeSlider.value) + direction * 5));
    sizeSlider.value = v;
    updateRangeFill(sizeSlider);
    t.size = sizeFromSlider(t, v);
    showBubble(t.size + ' px', sizeSlider);
  };

  this.syncSliders = function () {
    var t = this.selectedTool;
    var hasSize = t && t.size !== undefined;
    var hasOpacity = t && t.opacity !== undefined;
    sizeSlider.disabled = !hasSize;
    opacitySlider.disabled = !hasOpacity;
    if (hasSize) sizeSlider.value = sliderFromSize(t);
    if (hasOpacity) opacitySlider.value = Math.round(t.opacity * 100);
    if (typeof refreshRangeFills === 'function') refreshRangeFills();
  };

  // ---- toolbar buttons ----
  var addToolButton = function (tool) {
    var btn = document.createElement('button');
    btn.className = 'sideBarItem';
    btn.id = tool.name + 'sideBarItem';
    btn.title = (tool.label || tool.name) + (tool.shortcut ? '  (' + tool.shortcut.toUpperCase() + ')' : '');
    btn.setAttribute('aria-label', tool.label || tool.name);
    // prefer the line icon; fall back to the tool's PNG
    btn.innerHTML = ICONS[tool.name] || "<img src='" + tool.icon + "' alt=''>";
    btn.addEventListener('click', function () {
      closePopovers();
      self.selectTool(tool.name);
    });
    document.getElementById('sidebar').appendChild(btn);
  };

  this.addTool = function (tool) {
    if (!tool.hasOwnProperty('icon') || !tool.hasOwnProperty('name')) {
      alert('make sure your tool has both a name and an icon');
      return;
    }
    this.tools.push(tool);
    if (!tool.hidden) addToolButton(tool);
    if (this.selectedTool == null) this.selectTool(tool.name);
  };

  this.getTool = function (name) {
    for (var i = 0; i < this.tools.length; i++) {
      if (this.tools[i].name === name) return this.tools[i];
    }
    return null;
  };

  this.selectTool = function (toolName) {
    var tool = this.getTool(toolName);
    if (!tool) { console.warn('Tool not found:', toolName); return; }
    if (tool === this.selectedTool) return;

    cancelActiveStroke();

    // 1) let the old tool clean up
    var old = this.selectedTool;
    if (old) {
      try {
        if (typeof old.onDeselect === 'function') old.onDeselect();
        else if (typeof old.unselectTool === 'function') old.unselectTool();
      } catch (e) { console.error('onDeselect error:', e); }
    }
    this.previousTool = old;
    this.selectedTool = tool;

    // 2) highlight the active button
    var items = document.querySelectorAll('.sideBarItem');
    for (var i = 0; i < items.length; i++) items[i].classList.remove('active');
    var btn = document.getElementById(tool.name + 'sideBarItem');
    if (btn) btn.classList.add('active');
    document.getElementById('eyedropperButton').classList.toggle('active', tool.name === 'colorPicker');

    // 3) empty the options bar, then let the new tool fill it
    var panel = document.querySelector('.options');
    panel.innerHTML = '';
    try {
      if (typeof tool.onSelect === 'function') tool.onSelect();
      if (typeof tool.populateOptions === 'function') tool.populateOptions();
    } catch (e) { console.error('onSelect/populateOptions error:', e); }
    panel.classList.toggle('empty', panel.innerHTML.trim() === '');

    this.syncSliders();
  };

  this.selectByShortcut = function (key) {
    for (var i = 0; i < this.tools.length; i++) {
      if (this.tools[i].shortcut === key) { this.selectTool(this.tools[i].name); return true; }
    }
    return false;
  };

  // go back to whatever was selected before (used by the eyedropper)
  this.selectPrevious = function () {
    if (this.previousTool) this.selectTool(this.previousTool.name);
  };
}
