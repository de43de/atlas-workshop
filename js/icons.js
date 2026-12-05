/* Icon set — hand-drawn line icons for the atlas workspace. */
(function () {
  'use strict';

  const ICONS = {
    compass:
      '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4 13.9 10l6.7 2-6.7 2-1.9 6.6-1.9-6.6L3.4 12l6.7-2z"/>',
    undo:
      '<path d="M9 7H4v-4"/><path d="M4 7a8 8 0 1 1-1.2 8.3"/>',
    redo:
      '<path d="M15 7h5v-4"/><path d="M20 7a8 8 0 1 0 1.2 8.3"/>',
    'file-plus':
      '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M12 12v5M9.5 14.5h5"/>',
    upload:
      '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    download:
      '<path d="M12 4v12m0 0 4.5-4.5M12 16l-4.5-4.5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    save:
      '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3"/><path d="M8 21v-7h8v7"/>',
    image:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    help:
      '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 3.8 2.2c-.9.6-1.4 1.1-1.4 2.2"/><path d="M12 17.2h.01"/>',
    layers:
      '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    fit:
      '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
    crosshair:
      '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    grid:
      '<rect x="3.5" y="3.5" width="17" height="17" rx="1"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
    frame:
      '<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="6.3" y="6.3" width="11.4" height="11.4" rx=".5"/>',
    cursor:
      '<path d="m5.2 3.4 13.6 7.8-6.2 1.6-2.7 5.8z"/><path d="m12.9 13.1 4.7 4.7"/>',
    hand:
      '<path d="M8.2 11.5V5.8a1.5 1.5 0 0 1 3 0v4.9-6a1.5 1.5 0 0 1 3 0v6-4.5a1.5 1.5 0 0 1 3 0V13c0 4.4-2.5 7.5-6.5 7.5-2.6 0-4.2-1.2-5.4-3.3L3.7 14a1.6 1.6 0 0 1 2.7-1.7l1.8 2.1"/>',
    brush:
      '<path d="m14.8 4.2 5 5L9.5 19.5H4.5v-5z"/><path d="m12.4 6.6 5 5"/><path d="M4.5 19.5c2.4-.2 3.8-1 4.5-3.2"/>',
    eraser:
      '<path d="m8.3 4.4 11.3 11.3-4 4H7.8l-3.4-3.4a1.4 1.4 0 0 1 0-2z"/><path d="m7.3 16.8 4.4-4.4M13.5 21h7"/>',
    land:
      '<path d="M4.5 13.8 8 6.4l4.3 2.2 3.1-4.2 4.1 6.1-3.3 3.2-4.4-.7-2.1 4.6-4.2 2.2-1.5-3.4z"/><path d="m8 6.4-.3 5.6M15.4 4.4l-.4 6.1"/>',
    river:
      '<path d="M5.2 4.2c1.7 3.1 4 3.3 5.2 5.8 1.3 2.7-.7 4.6.6 6.5 1 1.5 3.1 1.4 4.3 3.3"/><path d="M13.8 4.2c-1.5 2.5-.4 4.2 1.5 5.8 2.2 1.8 2.6 4.4 1.2 7.8"/>',
    mountain:
      '<path d="m2.8 19 6.3-12 3.1 5.4 2.2-3.2L21.2 19z"/><path d="m7.4 10.9 2.2 1.5 2.1-1.1M13.6 12.9l2.3 1.2 2.3-1"/>',
    tree:
      '<path d="M12 3.2 7.4 10h2.1l-3.2 4.5h4.1L12 20l1.6-5.5h4.1L14.5 10h2.1z"/><path d="M12 16v5"/>',
    city:
      '<path d="M4 21V9l4-2v14M8 21V6l5-3v18M13 21V10l7 3v8"/><path d="M3 21h18M6 12h.01M6 15h.01M10.5 8h.01M10.5 11h.01M10.5 14h.01M16 15h.01M16 18h.01"/>',
    text:
      '<path d="M5 5h14M12 5v14M8.5 19h7"/><path d="m18.5 3.5.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z"/>',
    eye:
      '<path d="M2.7 12S6 5.8 12 5.8 21.3 12 21.3 12 18 18.2 12 18.2 2.7 12 2.7 12z"/><circle cx="12" cy="12" r="2.7"/>',
    'eye-off':
      '<path d="M3 3l18 18"/><path d="M10.6 6.1A10.8 10.8 0 0 1 12 6c6 0 9.3 6 9.3 6a17 17 0 0 1-2.7 3.4M6.6 6.8A17.3 17.3 0 0 0 2.7 12S6 18 12 18a10.5 10.5 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    lock:
      '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>',
    unlock:
      '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.4-2.1"/><path d="M12 14v3"/>',
    trash:
      '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 14h9l1-14"/><path d="M10 11v6M14 11v6"/>',
    copy:
      '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    'arrow-up': '<path d="M12 19V5m0 0-6 6m6-6 6 6"/>',
    'arrow-down': '<path d="M12 5v14m0 0 6-6m-6 6-6-6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    grip:
      '<circle cx="9" cy="6" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r=".9" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r=".9" fill="currentColor" stroke="none"/>',
    'map-pin':
      '<path d="M20 10c0 5.2-8 12-8 12S4 15.2 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.7"/>',
    sparkles:
      '<path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z"/><path d="m5 15 .6 1.8 1.9.7-1.9.6L5 20l-.6-1.9-1.9-.6 1.9-.7z"/>',
    palette:
      '<path d="M12 3a9 9 0 0 0 0 18h1.4a2.1 2.1 0 0 0 1.4-3.7 2.1 2.1 0 0 1 1.4-3.7H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3z"/><circle cx="7.8" cy="9.2" r=".9" fill="currentColor" stroke="none"/><circle cx="11.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/><circle cx="15.2" cy="7.6" r=".9" fill="currentColor" stroke="none"/><circle cx="7.4" cy="13.3" r=".9" fill="currentColor" stroke="none"/>',
    info:
      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    more:
      '<circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/>',
    anchor:
      '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M5 13H3c0 4 3.8 7 9 7s9-3 9-7h-2M8 12h8"/>'
  };

  function icon(name, size) {
    const content = ICONS[name] || ICONS.sparkles;
    const s = size || 18;
    return '<svg class="ui-icon" width="' + s + '" height="' + s +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + content + '</svg>';
  }

  function hydrate(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (node) {
      if (node.dataset.iconReady === '1') return;
      node.innerHTML = icon(node.dataset.icon, Number(node.dataset.iconSize) || 18);
      node.dataset.iconReady = '1';
    });
  }

  window.icon = icon;
  window.hydrateIcons = hydrate;
  document.addEventListener('DOMContentLoaded', function () { hydrate(document); });
})();
