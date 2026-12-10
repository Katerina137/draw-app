// Line icons for the toolbar, drawn as inline SVG so they can be recoloured
// with CSS (white on the dark bar, blue when the tool is active).
var ICONS = (function () {
  function svg(body) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  return {
    freehand: svg('<path d="M4 20c1.5-.2 2.6-.9 3.4-1.7L19 6.7a2 2 0 0 0-2.8-2.8L4.6 15.6C3.8 16.4 3.9 18.6 4 20z"/><path d="M14.5 5.6l2.9 2.9"/>'),
    lineTo: svg('<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.6" fill="currentColor"/><circle cx="19" cy="5" r="1.6" fill="currentColor"/>'),
    shapeTool: svg('<rect x="3.5" y="3.5" width="8" height="8" rx="1"/><circle cx="16.5" cy="16.5" r="4"/><path d="M16.5 3.5l4 7h-8z"/>'),
    sprayCan: svg('<rect x="7" y="9" width="8" height="12" rx="2"/><path d="M9 9V6h4v3"/><path d="M13 6h2"/><circle cx="19" cy="4" r=".6" fill="currentColor"/><circle cx="20.5" cy="6.5" r=".6" fill="currentColor"/><circle cx="18" cy="7" r=".6" fill="currentColor"/><circle cx="21" cy="3" r=".6" fill="currentColor"/>'),
    mirrorDraw: svg('<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 6L4 12l5 6z"/><path d="M15 6l5 6-5 6z"/>'),
    stamp: svg('<path d="M9.5 4.5a2.5 2.5 0 0 1 5 0c0 1.6-1.2 2.4-1.2 4.5h-2.6c0-2.1-1.2-2.9-1.2-4.5z"/><path d="M5 12h14v3H5z"/><path d="M6 18h12"/>'),
    perspective: svg('<path d="M2 12h20"/><path d="M12 3L2 12l10 9"/><path d="M12 3l10 9-10 9"/><path d="M12 3v18"/>'),
    eraser: svg('<path d="M15.5 4.5l4 4L10 18H6l-2-2a1.4 1.4 0 0 1 0-2z"/><path d="M8.5 10.5l5 5"/><path d="M10 18h10"/>'),
    colorPicker: svg('<path d="M14.5 4.5l5 5"/><path d="M17 2.8a1.8 1.8 0 0 1 2.6 0l1.6 1.6a1.8 1.8 0 0 1 0 2.6L18.4 9.8l-4.2-4.2z"/><path d="M15.6 8.4L7 17l-3 1 1-3 8.6-8.6"/>'),
    undo: svg('<path d="M9 7L4.5 11.5 9 16"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2"/>'),
    redo: svg('<path d="M15 7l4.5 4.5L15 16"/><path d="M19 11.5h-9a5 5 0 0 0 0 10h2"/>')
  };
})();
