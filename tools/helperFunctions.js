// Undo/redo history, clearing, importing and exporting.
//
// How undo works: `states` holds snapshots of the canvas and `index` points at
// the one currently on screen. Every finished action pushes a new snapshot.
// Undo moves the index back and redraws that snapshot; redo moves it forward.
// Starting a new action after undoing throws away the "future" snapshots.
function HelperFunctions() {
  var self = this;
  var MAX_STATES = 30; // each snapshot is a full-resolution image, so cap memory use

  this.states = [];
  this.index = -1;

  var undoBtn = document.getElementById('undoButton');
  var redoBtn = document.getElementById('redoButton');

  // Save what's on the canvas right now as a new history step.
  this.pushState = function () {
    this.states = this.states.slice(0, this.index + 1); // drop any redo states
    this.states.push(get());
    if (this.states.length > MAX_STATES) this.states.shift();
    this.index = this.states.length - 1;
    this.updateButtons();
  };

  // Redraw a snapshot. Paint white first so nothing from the current drawing
  // shows through, and reset imageMode in case a tool changed it.
  this.restore = function (snapshot) {
    push();
    imageMode(CORNER);
    background(255);
    image(snapshot, 0, 0);
    pop();
  };

  this.undo = function () {
    cancelActiveStroke();
    if (this.index <= 0) return;
    this.index--;
    this.restore(this.states[this.index]);
    this.updateButtons();
  };

  this.redo = function () {
    cancelActiveStroke();
    if (this.index >= this.states.length - 1) return;
    this.index++;
    this.restore(this.states[this.index]);
    this.updateButtons();
  };

  this.updateButtons = function () {
    if (undoBtn) undoBtn.disabled = this.index <= 0;
    if (redoBtn) redoBtn.disabled = this.index >= this.states.length - 1;
  };

  this.clearCanvas = function () {
    cancelActiveStroke();
    background(255);
    this.pushState();
    showToast('Canvas cleared · ⌘Z to undo');
  };

  this.saveImage = function () {
    var format = document.getElementById('exportFormat').value || 'png';
    saveCanvas('my_drawing', format === 'jpeg' ? 'jpg' : 'png');
  };

  // Place an image in the middle of the canvas, scaled to fit without
  // stretching (like Procreate's "Insert a photo").
  this.insertImageFile = function (file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      showToast('That file isn’t an image');
      return;
    }
    var url = URL.createObjectURL(file);
    loadImage(url, function (img) {
      var scale = Math.min(width / img.width, height / img.height, 1) * 0.9;
      var w = img.width * scale;
      var h = img.height * scale;
      push();
      imageMode(CENTER);
      image(img, width / 2, height / 2, w, h);
      pop();
      self.pushState();
      URL.revokeObjectURL(url);
      showToast('Photo inserted');
    }, function () {
      showToast('Couldn’t load that image');
    });
  };

  // ---- wire up the buttons ----
  undoBtn.innerHTML = ICONS.undo;
  redoBtn.innerHTML = ICONS.redo;
  undoBtn.addEventListener('click', function () { self.undo(); });
  redoBtn.addEventListener('click', function () { self.redo(); });

  document.getElementById('clearButton').addEventListener('click', function () {
    closePopovers();
    self.clearCanvas();
  });
  document.getElementById('saveImageButton').addEventListener('click', function () {
    closePopovers();
    self.saveImage();
  });

  var input = document.getElementById('importImageInput');
  input.addEventListener('change', function (e) {
    closePopovers();
    self.insertImageFile(e.target.files[0]);
    input.value = ''; // allow picking the same file again
  });

  // Drag a photo from Finder onto the canvas, or paste one.
  var content = document.getElementById('content');
  content.addEventListener('dragover', function (e) { e.preventDefault(); });
  content.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer.files.length) self.insertImageFile(e.dataTransfer.files[0]);
  });
  document.addEventListener('paste', function (e) {
    var items = (e.clipboardData && e.clipboardData.files) || [];
    if (items.length) self.insertImageFile(items[0]);
  });
}

// Small message at the bottom of the screen.
var toastTimer = null;
function showToast(message, duration) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    el.classList.remove('show');
    setTimeout(function () { el.hidden = true; }, 200);
  }, duration || 1800);
}
