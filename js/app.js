/* ============================================================
   Atlas Studio
   A local-first, layer-based world map editor.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- constants ---------- */
  const W = 2400;
  const H = 1500;
  const STORAGE_KEY = 'atlas-workshop.autosave.v1';
  const MAX_HISTORY = 60;

  const THEMES = {
    moss: {
      name: '冷灰',
      ocean: ['#dde7eb', '#c7d5dc', '#a9bdc7'],
      washLight: '#edf2f4',
      washWarm: '#d1dadd',
      ink: '#3c4f59',
      grain: '#6d7f88'
    },
    parchment: {
      name: '浅白',
      ocean: ['#eef1f2', '#dfe6e9', '#c6d3d8'],
      washLight: '#f5f7f7',
      washWarm: '#d9e1e4',
      ink: '#4a5a61',
      grain: '#7e8d93'
    },
    mist: {
      name: '海蓝',
      ocean: ['#d1e5eb', '#b3d2dc', '#8db7c4'],
      washLight: '#eaf2f4',
      washWarm: '#c3d9df',
      ink: '#314b57',
      grain: '#5f7f8e'
    }
  };

  const FONT_STACKS = {
    sans: '"Segoe UI", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif',
    serif: 'Georgia, "Times New Roman", "Songti SC", "SimSun", serif',
    mono: '"Cascadia Mono", "SFMono-Regular", Consolas, monospace',
    kai: '"STKaiti", "KaiTi", "Kaiti SC", "Songti SC", serif'
  };

  const FONT_OPTIONS = [
    { value: 'sans', label: '无衬线' },
    { value: 'serif', label: '衬线' },
    { value: 'mono', label: '等宽' }
  ];

  const BLEND_OPTIONS = [
    { value: 'normal', label: '正常' },
    { value: 'multiply', label: '正片叠底' },
    { value: 'screen', label: '滤色' },
    { value: 'overlay', label: '叠加' },
    { value: 'soft-light', label: '柔光' },
    { value: 'color-burn', label: '颜色加深' }
  ];

  const TOOL_GROUPS = [
    ['select', 'hand'],
    ['brush', 'eraser'],
    ['shape', 'river'],
    ['mountain', 'forest', 'city', 'text']
  ];

  const TOOL_DEFS = {
    select: { name: '选择', icon: 'cursor', shortcut: 'V', sub: '对象与笔迹' },
    hand: { name: '移动', icon: 'hand', shortcut: 'H', sub: '平移画布' },
    brush: { name: '笔刷', icon: 'brush', shortcut: 'B', sub: '地表与肌理' },
    eraser: { name: '橡皮', icon: 'eraser', shortcut: 'E', sub: '擦除当前图层' },
    shape: { name: '地块', icon: 'land', shortcut: 'G', sub: '陆块与湖泊' },
    river: { name: '河流', icon: 'river', shortcut: 'R', sub: '源头流向海洋' },
    mountain: { name: '山脉', icon: 'mountain', shortcut: 'M', sub: '山脊与峰峦' },
    forest: { name: '森林', icon: 'tree', shortcut: 'F', sub: '林海与树丛' },
    city: { name: '城邦', icon: 'city', shortcut: 'C', sub: '城邦与港口' },
    text: { name: '标注', icon: 'text', shortcut: 'T', sub: '地名与注释' }
  };

  const LAYER_PRESETS = [
    { key: 'terrain', name: '陆块与山脉', label: '地形图层', icon: 'mountain', desc: '海岸、山川与地貌', blend: 'normal' },
    { key: 'vegetation', name: '森林与植被', label: '植被图层', icon: 'tree', desc: '林海、草原与绿意', blend: 'normal' },
    { key: 'water', name: '河湖与水系', label: '水系图层', icon: 'river', desc: '河流、湖泊与海流', blend: 'normal' },
    { key: 'human', name: '城邦与航路', label: '人文图层', icon: 'city', desc: '城邦、道路与航线', blend: 'normal' },
    { key: 'label', name: '地名标注', label: '标注图层', icon: 'text', desc: '地名、图例与注释', blend: 'normal' },
    { key: 'blank', name: '自由图层', label: '自由图层', icon: 'layers', desc: '一张空白图层', blend: 'normal' }
  ];

  const TYPE_LABELS = {
    shape: '地块',
    stroke: '笔触',
    erase: '擦痕',
    stamps: '图章群落',
    river: '河流',
    route: '航路',
    text: '地名',
    city: '城邦'
  };

  const PALETTES = {
    ink: ['#33424b', '#51626a', '#8a7a68', '#9c665a', '#5e8494'],
    land: ['#e8e8e1', '#dedfd7', '#d3d8d1', '#b8d2d8', '#e2ddce'],
    water: ['#4f8fa5', '#6ba3b5', '#3f7488', '#8fbfca'],
    forest: ['#627a68', '#768c73', '#50685a', '#8a9a7c'],
    city: ['#33424b', '#6d6659', '#7a5a52', '#4f6d79']
  };

  const DEFAULT_TOOL_SETTINGS = {
    brush: { color: '#516d78', size: 38, opacity: 0.72, hardness: 0.18 },
    eraser: { size: 48, opacity: 1, hardness: 0.38 },
    shape: { fill: '#e8e8e1', stroke: '#465a62', strokeWidth: 2.6, opacity: 1 },
    river: { color: '#4f8fa5', width: 7, opacity: 0.9 },
    mountain: { color: '#3f5159', size: 26, opacity: 0.9 },
    forest: { color: '#627a68', size: 13, opacity: 0.85 },
    city: { style: 'city', size: 18, color: '#33424b' },
    text: { size: 24, color: '#33424b', font: 'sans', letterSpacing: 0 }
  };

  const CITY_STYLES = [
    { value: 'city', label: '城镇' },
    { value: 'port', label: '港口' },
    { value: 'capital', label: '都城' },
    { value: 'ruin', label: '遗迹' }
  ];

  const VALID_LAYER_ICONS = ['mountain', 'tree', 'river', 'city', 'text', 'layers', 'land'];
  const VALID_BLENDS = BLEND_OPTIONS.map(function (o) { return o.value; });

  /* ---------- DOM ---------- */
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  const dom = {
    stage: $('#stage'),
    mapCanvas: $('#mapCanvas'),
    overlayCanvas: $('#overlayCanvas'),
    toolRail: $('#toolRail'),
    toolOptions: $('#toolOptions'),
    toolHint: $('#toolHint'),
    docTitle: $('#docTitle'),
    docStats: $('#docStats'),
    saveDot: $('#saveDot'),
    saveState: $('#saveState'),
    undoBtn: $('#undoBtn'),
    redoBtn: $('#redoBtn'),
    newBtn: $('#newBtn'),
    importBtn: $('#importBtn'),
    saveProjectBtn: $('#saveProjectBtn'),
    exportBtn: $('#exportBtn'),
    helpBtn: $('#helpBtn'),
    sidebarToggle: $('#sidebarToggle'),
    sidebar: $('#sidebar'),
    menubar: $('#menubar'),
    menuPopover: $('#menuPopover'),
    layerList: $('#layerList'),
    layerProps: $('#layerProps'),
    layerCount: $('#layerCount'),
    addLayerBtn: $('#addLayerBtn'),
    layerPopover: $('#layerPopover'),
    inlineEditor: $('#inlineEditor'),
    inlineLabel: $('#inlineLabel'),
    inlineInput: $('#inlineInput'),
    zoomOut: $('#zoomOut'),
    zoomIn: $('#zoomIn'),
    zoomValue: $('#zoomValue'),
    fitBtn: $('#fitBtn'),
    mapReadout: $('#mapReadout'),
    readoutText: $('#readoutText'),
    themeRow: $('#themeRow'),
    gridToggle: $('#gridToggle'),
    frameToggle: $('#frameToggle'),
    compassToggle: $('#compassToggle'),
    loading: $('#loading'),
    importInput: $('#importInput'),
    toastHost: $('#toastHost'),
    modalBackdrop: $('#modalBackdrop'),
    modalTitle: $('#modalTitle'),
    modalBody: $('#modalBody'),
    modalActions: $('#modalActions'),
    modalClose: $('#modalClose')
  };

  const mapCtx = dom.mapCanvas.getContext('2d');
  const overlayCtx = dom.overlayCanvas.getContext('2d');

  /* ---------- mutable state ---------- */
  let docState = null;
  let activeLayerId = null;
  let activeTool = 'brush';
  let toolSettings = deepClone(DEFAULT_TOOL_SETTINGS);
  let view = { x: 0, y: 0, scale: 0.4 };
  let viewInitialized = false;
  let historyUndo = [];
  let historyRedo = [];
  let selection = null;
  let interaction = null;
  let shapeDraft = null;
  let riverDraft = null;
  let stampDraft = null;
  let inlineState = null;
  let modalSession = null;
  let hoverPoint = null;
  let spaceDown = false;
  let openMenuKey = null;
  let activeSidebarTab = 'layers';
  let isInitializing = true;
  let isDirty = false;
  let autosaveTimer = null;
  let autosaveFailureShown = false;
  let renderScheduled = false;
  let mapRenderNeeded = true;
  let thumbTimer = null;
  let dpr = 1;
  let lastSaveLabel = '本地自动保存';

  const layerRuntimes = new Map();
  const stampCache = new Map();
  let landTexture = null;
  let grainPatterns = new Map();
  const textureScratch = document.createElement('canvas');
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = W;
  baseCanvas.height = H;
  const baseCtx = baseCanvas.getContext('2d');
  const measureScratch = document.createElement('canvas');
  const measureCtx = measureScratch.getContext('2d');
  let baseSeed = 8675309;

  /* ============================================================
     Small utilities
     ============================================================ */
  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    let h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 64, g: 72, b: 62 };
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function rgba(hex, alpha) {
    const c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
  }

  function shade(hex, amount) {
    const c = hexToRgb(hex);
    const f = function (v) { return clamp(Math.round(v + amount * 255), 0, 255); };
    return '#' + [f(c.r), f(c.g), f(c.b)].map(function (v) {
      return v.toString(16).padStart(2, '0');
    }).join('');
  }

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function isNarrow() {
    return window.matchMedia('(max-width: 940px)').matches;
  }

  function formatRangeValue(key, value) {
    if (key === 'opacity') return Math.round(value * 100) + '%';
    if (key === 'letterSpacing' || key === 'strokeWidth') return String(Math.round(value * 10) / 10);
    return String(Math.round(value));
  }

  function currentTheme() {
    return THEMES[docState && docState.settings && docState.settings.theme] || THEMES.moss;
  }

  function getLayer(id) {
    if (!docState) return null;
    return docState.layers.find(function (l) { return l.id === id; }) || null;
  }

  function getActiveLayer() {
    return getLayer(activeLayerId);
  }

  function getLayerIndex(id) {
    return docState.layers.findIndex(function (l) { return l.id === id; });
  }

  function getObjectById(layer, id) {
    return layer ? layer.objects.find(function (o) { return o.id === id; }) || null : null;
  }

  function getSelectedRecord() {
    if (!selection) return null;
    const layer = getLayer(selection.layerId);
    if (!layer) return null;
    const obj = getObjectById(layer, selection.objectId);
    return obj ? { layer: layer, object: obj } : null;
  }

  function currentLayerName() {
    const layer = getActiveLayer();
    return layer ? layer.name : '未选择图层';
  }

  function showToast(message, tone) {
    const toast = document.createElement('div');
    toast.className = 'toast' + (tone ? ' ' + tone : '');
    toast.textContent = message;
    dom.toastHost.appendChild(toast);
    while (dom.toastHost.children.length > 3) {
      dom.toastHost.removeChild(dom.toastHost.firstElementChild);
    }
    window.setTimeout(function () {
      toast.classList.add('is-leaving');
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 230);
    }, 2600);
  }

  function setSaveState(label, mode) {
    lastSaveLabel = label;
    if (dom.saveState) dom.saveState.textContent = label;
    if (dom.saveDot) {
      dom.saveDot.classList.remove('is-saving', 'is-saved', 'is-error');
      if (mode) dom.saveDot.classList.add('is-' + mode);
    }
  }

  /* ============================================================
     Document normalization and persistence
     ============================================================ */
  function sanitizeColor(value, fallback) {
    if (typeof value !== 'string') return fallback;
    return value.slice(0, 40) || fallback;
  }

  function normalizePoint(raw) {
    if (!raw) return null;
    let x;
    let y;
    if (Array.isArray(raw)) {
      x = Number(raw[0]);
      y = Number(raw[1]);
    } else {
      x = Number(raw.x);
      y = Number(raw.y);
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x: clamp(x, 0, W), y: clamp(y, 0, H) };
  }

  function normalizePoints(raw, minCount) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (let i = 0; i < raw.length && out.length < 30000; i++) {
      const p = normalizePoint(raw[i]);
      if (p) out.push(p);
    }
    return out.length >= (minCount || 1) ? out : [];
  }

  function normalizeObject(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const type = String(raw.type || '');
    const base = { id: uid('obj'), type: type };
    const opacity = clamp(num(raw.opacity, 1), 0, 1);

    if (type === 'shape') {
      const points = normalizePoints(raw.points, 3);
      if (!points.length) return null;
      return Object.assign(base, {
        points: points,
        fill: raw.fill == null ? null : sanitizeColor(raw.fill, '#e8e8e1'),
        stroke: raw.stroke == null ? null : sanitizeColor(raw.stroke, '#465a62'),
        strokeWidth: clamp(num(raw.strokeWidth, 2.6), 0, 30),
        opacity: opacity,
        texture: raw.texture !== false,
        glow: raw.glow === true,
        blur: clamp(num(raw.blur, 0), 0, 40),
        dash: Array.isArray(raw.dash) && raw.dash.length >= 2
          ? raw.dash.slice(0, 4).map(function (v) { return clamp(num(v, 6), 0, 60); })
          : null
      });
    }

    if (type === 'stroke' || type === 'erase') {
      const points = normalizePoints(raw.points, 1);
      if (!points.length) return null;
      return Object.assign(base, {
        points: points,
        color: type === 'erase' ? '#000000' : sanitizeColor(raw.color, '#516d78'),
        size: clamp(num(raw.size, 38), 2, 320),
        opacity: opacity,
        hardness: clamp(num(raw.hardness, 0.2), 0, 1)
      });
    }

    if (type === 'stamps') {
      if (!Array.isArray(raw.items) || !raw.items.length) return null;
      const items = [];
      const stampType = raw.stampType === 'tree' ? 'tree' : 'mountain';
      for (let i = 0; i < raw.items.length && items.length < 6000; i++) {
        const item = raw.items[i];
        if (!item) continue;
        const x = Number(item.x);
        const y = Number(item.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        items.push({
          x: clamp(x, 0, W),
          y: clamp(y, 0, H),
          size: clamp(num(item.size, stampType === 'tree' ? 13 : 26), 2, 200),
          seed: Math.floor(num(item.seed, 1))
        });
      }
      if (!items.length) return null;
      return Object.assign(base, {
        stampType: stampType,
        items: items,
        color: sanitizeColor(raw.color, stampType === 'tree' ? '#627a68' : '#3f5159'),
        opacity: opacity
      });
    }

    if (type === 'river' || type === 'route') {
      const points = normalizePoints(raw.points, 2);
      if (!points.length) return null;
      if (type === 'river') {
        return Object.assign(base, {
          points: points,
          width: clamp(num(raw.width, 7), 1, 80),
          color: sanitizeColor(raw.color, '#4f8fa5'),
          opacity: opacity
        });
      }
      let dash = [8, 8];
      if (Array.isArray(raw.dash) && raw.dash.length >= 2) {
        const sanitized = raw.dash.slice(0, 6).map(function (v) { return clamp(num(v, 6), 0, 60); });
        if (sanitized.length >= 2) dash = sanitized;
      }
      return Object.assign(base, {
        points: points,
        width: clamp(num(raw.width, 2), 0.5, 30),
        color: sanitizeColor(raw.color, '#7d7465'),
        opacity: opacity,
        dash: dash
      });
    }

    if (type === 'text') {
      const x = Number(raw.x);
      const y = Number(raw.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      const text = String(raw.text == null ? '' : raw.text).slice(0, 200);
      if (!text.trim()) return null;
      return Object.assign(base, {
        text: text,
        x: clamp(x, 0, W),
        y: clamp(y, 0, H),
        size: clamp(num(raw.size, 24), 5, 200),
        color: sanitizeColor(raw.color, '#33424b'),
        opacity: opacity,
        font: ['kai', 'serif', 'sans', 'mono'].indexOf(raw.font) >= 0 ? raw.font : 'sans',
        align: ['left', 'center', 'right'].indexOf(raw.align) >= 0 ? raw.align : 'center',
        letterSpacing: clamp(num(raw.letterSpacing, 0), -5, 40),
        rotation: clamp(num(raw.rotation, 0), -180, 180),
        italic: raw.italic === true
      });
    }

    if (type === 'city') {
      const x = Number(raw.x);
      const y = Number(raw.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
      return Object.assign(base, {
        name: String(raw.name == null ? '' : raw.name).slice(0, 60),
        x: clamp(x, 0, W),
        y: clamp(y, 0, H),
        size: clamp(num(raw.size, 18), 4, 90),
        style: ['city', 'port', 'capital', 'ruin'].indexOf(raw.style) >= 0 ? raw.style : 'city',
        color: sanitizeColor(raw.color, '#33424b'),
        opacity: opacity,
        labelSize: clamp(num(raw.labelSize, 19), 7, 60),
        labelSide: ['right', 'left', 'above', 'below'].indexOf(raw.labelSide) >= 0 ? raw.labelSide : 'right'
      });
    }

    return null;
  }

  function normalizeLayer(raw, fallbackIndex) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name == null ? '' : raw.name).trim().slice(0, 40) || ('图层 ' + (fallbackIndex + 1));
    const icon = VALID_LAYER_ICONS.indexOf(raw.icon) >= 0 ? raw.icon : 'layers';
    const blend = VALID_BLENDS.indexOf(raw.blend) >= 0 ? raw.blend : 'normal';
    const objects = [];
    if (Array.isArray(raw.objects)) {
      for (let i = 0; i < raw.objects.length && objects.length < 40000; i++) {
        const obj = normalizeObject(raw.objects[i]);
        if (obj) objects.push(obj);
      }
    }
    return {
      id: uid('layer'),
      name: name,
      icon: icon,
      opacity: clamp(num(raw.opacity, 1), 0, 1),
      blend: blend,
      visible: raw.visible !== false,
      locked: raw.locked === true,
      objects: objects
    };
  }

  function normalizeDoc(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.layers) || !raw.layers.length) {
      throw new Error('工程文件缺少图层数据');
    }
    const layers = [];
    for (let i = 0; i < raw.layers.length && layers.length < 30; i++) {
      const layer = normalizeLayer(raw.layers[i], i);
      if (layer) layers.push(layer);
    }
    if (!layers.length) throw new Error('没有可用的图层');
    const settingsRaw = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const theme = THEMES[settingsRaw.theme] ? settingsRaw.theme : 'moss';
    let activeIndex = Number.isInteger(raw.activeLayerIndex) ? raw.activeLayerIndex : 0;
    activeIndex = clamp(activeIndex, 0, layers.length - 1);
    const title = String(raw.title == null ? '' : raw.title).trim().slice(0, 48) || '未命名世界';
    return {
      title: title,
      width: W,
      height: H,
      settings: {
        theme: theme,
        grid: settingsRaw.grid !== false,
        frame: settingsRaw.frame !== false,
        compass: settingsRaw.compass !== false
      },
      layers: layers,
      activeLayerIndex: activeIndex
    };
  }

  function serializeDoc() {
    return {
      schema: 'atlas-workshop',
      version: 1,
      title: docState.title,
      width: W,
      height: H,
      settings: deepClone(docState.settings),
      activeLayerIndex: Math.max(0, getLayerIndex(activeLayerId)),
      layers: docState.layers.map(function (layer) {
        return {
          name: layer.name,
          icon: layer.icon,
          opacity: layer.opacity,
          blend: layer.blend,
          visible: layer.visible,
          locked: layer.locked,
          objects: deepClone(layer.objects)
        };
      })
    };
  }

  function safeFilename(title) {
    const clean = String(title || 'world-atlas')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
    return clean || 'world-atlas';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(function () {
      if (link.parentNode) link.parentNode.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1200);
  }

  function saveProjectFile() {
    try {
      const payload = JSON.stringify(serializeDoc());
      downloadBlob(new Blob([payload], { type: 'application/json;charset=utf-8' }), safeFilename(docState.title) + '.atlas.json');
      setSaveState('工程文件已导出', 'saved');
      showToast('工程文件已下载，可随时重新导入', 'success');
    } catch (err) {
      showToast('导出工程失败：' + err.message, 'error');
    }
  }

  function saveAutosave() {
    if (!docState) return;
    window.clearTimeout(autosaveTimer);
    autosaveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeDoc()));
      isDirty = false;
      const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      setSaveState('已自动保存 · ' + time, 'saved');
      autosaveFailureShown = false;
    } catch (err) {
      setSaveState('自动保存空间不足', 'error');
      if (!autosaveFailureShown) {
        showToast('浏览器本地空间不足，请下载工程文件以保存进度', 'error');
        autosaveFailureShown = true;
      }
    }
  }

  function markDirty() {
    if (!docState || isInitializing) return;
    isDirty = true;
    setSaveState('有未保存的更改', 'saving');
    window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(saveAutosave, 900);
  }

  function loadAutosave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  /* ============================================================
     Drawing primitives
     ============================================================ */
  function getLandTexture() {
    if (landTexture) return landTexture;
    const c = document.createElement('canvas');
    c.width = 180;
    c.height = 180;
    const ctx = c.getContext('2d');
    const rng = mulberry32(443);
    for (let i = 0; i < 600; i++) {
      const alpha = 0.015 + rng() * 0.045;
      ctx.fillStyle = rgba('#43545c', alpha);
      const size = rng() < 0.86 ? 1 : 1.4;
      ctx.fillRect(rng() * 180, rng() * 180, size, size);
    }
    for (let i = 0; i < 20; i++) {
      ctx.strokeStyle = rgba('#43545c', 0.02 + rng() * 0.025);
      ctx.lineWidth = 0.6;
      const x = rng() * 180;
      const y = rng() * 180;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8 + rng() * 26, y + (rng() - 0.5) * 5);
      ctx.stroke();
    }
    landTexture = baseCtx.createPattern(c, 'repeat');
    return landTexture;
  }

  function getGrainPattern(theme) {
    if (grainPatterns.has(theme.name)) return grainPatterns.get(theme.name);
    const c = document.createElement('canvas');
    c.width = 210;
    c.height = 210;
    const ctx = c.getContext('2d');
    const rng = mulberry32(719 + theme.name.length * 31);
    for (let i = 0; i < 960; i++) {
      const alpha = 0.012 + rng() * 0.055;
      ctx.fillStyle = rgba(theme.grain, alpha);
      const s = rng() < 0.88 ? 0.8 : 1.4;
      ctx.fillRect(rng() * 210, rng() * 210, s, s);
    }
    for (let i = 0; i < 34; i++) {
      ctx.strokeStyle = rgba(theme.grain, 0.016 + rng() * 0.025);
      ctx.lineWidth = 0.6;
      const x = rng() * 210;
      const y = rng() * 210;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 10 + rng() * 18, y + 2, x + 20 + rng() * 26, y + rng() * 4);
      ctx.stroke();
    }
    const pattern = baseCtx.createPattern(c, 'repeat');
    grainPatterns.set(theme.name, pattern);
    return pattern;
  }

  function getBrushStamp(color, size, hardness) {
    const radius = Math.max(1, size / 2);
    const key = color + '|' + Math.round(size) + '|' + Math.round(hardness * 100);
    if (stampCache.has(key)) return stampCache.get(key);
    if (stampCache.size > 160) stampCache.clear();
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.ceil(size));
    c.height = Math.max(2, Math.ceil(size));
    const ctx = c.getContext('2d');
    const cx = c.width / 2;
    const cy = c.height / 2;
    const r = Math.max(0.5, Math.min(cx, cy) - 0.3);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const core = clamp(hardness, 0, 0.985);
    g.addColorStop(0, color);
    g.addColorStop(core, color);
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    stampCache.set(key, c);
    return c;
  }

  function drawStampAt(ctx, stamp, size, x, y) {
    ctx.drawImage(stamp, x - size / 2, y - size / 2, size, size);
  }

  function stampSegment(ctx, obj, from, to, includeStart) {
    const size = Math.max(1, obj.size);
    const stamp = getBrushStamp(obj.color || '#000', size, obj.hardness == null ? 0.3 : obj.hardness);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const spacing = Math.max(0.8, size * 0.085);
    const steps = Math.max(1, Math.ceil(dist / spacing));
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    if (obj.type === 'erase') ctx.globalCompositeOperation = 'destination-out';
    for (let i = includeStart ? 0 : 1; i <= steps; i++) {
      const t = steps === 0 ? 1 : i / steps;
      drawStampAt(ctx, stamp, size, from.x + dx * t, from.y + dy * t);
    }
    ctx.restore();
  }

  function drawBrushObject(ctx, obj) {
    if (!obj.points || !obj.points.length) return;
    const size = Math.max(1, obj.size);
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    if (obj.type === 'erase') ctx.globalCompositeOperation = 'destination-out';
    const stamp = getBrushStamp(obj.color || '#000', size, obj.hardness == null ? 0.3 : obj.hardness);
    drawStampAt(ctx, stamp, size, obj.points[0].x, obj.points[0].y);
    if (obj.points.length > 1) {
      const spacing = Math.max(0.8, size * 0.085);
      for (let i = 1; i < obj.points.length; i++) {
        const a = obj.points[i - 1];
        const b = obj.points[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(dist / spacing));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          drawStampAt(ctx, stamp, size, a.x + dx * t, a.y + dy * t);
        }
      }
    }
    ctx.restore();
  }

  function buildSmoothPath(points, closed) {
    const path = new Path2D();
    const n = points.length;
    if (!n) return path;
    if (n === 1) {
      path.moveTo(points[0].x, points[0].y);
      return path;
    }
    if (n === 2) {
      path.moveTo(points[0].x, points[0].y);
      path.lineTo(points[1].x, points[1].y);
      if (closed) path.closePath();
      return path;
    }
    path.moveTo(points[0].x, points[0].y);
    const limit = closed ? n : n - 1;
    for (let i = 0; i < limit; i++) {
      const p0 = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const p1 = points[i % n];
      const p2 = points[(i + 1) % n];
      const p3 = points[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
    if (closed) path.closePath();
    return path;
  }

  function drawShapeObject(ctx, obj) {
    if (!obj.points || obj.points.length < 3) return;
    const path = buildSmoothPath(obj.points, true);
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    if (obj.blur) ctx.filter = 'blur(' + obj.blur + 'px)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (obj.glow && obj.stroke && obj.strokeWidth > 0) {
      ctx.globalAlpha = obj.opacity * 0.38;
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = Math.max(10, obj.strokeWidth + 14);
      ctx.stroke(path);
      ctx.globalAlpha = obj.opacity;
    }
    if (obj.fill) {
      ctx.fillStyle = obj.fill;
      ctx.fill(path);
      if (obj.texture) {
        const pattern = getLandTexture();
        if (pattern) {
          ctx.save();
          ctx.clip(path);
          ctx.globalAlpha = obj.opacity * 0.92;
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }
      if (obj.glow) {
        // A soft inner coastal band gives the land a little depth.
        ctx.save();
        ctx.clip(path);
        ctx.globalAlpha = obj.opacity * 0.11;
        ctx.strokeStyle = '#526872';
        ctx.lineWidth = 22;
        ctx.stroke(path);
        ctx.restore();
      }
    }
    if (obj.stroke && obj.strokeWidth > 0) {
      if (obj.dash) ctx.setLineDash(obj.dash);
      ctx.strokeStyle = obj.stroke;
      ctx.lineWidth = obj.strokeWidth;
      ctx.stroke(path);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function sampleSmoothLine(points, subdivisions) {
    if (!points || points.length < 2) return points ? points.slice() : [];
    const steps = subdivisions || 10;
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push({
          x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        });
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function drawRiverObject(ctx, obj) {
    if (!obj.points || obj.points.length < 2) return;
    const sampled = sampleSmoothLine(obj.points, 12);
    if (sampled.length < 2) return;
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const baseWidth = obj.width;
    const segments = sampled.length - 1;
    // soft bank
    ctx.strokeStyle = rgba(obj.color, 0.2);
    for (let i = 0; i < segments; i++) {
      const t = i / Math.max(1, segments);
      const w = baseWidth * (0.38 + t * 0.7) + 4.5;
      ctx.beginPath();
      ctx.moveTo(sampled[i].x, sampled[i].y);
      ctx.lineTo(sampled[i + 1].x, sampled[i + 1].y);
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // main body, widening toward the mouth
    ctx.strokeStyle = obj.color;
    for (let i = 0; i < segments; i++) {
      const t = i / Math.max(1, segments);
      const w = baseWidth * (0.38 + t * 0.7);
      ctx.beginPath();
      ctx.moveTo(sampled[i].x, sampled[i].y);
      ctx.lineTo(sampled[i + 1].x, sampled[i + 1].y);
      ctx.lineWidth = w;
      ctx.stroke();
    }
    // water highlight
    ctx.strokeStyle = 'rgba(238,243,232,0.28)';
    for (let i = 0; i < segments; i++) {
      const t = i / Math.max(1, segments);
      const w = Math.max(0.5, baseWidth * (0.38 + t * 0.7) * 0.26);
      ctx.beginPath();
      ctx.moveTo(sampled[i].x, sampled[i].y);
      ctx.lineTo(sampled[i + 1].x, sampled[i + 1].y);
      ctx.lineWidth = w;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRouteObject(ctx, obj) {
    if (!obj.points || obj.points.length < 2) return;
    const sampled = sampleSmoothLine(obj.points, 10);
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    ctx.strokeStyle = obj.color;
    ctx.lineWidth = obj.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (obj.dash) ctx.setLineDash(obj.dash);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
  }

  function drawMountain(ctx, item, color) {
    const s = Math.max(5, item.size);
    const rng = mulberry32(item.seed || 1);
    ctx.save();
    ctx.translate(item.x, item.y);
    const lw = Math.max(1.05, s * 0.064);
    const lean = (rng() - 0.5) * 0.22;
    const peak = s * (0.9 + rng() * 0.18);
    // ground shadow
    ctx.fillStyle = 'rgba(52,58,42,0.11)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.84, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    const peakX = lean * s;
    const ridgeY = -peak;
    ctx.beginPath();
    ctx.moveTo(-s * 0.98, 0);
    ctx.lineTo(-s * 0.58, -s * 0.42);
    ctx.lineTo(-s * 0.4, -s * 0.29);
    ctx.lineTo(peakX - s * 0.07, ridgeY);
    ctx.lineTo(peakX + s * 0.08, -s * 0.55);
    ctx.lineTo(peakX + s * 0.26, -s * 0.7);
    ctx.lineTo(s * 0.96, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(243,236,219,0.5)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.save();
    ctx.clip();
    // ink wash on the darker face
    ctx.fillStyle = rgba(color, 0.17);
    ctx.beginPath();
    ctx.moveTo(peakX, ridgeY);
    ctx.lineTo(s * 0.96, 0);
    ctx.lineTo(peakX + s * 0.08, 0);
    ctx.closePath();
    ctx.fill();
    // hatching
    ctx.strokeStyle = rgba(color, 0.4);
    ctx.lineWidth = Math.max(0.65, s * 0.032);
    const hatchCount = s > 18 ? 5 : 3;
    for (let i = 0; i < hatchCount; i++) {
      const y = -s * (0.06 + i * 0.12);
      const x0 = s * (0.18 + i * 0.08);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + s * 0.28, y - s * 0.16);
      ctx.stroke();
    }
    ctx.restore();
    // snow crown
    if (s > 15) {
      ctx.beginPath();
      ctx.moveTo(peakX - s * 0.055, ridgeY + s * 0.02);
      ctx.lineTo(peakX + s * 0.015, ridgeY + s * 0.2);
      ctx.lineTo(peakX + s * 0.07, ridgeY + s * 0.08);
      ctx.lineTo(peakX + s * 0.12, ridgeY + s * 0.19);
      ctx.strokeStyle = rgba('#f4efdf', 0.75);
      ctx.lineWidth = Math.max(0.8, s * 0.05);
      ctx.stroke();
    }
    // foot strokes
    ctx.strokeStyle = rgba(color, 0.55);
    ctx.lineWidth = Math.max(0.5, s * 0.03);
    ctx.beginPath();
    ctx.moveTo(-s * 1.05, s * 0.02);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.06, -s * 0.45, s * 0.02);
    ctx.moveTo(s * 0.34, s * 0.03);
    ctx.quadraticCurveTo(s * 0.68, s * 0.08, s * 1.06, s * 0.01);
    ctx.stroke();
    ctx.restore();
  }

  function drawTree(ctx, item, color) {
    const s = Math.max(3.5, item.size);
    const rng = mulberry32(item.seed || 1);
    const conifer = rng() > 0.4;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.fillStyle = 'rgba(51,58,42,0.1)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.54, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    const tint = shade(color, (rng() - 0.5) * 0.12);
    ctx.strokeStyle = rgba(shade(tint, -0.18), 0.72);
    ctx.lineWidth = Math.max(0.6, s * 0.055);
    ctx.lineCap = 'round';
    if (conifer) {
      const h = s * (1.55 + rng() * 0.28);
      ctx.strokeStyle = rgba(shade(tint, -0.25), 0.55);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -h * 0.42);
      ctx.stroke();
      for (let layer = 0; layer < 3; layer++) {
        const base = -h * (0.34 + layer * 0.2);
        const half = s * (0.53 - layer * 0.1);
        const tip = base - h * (0.38 - layer * 0.06);
        ctx.beginPath();
        ctx.moveTo(-half, base);
        ctx.lineTo(0, tip);
        ctx.lineTo(half, base);
        ctx.closePath();
        ctx.fillStyle = rgba(tint, 0.52 + layer * 0.04);
        ctx.fill();
        ctx.strokeStyle = rgba(shade(tint, -0.22), 0.68);
        ctx.lineWidth = Math.max(0.55, s * 0.045);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = rgba(shade(tint, -0.25), 0.55);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 0.78);
      ctx.stroke();
      const blobs = [
        { x: -s * 0.18, y: -s * 0.8, r: s * 0.38 },
        { x: s * 0.24, y: -s * 0.9, r: s * 0.4 },
        { x: s * 0.02, y: -s * 1.08, r: s * 0.36 }
      ];
      blobs.forEach(function (blob) {
        ctx.beginPath();
        ctx.arc(blob.x, blob.y, blob.r, 0, Math.PI * 2);
        ctx.fillStyle = rgba(tint, 0.48);
        ctx.fill();
        ctx.strokeStyle = rgba(shade(tint, -0.2), 0.62);
        ctx.lineWidth = Math.max(0.55, s * 0.042);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawStampsObject(ctx, obj) {
    if (!obj.items || !obj.items.length) return;
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    const sorted = obj.items.slice().sort(function (a, b) { return a.y - b.y; });
    if (obj.stampType === 'tree') {
      sorted.forEach(function (item) { drawTree(ctx, item, obj.color); });
    } else {
      sorted.forEach(function (item) { drawMountain(ctx, item, obj.color); });
    }
    ctx.restore();
  }

  function cityLabelLayout(obj) {
    const side = obj.labelSide || 'right';
    let x = obj.x;
    let y = obj.y;
    let align = 'left';
    if (side === 'right') {
      x = obj.x + obj.size * 1.05;
      y = obj.y + obj.labelSize * 0.35;
      align = 'left';
    } else if (side === 'left') {
      x = obj.x - obj.size * 1.05;
      y = obj.y + obj.labelSize * 0.35;
      align = 'right';
    } else if (side === 'above') {
      y = obj.y - obj.size * 0.95;
      align = 'center';
    } else {
      y = obj.y + obj.size * 1.08 + obj.labelSize * 0.96;
      align = 'center';
    }
    return { x: x, y: y, align: align };
  }

  function drawCityLabel(ctx, obj) {
    if (!obj.name) return;
    const font = '600 ' + obj.labelSize + 'px ' + FONT_STACKS.sans;
    const layout = cityLabelLayout(obj);
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    ctx.font = font;
    ctx.textAlign = layout.align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(244,238,221,0.76)';
    ctx.lineWidth = Math.max(2.4, obj.labelSize * 0.17);
    ctx.strokeText(obj.name, layout.x, layout.y);
    ctx.fillStyle = obj.color;
    ctx.fillText(obj.name, layout.x, layout.y);
    ctx.restore();
  }

  function drawCityObject(ctx, obj) {
    const s = obj.size;
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    ctx.translate(obj.x, obj.y);
    ctx.lineWidth = Math.max(1.1, s * 0.12);
    ctx.strokeStyle = obj.color;
    ctx.fillStyle = 'rgba(244,237,219,0.8)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // soft paper halo behind the symbol
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(243,236,219,0.38)';
    ctx.fill();

    if (obj.style === 'capital') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.43, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249,242,225,0.9)';
      ctx.fill();
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = Math.max(1.3, s * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = obj.color;
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const r1 = s * 0.55;
        const r2 = i % 2 === 0 ? s * 0.96 : s * 0.72;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.strokeStyle = rgba(obj.color, 0.8);
        ctx.lineWidth = Math.max(1, s * 0.075);
        ctx.stroke();
      }
    } else if (obj.style === 'port') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.33, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249,242,225,0.9)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.22);
      ctx.lineTo(0, s * 0.48);
      ctx.moveTo(-s * 0.43, s * 0.18);
      ctx.quadraticCurveTo(0, s * 0.76, s * 0.43, s * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.36, s * 0.12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (obj.style === 'ruin') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, s * 0.4);
      ctx.lineTo(-s * 0.4, -s * 0.58);
      ctx.lineTo(-s * 0.08, -s * 0.22);
      ctx.moveTo(s * 0.08, s * 0.38);
      ctx.lineTo(s * 0.22, -s * 0.5);
      ctx.lineTo(s * 0.55, -s * 0.14);
      ctx.moveTo(-s * 0.7, s * 0.4);
      ctx.lineTo(s * 0.7, s * 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, s * 0.12);
      ctx.lineTo(s * 0.65, s * 0.12);
      ctx.strokeStyle = rgba(obj.color, 0.5);
      ctx.stroke();
    } else {
      // a small walled town
      ctx.fillStyle = 'rgba(248,241,224,0.9)';
      ctx.beginPath();
      ctx.rect(-s * 0.44, -s * 0.3, s * 0.88, s * 0.65);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, -s * 0.3);
      ctx.lineTo(-s * 0.44, -s * 0.58);
      ctx.lineTo(-s * 0.2, -s * 0.58);
      ctx.lineTo(-s * 0.2, -s * 0.3);
      ctx.lineTo(s * 0.08, -s * 0.3);
      ctx.lineTo(s * 0.08, -s * 0.58);
      ctx.lineTo(s * 0.32, -s * 0.58);
      ctx.lineTo(s * 0.32, -s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.28);
      ctx.lineTo(0, -s * 0.62);
      ctx.stroke();
    }
    ctx.restore();
    drawCityLabel(ctx, obj);
  }

  function measureTrackedText(ctx, text, spacing) {
    const chars = Array.from(text || '');
    let width = 0;
    for (let i = 0; i < chars.length; i++) {
      width += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) width += spacing;
    }
    return width;
  }

  function drawTrackedText(ctx, text, x, y, options) {
    const opts = options || {};
    const spacing = opts.spacing || 0;
    const align = opts.align || 'left';
    const font = opts.font || ('24px ' + FONT_STACKS.sans);
    const color = opts.color || '#3f4a3e';
    const halo = opts.halo == null ? 'rgba(242,235,218,0.58)' : opts.halo;
    const haloWidth = opts.haloWidth == null ? 3 : opts.haloWidth;
    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    const chars = Array.from(text || '');
    const total = measureTrackedText(ctx, text, spacing);
    let drawX = x;
    if (align === 'center') drawX -= total / 2;
    else if (align === 'right') drawX -= total;
    if (halo && haloWidth > 0) {
      ctx.strokeStyle = halo;
      ctx.lineWidth = haloWidth;
      for (let i = 0; i < chars.length; i++) {
        const w = ctx.measureText(chars[i]).width;
        if (chars[i] !== ' ') ctx.strokeText(chars[i], drawX, y);
        drawX += w + spacing;
      }
      drawX = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    }
    ctx.fillStyle = color;
    for (let i = 0; i < chars.length; i++) {
      const w = ctx.measureText(chars[i]).width;
      if (chars[i] !== ' ') ctx.fillText(chars[i], drawX, y);
      drawX += w + spacing;
    }
    ctx.restore();
    return total;
  }

  function drawTextObject(ctx, obj) {
    if (!obj.text) return;
    const family = FONT_STACKS[obj.font] || FONT_STACKS.sans;
    const font = (obj.italic ? 'italic ' : '') + '600 ' + obj.size + 'px ' + family;
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    ctx.translate(obj.x, obj.y);
    if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);
    drawTrackedText(ctx, obj.text, 0, 0, {
      font: font,
      color: obj.color,
      spacing: obj.letterSpacing,
      align: obj.align,
      halo: 'rgba(243,236,219,0.56)',
      haloWidth: Math.max(2.2, obj.size * 0.14)
    });
    ctx.restore();
  }

  function drawObject(ctx, obj) {
    if (!obj) return;
    switch (obj.type) {
      case 'shape':
        drawShapeObject(ctx, obj);
        break;
      case 'stroke':
      case 'erase':
        drawBrushObject(ctx, obj);
        break;
      case 'stamps':
        drawStampsObject(ctx, obj);
        break;
      case 'river':
        drawRiverObject(ctx, obj);
        break;
      case 'route':
        drawRouteObject(ctx, obj);
        break;
      case 'text':
        drawTextObject(ctx, obj);
        break;
      case 'city':
        drawCityObject(ctx, obj);
        break;
      default:
        break;
    }
  }

  /* ============================================================
     Base map, grid and cartographic ornaments
     ============================================================ */
  function renderBase() {
    if (!docState) return;
    const theme = currentTheme();
    baseCanvas.width = W;
    baseCanvas.height = H;
    const ctx = baseCtx;
    ctx.clearRect(0, 0, W, H);

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.ocean[0]);
    grad.addColorStop(0.58, theme.ocean[1]);
    grad.addColorStop(1, theme.ocean[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const light = ctx.createRadialGradient(W * 0.48, H * 0.38, 40, W * 0.48, H * 0.38, W * 0.66);
    light.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    light.addColorStop(0.6, 'rgba(255, 255, 255, 0.025)');
    light.addColorStop(1, 'rgba(21, 38, 49, 0.1)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    // A fine technical dot matrix gives the ocean depth without texture noise.
    ctx.save();
    ctx.fillStyle = rgba(theme.ink, 0.07);
    for (let x = 22; x < W; x += 34) {
      for (let y = 22; y < H; y += 34) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.restore();

    const vignette = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.26, W * 0.5, H * 0.48, Math.max(W, H) * 0.74);
    vignette.addColorStop(0, 'rgba(20, 38, 49, 0)');
    vignette.addColorStop(0.75, 'rgba(20, 38, 49, 0.025)');
    vignette.addColorStop(1, 'rgba(20, 38, 49, 0.12)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    baseSeed++;
  }

  function drawGrid(ctx) {
    if (!docState.settings.grid) return;
    const theme = currentTheme();
    ctx.save();
    ctx.strokeStyle = rgba(theme.ink, 0.12);
    ctx.lineWidth = 0.8;
    for (let x = 300; x < W; x += 300) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 300; y < H; y += 300) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCartouche(ctx) {
    const theme = currentTheme();
    const ink = theme.ink;
    const x = 66;
    const top = 80;
    const title = (docState.title || '未命名世界').slice(0, 48);

    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#2d8cff';
    ctx.fillRect(x, top, 30, 3);
    drawTrackedText(ctx, 'WORLD MAP', x + 39, top + 4, {
      font: '600 10px ' + FONT_STACKS.sans,
      color: rgba(ink, 0.56),
      spacing: 1.6,
      halo: null,
      haloWidth: 0
    });

    let size = 56;
    ctx.font = '600 ' + size + 'px ' + FONT_STACKS.sans;
    const maxWidth = 530;
    while (size > 26 && measureTrackedText(ctx, title, 0.4) > maxWidth) {
      size -= 2;
      ctx.font = '600 ' + size + 'px ' + FONT_STACKS.sans;
    }
    const titleY = top + 64;
    drawTrackedText(ctx, title, x, titleY, {
      font: '600 ' + size + 'px ' + FONT_STACKS.sans,
      color: rgba(ink, 0.98),
      spacing: 0.4,
      halo: 'rgba(255,255,255,0.36)',
      haloWidth: Math.max(1.5, size * 0.04)
    });

    drawTrackedText(ctx, 'ATLAS STUDIO   /   2400 × 1500 PX', x, titleY + 24, {
      font: '500 10px ' + FONT_STACKS.mono,
      color: rgba(ink, 0.48),
      spacing: 0.8,
      halo: null,
      haloWidth: 0
    });
    ctx.restore();
  }

  function drawScaleBar(ctx) {
    const theme = currentTheme();
    const ink = theme.ink;
    const x = W - 330;
    const y = 106;
    const barWidth = 208;
    const segment = barWidth / 4;
    const height = 5;
    ctx.save();
    ctx.font = '500 9px ' + FONT_STACKS.mono;
    ctx.fillStyle = rgba(ink, 0.52);
    ctx.textAlign = 'left';
    ctx.fillText('SCALE', x, y - 10);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? rgba(ink, 0.58) : 'rgba(255,255,255,0.38)';
      ctx.fillRect(x + i * segment, y, segment, height);
    }
    ctx.strokeStyle = rgba(ink, 0.48);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x, y, barWidth, height);
    ctx.fillStyle = rgba(ink, 0.58);
    ctx.font = '500 9px ' + FONT_STACKS.sans;
    ctx.fillText('0', x, y + 18);
    ctx.fillText('200', x + segment * 2 - 8, y + 18);
    ctx.fillText('400 km', x + barWidth - 35, y + 18);
    ctx.restore();
  }

  function drawCompass(ctx) {
    const theme = currentTheme();
    const ink = theme.ink;
    const cx = W - 138;
    const cy = H - 138;
    const R = 36;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = rgba(ink, 0.3);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, R + 13, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r1 = R + 7;
      const r2 = R + (i % 2 === 0 ? 13 : 10);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    // modern north needle
    ctx.beginPath();
    ctx.moveTo(0, -R);
    ctx.lineTo(-11, 8);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fillStyle = '#2d8cff';
    ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.55);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -R + 8);
    ctx.lineTo(0, 20);
    ctx.strokeStyle = rgba(ink, 0.2);
    ctx.stroke();
    ctx.font = '600 10px ' + FONT_STACKS.sans;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(ink, 0.72);
    ctx.fillText('N', 0, -R - 16);
    ctx.restore();
  }

  function drawFrame(ctx) {
    if (!docState.settings.frame) return;
    const theme = currentTheme();
    const ink = theme.ink;
    const inset = 22;
    ctx.save();
    ctx.strokeStyle = rgba(ink, 0.25);
    ctx.lineWidth = 1;
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);

    ctx.strokeStyle = '#2d8cff';
    ctx.lineWidth = 2;
    const len = 14;
    const corners = [
      [inset, inset, 1, 1],
      [W - inset, inset, -1, 1],
      [inset, H - inset, 1, -1],
      [W - inset, H - inset, -1, -1]
    ];
    corners.forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * len, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * len);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawArtOverlay(ctx) {
    drawGrid(ctx);
    if (docState.settings.compass) {
      drawScaleBar(ctx);
      drawCompass(ctx);
    }
    drawCartouche(ctx);
    drawFrame(ctx);
  }

  function drawMapContent(ctx) {
    ctx.drawImage(baseCanvas, 0, 0);
    docState.layers.forEach(function (layer) {
      if (!layer.visible || layer.opacity <= 0) return;
      const runtime = layerRuntimes.get(layer.id);
      if (!runtime) return;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blend === 'normal' ? 'source-over' : layer.blend;
      ctx.drawImage(runtime.canvas, 0, 0);
      ctx.restore();
    });
    drawArtOverlay(ctx);
  }

  /* ============================================================
     Layer runtimes
     ============================================================ */
  function createLayerRuntime(layer) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const runtime = { canvas: canvas, ctx: ctx };
    layerRuntimes.set(layer.id, runtime);
    return runtime;
  }

  function renderLayerCache(layer) {
    let runtime = layerRuntimes.get(layer.id);
    if (!runtime) runtime = createLayerRuntime(layer);
    runtime.ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < layer.objects.length; i++) {
      drawObject(runtime.ctx, layer.objects[i]);
    }
    queueThumbnails();
    requestDraw(true);
  }

  function buildRuntimes() {
    layerRuntimes.clear();
    docState.layers.forEach(function (layer) {
      createLayerRuntime(layer);
      const runtime = layerRuntimes.get(layer.id);
      layer.objects.forEach(function (obj) {
        drawObject(runtime.ctx, obj);
      });
    });
    queueThumbnails();
  }

  /* ============================================================
     Screen rendering
     ============================================================ */
  function resizeCanvases() {
    const rect = dom.stage.getBoundingClientRect();
    const cssW = Math.max(100, rect.width);
    const cssH = Math.max(100, rect.height);
    dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
    dom.mapCanvas.width = Math.round(cssW * dpr);
    dom.mapCanvas.height = Math.round(cssH * dpr);
    dom.overlayCanvas.width = Math.round(cssW * dpr);
    dom.overlayCanvas.height = Math.round(cssH * dpr);
    if (!viewInitialized) {
      fitToScreen(false);
      viewInitialized = true;
    } else {
      constrainView();
    }
    requestDraw(true);
  }

  function drawScreen() {
    const cssW = dom.mapCanvas.width / dpr;
    const cssH = dom.mapCanvas.height / dpr;
    mapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mapCtx.clearRect(0, 0, cssW, cssH);
    const mw = W * view.scale;
    const mh = H * view.scale;
    const mx = view.x;
    const my = view.y;

    // drop shadow for the sheet
    mapCtx.save();
    mapCtx.shadowColor = 'rgba(0, 0, 0, 0.48)';
    mapCtx.shadowBlur = 34;
    mapCtx.shadowOffsetY = 12;
    mapCtx.fillStyle = '#0a100c';
    mapCtx.fillRect(mx, my, mw, mh);
    mapCtx.restore();

    mapCtx.save();
    mapCtx.beginPath();
    mapCtx.rect(mx, my, mw, mh);
    mapCtx.clip();
    mapCtx.translate(mx, my);
    mapCtx.scale(view.scale, view.scale);
    drawMapContent(mapCtx);
    mapCtx.restore();

    mapCtx.save();
    mapCtx.strokeStyle = 'rgba(238, 226, 204, 0.13)';
    mapCtx.lineWidth = 1;
    mapCtx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
    mapCtx.restore();
  }

  function drawOverlayScreen() {
    const cssW = dom.overlayCanvas.width / dpr;
    const cssH = dom.overlayCanvas.height / dpr;
    overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    overlayCtx.clearRect(0, 0, cssW, cssH);

    const mw = W * view.scale;
    const mh = H * view.scale;
    const mx = view.x;
    const my = view.y;

    // Draw drafts in map space.
    overlayCtx.save();
    overlayCtx.beginPath();
    overlayCtx.rect(mx, my, mw, mh);
    overlayCtx.clip();
    overlayCtx.translate(mx, my);
    overlayCtx.scale(view.scale, view.scale);

    if (shapeDraft && shapeDraft.points.length) {
      drawShapeDraft(overlayCtx);
    }
    if (riverDraft && riverDraft.points.length > 1) {
      const preview = {
        type: 'river',
        points: riverDraft.points,
        width: toolSettings.river.width,
        color: toolSettings.river.color,
        opacity: 0.58
      };
      drawRiverObject(overlayCtx, preview);
      drawDraftDot(overlayCtx, riverDraft.points[0], 4.5);
      drawDraftDot(overlayCtx, riverDraft.points[riverDraft.points.length - 1], 4.5);
    }
    if (stampDraft && stampDraft.items.length) {
      drawStampsObject(overlayCtx, {
        type: 'stamps',
        stampType: stampDraft.tool === 'forest' ? 'tree' : 'mountain',
        items: stampDraft.items,
        color: stampDraft.color,
        opacity: 0.72
      });
    }
    overlayCtx.restore();

    // Brush cursor in screen space.
    if (hoverPoint && !interaction && (activeTool === 'brush' || activeTool === 'eraser')) {
      const settings = toolSettings[activeTool];
      const radius = clamp(settings.size * view.scale / 2, 2, 220);
      overlayCtx.save();
      overlayCtx.beginPath();
      overlayCtx.arc(hoverPoint.x, hoverPoint.y, radius, 0, Math.PI * 2);
      overlayCtx.strokeStyle = 'rgba(251, 246, 233, 0.78)';
      overlayCtx.lineWidth = 1;
      overlayCtx.stroke();
      overlayCtx.beginPath();
      overlayCtx.arc(hoverPoint.x, hoverPoint.y, Math.max(1, radius - 1), 0, Math.PI * 2);
      overlayCtx.strokeStyle = 'rgba(20, 28, 22, 0.42)';
      overlayCtx.stroke();
      overlayCtx.beginPath();
      overlayCtx.arc(hoverPoint.x, hoverPoint.y, 1.1, 0, Math.PI * 2);
      overlayCtx.fillStyle = 'rgba(251, 246, 233, 0.86)';
      overlayCtx.fill();
      overlayCtx.restore();
    }

    if (selection) drawSelectionOverlay();
  }

  function drawDraftDot(ctx, p, radius) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#f3ead6';
    ctx.fill();
    ctx.lineWidth = 1.2 / Math.max(0.2, view.scale);
    ctx.strokeStyle = '#b5874d';
    ctx.stroke();
    ctx.restore();
  }

  function drawShapeDraft(ctx) {
    const points = shapeDraft.points.slice();
    const cursor = shapeDraft.cursor;
    if (cursor) points.push(cursor);
    if (points.length >= 3) {
      const path = buildSmoothPath(points, true);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = toolSettings.shape.fill;
      ctx.fill(path);
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = toolSettings.shape.stroke;
      ctx.lineWidth = Math.max(1, toolSettings.shape.strokeWidth || 2);
      ctx.stroke(path);
      ctx.restore();
    } else if (points.length > 1) {
      const path = buildSmoothPath(points, false);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = toolSettings.shape.stroke;
      ctx.lineWidth = Math.max(1, toolSettings.shape.strokeWidth || 2);
      ctx.stroke(path);
      ctx.restore();
    }
    ctx.save();
    const r = 4.4 / Math.max(0.25, view.scale);
    shapeDraft.points.forEach(function (p, index) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, index === 0 ? r * 1.3 : r, 0, Math.PI * 2);
      ctx.fillStyle = index === 0 ? '#e9c78e' : '#f3ead6';
      ctx.fill();
      ctx.lineWidth = 1.3 / Math.max(0.25, view.scale);
      ctx.strokeStyle = '#8f6b3d';
      ctx.stroke();
    });
    ctx.restore();
  }

  function objectBounds(obj) {
    if (!obj) return null;
    if (obj.type === 'shape' || obj.type === 'stroke' || obj.type === 'erase' || obj.type === 'river' || obj.type === 'route') {
      if (!obj.points || !obj.points.length) return null;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      obj.points.forEach(function (p) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      });
      const pad = (obj.size || obj.width || obj.strokeWidth || 6) / 2 + 3;
      return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
    }
    if (obj.type === 'stamps') {
      if (!obj.items || !obj.items.length) return null;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      obj.items.forEach(function (item) {
        const s = item.size * 1.15;
        minX = Math.min(minX, item.x - s);
        minY = Math.min(minY, item.y - s);
        maxX = Math.max(maxX, item.x + s);
        maxY = Math.max(maxY, item.y + s * 1.35);
      });
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    }
    if (obj.type === 'text') {
      measureCtx.save();
      const family = FONT_STACKS[obj.font] || FONT_STACKS.sans;
      measureCtx.font = (obj.italic ? 'italic ' : '') + '500 ' + obj.size + 'px ' + family;
      const width = measureTrackedText(measureCtx, obj.text, obj.letterSpacing);
      measureCtx.restore();
      let x = obj.x;
      if (obj.align === 'center') x -= width / 2;
      else if (obj.align === 'right') x -= width;
      return { x: x - 3, y: obj.y - obj.size * 1.05, w: width + 6, h: obj.size * 1.42 };
    }
    if (obj.type === 'city') {
      const s = obj.size;
      let left = obj.x - s * 1.15;
      let top = obj.y - s * 1.15;
      let right = obj.x + s * 1.15;
      let bottom = obj.y + s * 1.7;
      if (obj.name) {
        measureCtx.save();
        measureCtx.font = '600 ' + obj.labelSize + 'px ' + FONT_STACKS.sans;
        const w = measureCtx.measureText(obj.name).width;
        measureCtx.restore();
        const layout = cityLabelLayout(obj);
        if (layout.align === 'left') {
          right = Math.max(right, layout.x + w);
        } else if (layout.align === 'right') {
          left = Math.min(left, layout.x - w);
        } else {
          left = Math.min(left, layout.x - w / 2);
          right = Math.max(right, layout.x + w / 2);
        }
        top = Math.min(top, layout.y - obj.labelSize);
        bottom = Math.max(bottom, layout.y + obj.labelSize * 0.35);
      }
      return { x: left, y: top, w: right - left, h: bottom - top };
    }
    return null;
  }

  function drawSelectionOverlay() {
    const selected = getSelectedRecord();
    if (!selected) return;
    const bounds = objectBounds(selected.object);
    if (!bounds) return;
    const x = view.x + bounds.x * view.scale;
    const y = view.y + bounds.y * view.scale;
    const w = bounds.w * view.scale;
    const h = bounds.h * view.scale;
    const pad = 5;
    overlayCtx.save();
    overlayCtx.strokeStyle = 'rgba(236, 199, 137, 0.92)';
    overlayCtx.lineWidth = 1;
    overlayCtx.setLineDash([5, 4]);
    overlayCtx.strokeRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    overlayCtx.setLineDash([]);
    overlayCtx.fillStyle = '#e8c88e';
    const handles = [
      [x - pad, y - pad], [x + w + pad, y - pad],
      [x - pad, y + h + pad], [x + w + pad, y + h + pad]
    ];
    handles.forEach(function (handle) {
      overlayCtx.fillRect(handle[0] - 2.5, handle[1] - 2.5, 5, 5);
    });
    const label = TYPE_LABELS[selected.object.type] || '对象';
    const text = label + '  ·  ' + selected.layer.name;
    overlayCtx.font = '500 10px ' + FONT_STACKS.sans;
    const textWidth = overlayCtx.measureText(text).width;
    let chipX = x - pad;
    let chipY = y - pad - 24;
    if (chipY < 8) chipY = y + h + pad + 7;
    overlayCtx.fillStyle = 'rgba(21, 31, 25, 0.94)';
    overlayCtx.strokeStyle = 'rgba(203, 163, 106, 0.45)';
    overlayCtx.lineWidth = 1;
    const chipW = textWidth + 18;
    const chipH = 20;
    overlayCtx.beginPath();
    overlayCtx.rect(chipX, chipY, chipW, chipH);
    overlayCtx.fill();
    overlayCtx.stroke();
    overlayCtx.fillStyle = '#d8c3a1';
    overlayCtx.textAlign = 'left';
    overlayCtx.textBaseline = 'middle';
    overlayCtx.fillText(text, chipX + 9, chipY + chipH / 2 + 0.5);
    overlayCtx.restore();
  }

  function requestDraw(mapNeeded) {
    if (mapNeeded !== false) mapRenderNeeded = true;
    if (renderScheduled) return;
    renderScheduled = true;
    window.requestAnimationFrame(function () {
      renderScheduled = false;
      if (mapRenderNeeded) {
        drawScreen();
        mapRenderNeeded = false;
      }
      drawOverlayScreen();
    });
  }

  /* ============================================================
     Viewport
     ============================================================ */
  function fitToScreen(redraw) {
    const rect = dom.stage.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const marginX = w < 700 ? 18 : 26;
    const marginY = h < 600 ? 18 : 28;
    const scale = Math.max(0.08, Math.min((w - marginX * 2) / W, (h - marginY * 2) / H));
    view.scale = scale;
    view.x = (w - W * scale) / 2;
    view.y = (h - H * scale) / 2;
    updateZoomLabel();
    if (redraw !== false) requestDraw(true);
  }

  function constrainView() {
    const rect = dom.stage.getBoundingClientRect();
    const mw = W * view.scale;
    const mh = H * view.scale;
    const margin = 80;
    if (mw <= rect.width) {
      view.x = (rect.width - mw) / 2;
    } else {
      view.x = clamp(view.x, rect.width - mw - margin, margin);
    }
    if (mh <= rect.height) {
      view.y = (rect.height - mh) / 2;
    } else {
      view.y = clamp(view.y, rect.height - mh - margin, margin);
    }
  }

  function setZoom(nextScale, anchorX, anchorY) {
    const rect = dom.stage.getBoundingClientRect();
    const ax = anchorX == null ? rect.width / 2 : anchorX;
    const ay = anchorY == null ? rect.height / 2 : anchorY;
    const wx = (ax - view.x) / view.scale;
    const wy = (ay - view.y) / view.scale;
    const newScale = clamp(nextScale, 0.1, 3.5);
    view.scale = newScale;
    view.x = ax - wx * newScale;
    view.y = ay - wy * newScale;
    constrainView();
    updateZoomLabel();
    requestDraw(true);
  }

  function updateZoomLabel() {
    dom.zoomValue.textContent = Math.round(view.scale * 100) + '%';
  }

  function pointerScreen(e) {
    const rect = dom.stage.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function screenToWorld(p) {
    return {
      x: (p.x - view.x) / view.scale,
      y: (p.y - view.y) / view.scale
    };
  }

  function worldToScreen(p) {
    return {
      x: view.x + p.x * view.scale,
      y: view.y + p.y * view.scale
    };
  }

  function pointInMap(p) {
    return p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H;
  }

  function updateReadout(world) {
    if (!world || !pointInMap(world)) {
      dom.readoutText.textContent = '就绪';
      return;
    }
    const lon = (world.x / W) * 360 - 180;
    const lat = 90 - (world.y / H) * 180;
    function dms(value) {
      const abs = Math.abs(value);
      const degrees = Math.floor(abs);
      const minutes = Math.round((abs - degrees) * 60);
      if (minutes === 60) return (degrees + 1) + '° 00′';
      return degrees + '° ' + String(minutes).padStart(2, '0') + '′';
    }
    const ew = lon >= 0 ? '东经 ' : '西经 ';
    const ns = lat >= 0 ? '北纬 ' : '南纬 ';
    dom.readoutText.textContent = ew + dms(lon) + ' · ' + ns + dms(lat);
  }

  /* ============================================================
     History
     ============================================================ */
  function updateHistoryButtons() {
    dom.undoBtn.disabled = historyUndo.length === 0;
    dom.redoBtn.disabled = historyRedo.length === 0;
  }

  function pushHistory(label, undoFn, redoFn) {
    historyUndo.push({ label: label, undo: undoFn, redo: redoFn });
    if (historyUndo.length > MAX_HISTORY) historyUndo.shift();
    historyRedo = [];
    updateHistoryButtons();
    markDirty();
  }

  function afterHistoryChange() {
    selection = null;
    shapeDraft = null;
    riverDraft = null;
    stampDraft = null;
    interaction = null;
    spaceDown = false;
    dom.stage.classList.remove('is-panning', 'is-space-pan');
    if (!getLayer(activeLayerId)) {
      activeLayerId = docState.layers.length ? docState.layers[docState.layers.length - 1].id : null;
    }
    renderLayerList();
    renderLayerProps();
    updateHeader();
    renderToolOptions();
    updateHints();
    updateHistoryButtons();
    syncSettingsUI();
    requestDraw(true);
    markDirty();
    queueThumbnails();
  }

  function undo() {
    if (!historyUndo.length) {
      showToast('还没有可撤销的操作');
      return;
    }
    closeInlineEditor(false);
    const entry = historyUndo.pop();
    entry.undo();
    historyRedo.push(entry);
    afterHistoryChange();
  }

  function redo() {
    if (!historyRedo.length) {
      showToast('还没有可重做的操作');
      return;
    }
    closeInlineEditor(false);
    const entry = historyRedo.pop();
    entry.redo();
    historyUndo.push(entry);
    afterHistoryChange();
  }

  /* ============================================================
     Object / layer mutation helpers
     ============================================================ */
  function ensureDrawableLayer() {
    const layer = getActiveLayer();
    if (!layer) {
      showToast('请先选择一个图层', 'error');
      return null;
    }
    if (!layer.visible) {
      showToast('「' + layer.name + '」处于隐藏状态，请先显示图层', 'error');
      return null;
    }
    if (layer.locked) {
      showToast('「' + layer.name + '」已锁定，请先解锁', 'error');
      return null;
    }
    return layer;
  }

  function updateLayerCounts() {
    if (!docState) return;
    docState.layers.forEach(function (layer) {
      $$('[data-count-for="' + layer.id + '"]').forEach(function (el) {
        el.textContent = layer.objects.length + ' 项';
      });
    });
  }

  function drawNewObject(runtime, obj) {
    if (!runtime) return;
    drawObject(runtime.ctx, obj);
  }

  function commitAddedObjects(layer, objects, label) {
    if (!layer || !objects.length) return;
    const runtime = layerRuntimes.get(layer.id);
    objects.forEach(function (obj) { drawNewObject(runtime, obj); });
    const index = layer.objects.length;
    layer.objects.push.apply(layer.objects, objects);
    const ids = objects.map(function (o) { return o.id; });
    pushHistory(label,
      function () {
        layer.objects = layer.objects.filter(function (o) { return ids.indexOf(o.id) < 0; });
        renderLayerCache(layer);
        updateLayerCounts();
      },
      function () {
        const insertAt = Math.min(index, layer.objects.length);
        layer.objects.splice.apply(layer.objects, [insertAt, 0].concat(objects));
        renderLayerCache(layer);
        updateLayerCounts();
      }
    );
    queueThumbnails();
    updateLayerCounts();
    requestDraw(true);
    if (activeTool === 'select') renderToolOptions();
  }

  function commitBrushObject(layer, obj, label) {
    const index = layer.objects.findIndex(function (o) { return o.id === obj.id; });
    pushHistory(label || '笔刷笔触',
      function () {
        layer.objects = layer.objects.filter(function (o) { return o.id !== obj.id; });
        renderLayerCache(layer);
        updateLayerCounts();
      },
      function () {
        if (layer.objects.some(function (o) { return o.id === obj.id; })) return;
        const insertAt = Math.min(index < 0 ? layer.objects.length : index, layer.objects.length);
        layer.objects.splice(insertAt, 0, obj);
        renderLayerCache(layer);
        updateLayerCounts();
      }
    );
    queueThumbnails();
    updateLayerCounts();
    requestDraw(true);
  }

  function replaceObject(layer, oldObj, newObj) {
    const index = layer.objects.findIndex(function (o) { return o.id === oldObj.id; });
    if (index < 0) return;
    layer.objects[index] = newObj;
    renderLayerCache(layer);
    return index;
  }

  function commitReplaceObject(layer, before, after, label) {
    const index = layer.objects.findIndex(function (o) { return o.id === before.id; });
    if (index < 0) return;
    layer.objects[index] = after;
    renderLayerCache(layer);
    pushHistory(label,
      function () {
        const currentIndex = layer.objects.findIndex(function (o) { return o.id === before.id; });
        if (currentIndex >= 0) layer.objects[currentIndex] = before;
        renderLayerCache(layer);
      },
      function () {
        const currentIndex = layer.objects.findIndex(function (o) { return o.id === after.id; });
        if (currentIndex >= 0) layer.objects[currentIndex] = after;
        renderLayerCache(layer);
      }
    );
    queueThumbnails();
    requestDraw(true);
  }

  function deleteSelected() {
    const selected = getSelectedRecord();
    if (!selected) {
      showToast('请先选择一个对象');
      return;
    }
    const layer = selected.layer;
    const obj = selected.object;
    const index = layer.objects.findIndex(function (o) { return o.id === obj.id; });
    if (index < 0) return;
    const removed = layer.objects.splice(index, 1)[0];
    selection = null;
    renderLayerCache(layer);
    pushHistory('删除对象',
      function () {
        layer.objects.splice(Math.min(index, layer.objects.length), 0, removed);
        renderLayerCache(layer);
        updateLayerCounts();
      },
      function () {
        layer.objects = layer.objects.filter(function (o) { return o.id !== removed.id; });
        selection = null;
        renderLayerCache(layer);
        updateLayerCounts();
      }
    );
    updateLayerCounts();
    renderToolOptions();
    updateHints();
    requestDraw(true);
    showToast('对象已删除，可按 Ctrl+Z 恢复');
  }

  function duplicateSelected() {
    const selected = getSelectedRecord();
    if (!selected) {
      showToast('请先选择一个对象');
      return;
    }
    const layer = selected.layer;
    const copy = translateObject(selected.object, 24, 24);
    copy.id = uid('obj');
    commitAddedObjects(layer, [copy], '复制对象');
    selection = { layerId: layer.id, objectId: copy.id };
    renderToolOptions();
    requestDraw(false);
    showToast('已复制所选对象');
  }

  function translateObject(obj, dx, dy) {
    const copy = deepClone(obj);
    if (copy.points) {
      copy.points.forEach(function (p) { p.x += dx; p.y += dy; });
    }
    if (copy.items) {
      copy.items.forEach(function (item) { item.x += dx; item.y += dy; });
    }
    if (copy.type === 'text' || copy.type === 'city') {
      copy.x += dx;
      copy.y += dy;
    }
    return copy;
  }

  /* ============================================================
     Layers panel
     ============================================================ */
  function renderLayerList() {
    if (!docState) return;
    if (!getLayer(activeLayerId) && docState.layers.length) {
      activeLayerId = docState.layers[docState.layers.length - 1].id;
    }
    const ordered = docState.layers.slice().reverse();
    const html = ordered.map(function (layer) {
      const active = layer.id === activeLayerId;
      return '<div class="layer-row' + (active ? ' is-active' : '') + (layer.visible ? '' : ' is-hidden') +
        '" data-layer-id="' + layer.id + '" role="listitem" draggable="true">' +
        '<span class="layer-grip" title="拖动排序">' + icon('grip', 13) + '</span>' +
        '<button class="layer-eye" data-action="toggle-visible" title="' + (layer.visible ? '隐藏图层' : '显示图层') + '">' +
        icon(layer.visible ? 'eye' : 'eye-off', 14) + '</button>' +
        '<span class="layer-thumb-wrap"><canvas data-thumb-for="' + layer.id + '"></canvas></span>' +
        '<span class="layer-info">' +
        '<input class="layer-name" value="' + escapeHtml(layer.name) + '" readonly tabindex="-1" aria-label="图层名称">' +
        '<span class="layer-meta">' + icon(layer.icon || 'layers', 10) +
        '<span data-count-for="' + layer.id + '">' + layer.objects.length + ' 项</span>' +
        '<span class="meta-dot"></span><span>' + (layer.locked ? '已锁定' : '可编辑') + '</span></span>' +
        '</span>' +
        '<button class="layer-lock' + (layer.locked ? ' is-locked' : '') + '" data-action="toggle-lock" title="' +
        (layer.locked ? '解锁图层' : '锁定图层') + '">' + icon(layer.locked ? 'lock' : 'unlock', 13) + '</button>' +
        '</div>';
    }).join('');
    dom.layerList.innerHTML = (html || '<div class="layer-empty">还没有图层</div>') +
      '<div class="layer-list-note"><span>' + icon('layers', 13) + '</span>拖动图层可调整叠放顺序<br>上层的笔墨会覆盖下层</div>';
    dom.layerCount.textContent = docState.layers.length + ' 层';
    updateLayerCounts();
    window.setTimeout(refreshAllThumbnails, 0);
  }

  function refreshAllThumbnails() {
    if (!docState) return;
    docState.layers.forEach(function (layer) {
      const canvas = dom.layerList.querySelector('[data-thumb-for="' + layer.id + '"]');
      if (!canvas) return;
      const runtime = layerRuntimes.get(layer.id);
      canvas.width = 96;
      canvas.height = 60;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 96, 60);
      if (runtime) ctx.drawImage(runtime.canvas, 0, 0, W, H, 0, 0, 96, 60);
    });
  }

  function queueThumbnails() {
    if (thumbTimer) return;
    thumbTimer = window.setTimeout(function () {
      thumbTimer = null;
      refreshAllThumbnails();
    }, 100);
  }

  function renderLayerProps() {
    const layer = getActiveLayer();
    if (!layer) {
      dom.layerProps.innerHTML = '<div class="layer-props-empty">选择一个图层以调整属性。</div>';
      return;
    }
    const index = getLayerIndex(layer.id);
    const isTop = index === docState.layers.length - 1;
    const isBottom = index === 0;
    const blendOptions = BLEND_OPTIONS.map(function (option) {
      return '<option value="' + option.value + '"' + (layer.blend === option.value ? ' selected' : '') + '>' + option.label + '</option>';
    }).join('');
    dom.layerProps.innerHTML =
      '<div class="props-head">' +
      '<span class="props-title">图层属性 · ' + escapeHtml(layer.name) + '</span>' +
      '<div class="mini-actions">' +
      '<button class="mini-btn" data-action="move-up" title="上移一层"' + (isTop ? ' disabled' : '') + '>' + icon('arrow-up', 13) + '</button>' +
      '<button class="mini-btn" data-action="move-down" title="下移一层"' + (isBottom ? ' disabled' : '') + '>' + icon('arrow-down', 13) + '</button>' +
      '<button class="mini-btn" data-action="duplicate-layer" title="复制图层">' + icon('copy', 13) + '</button>' +
      '<button class="mini-btn danger" data-action="delete-layer" title="删除图层">' + icon('trash', 13) + '</button>' +
      '</div></div>' +
      '<div class="prop-row"><span>混合模式</span><select class="mini-select" id="blendSelect">' + blendOptions + '</select></div>' +
      '<div class="prop-row"><span>不透明度</span><span class="prop-range"><input id="layerOpacity" type="range" min="0" max="1" step="0.01" value="' +
      layer.opacity + '" style="--fill:' + Math.round(layer.opacity * 100) + '%"><b>' + Math.round(layer.opacity * 100) + '%</b></span></div>';

    const blend = $('#blendSelect');
    blend.addEventListener('change', function () {
      const before = layer.blend;
      const after = blend.value;
      if (before === after) return;
      layer.blend = after;
      pushHistory('更改混合模式',
        function () { layer.blend = before; renderLayerProps(); requestDraw(true); },
        function () { layer.blend = after; renderLayerProps(); requestDraw(true); }
      );
      requestDraw(true);
    });

    const opacity = $('#layerOpacity');
    let opacityStart = layer.opacity;
    let opacityHistorical = layer.opacity;
    opacity.addEventListener('pointerdown', function () { opacityStart = layer.opacity; });
    opacity.addEventListener('input', function () {
      layer.opacity = clamp(Number(opacity.value), 0, 1);
      const label = opacity.parentElement.querySelector('b');
      if (label) label.textContent = Math.round(layer.opacity * 100) + '%';
      opacity.style.setProperty('--fill', Math.round(layer.opacity * 100) + '%');
      requestDraw(true);
    });
    opacity.addEventListener('change', function () {
      if (Math.abs(opacityStart - layer.opacity) > 0.005) {
        const before = opacityStart;
        const after = layer.opacity;
        pushHistory('调整图层不透明度',
          function () { layer.opacity = before; renderLayerProps(); requestDraw(true); },
          function () { layer.opacity = after; renderLayerProps(); requestDraw(true); }
        );
      }
      opacityStart = layer.opacity;
      opacityHistorical = layer.opacity;
    });
  }

  function selectLayer(id, options) {
    if (!getLayer(id)) return;
    const changed = activeLayerId !== id;
    activeLayerId = id;
    if (!options || !options.keepSelection) {
      if (selection && selection.layerId !== id) selection = null;
    }
    $$('.layer-row', dom.layerList).forEach(function (row) {
      row.classList.toggle('is-active', row.dataset.layerId === id);
      if (row.dataset.layerId === id) {
        const name = $('.layer-name', row);
        if (name) name.value = getLayer(id).name;
      }
    });
    if (changed) {
      renderLayerProps();
      renderToolOptions();
      updateHints();
      requestDraw(false);
    }
  }

  function commitLayerOrder(newLayers, label) {
    const before = docState.layers.slice();
    if (newLayers.every(function (layer, index) { return layer.id === before[index].id; })) return;
    docState.layers = newLayers;
    pushHistory(label,
      function () {
        docState.layers = before;
      },
      function () {
        docState.layers = newLayers;
      }
    );
    renderLayerList();
    renderLayerProps();
    updateHeader();
    renderToolOptions();
    updateHints();
    requestDraw(true);
  }

  function moveLayer(direction) {
    const layer = getActiveLayer();
    if (!layer) return;
    const index = getLayerIndex(layer.id);
    const target = index + direction;
    if (target < 0 || target >= docState.layers.length) return;
    const next = docState.layers.slice();
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    commitLayerOrder(next, direction > 0 ? '上移图层' : '下移图层');
  }

  function addLayerFromPreset(presetKey) {
    activateSidebarTab('layers');
    const preset = LAYER_PRESETS.find(function (p) { return p.key === presetKey; }) || LAYER_PRESETS[LAYER_PRESETS.length - 1];
    const usedNames = docState.layers.map(function (l) { return l.name; });
    let name = preset.name;
    let counter = 2;
    while (usedNames.indexOf(name) >= 0) {
      name = preset.name + ' ' + counter;
      counter++;
    }
    const layer = {
      id: uid('layer'),
      name: name,
      icon: preset.icon,
      opacity: 1,
      blend: preset.blend || 'normal',
      visible: true,
      locked: false,
      objects: []
    };
    const insertAt = Math.max(0, getLayerIndex(activeLayerId) + 1);
    const previousActive = activeLayerId;
    docState.layers.splice(insertAt, 0, layer);
    createLayerRuntime(layer);
    activeLayerId = layer.id;
    selection = null;
    pushHistory('新建图层',
      function () {
        layerRuntimes.delete(layer.id);
        docState.layers = docState.layers.filter(function (l) { return l.id !== layer.id; });
        activeLayerId = previousActive;
        selection = null;
      },
      function () {
        docState.layers.splice(Math.min(insertAt, docState.layers.length), 0, layer);
        if (!layerRuntimes.has(layer.id)) createLayerRuntime(layer);
        activeLayerId = layer.id;
      }
    );
    closeLayerPopover();
    renderLayerList();
    renderLayerProps();
    updateHeader();
    renderToolOptions();
    updateHints();
    requestDraw(true);
    showToast('已添加「' + layer.name + '」图层', 'success');
  }

  function duplicateLayer() {
    const source = getActiveLayer();
    if (!source) return;
    const sourceObjects = deepClone(source.objects);
    sourceObjects.forEach(function (obj) { obj.id = uid('obj'); });
    const layer = {
      id: uid('layer'),
      name: source.name + ' 副本',
      icon: source.icon,
      opacity: source.opacity,
      blend: source.blend,
      visible: true,
      locked: false,
      objects: sourceObjects
    };
    const insertAt = getLayerIndex(source.id) + 1;
    const previousActive = activeLayerId;
    docState.layers.splice(insertAt, 0, layer);
    createLayerRuntime(layer);
    const runtime = layerRuntimes.get(layer.id);
    layer.objects.forEach(function (obj) { drawObject(runtime.ctx, obj); });
    activeLayerId = layer.id;
    selection = null;
    pushHistory('复制图层',
      function () {
        layerRuntimes.delete(layer.id);
        docState.layers = docState.layers.filter(function (l) { return l.id !== layer.id; });
        activeLayerId = previousActive;
        selection = null;
      },
      function () {
        docState.layers.splice(Math.min(insertAt, docState.layers.length), 0, layer);
        if (!layerRuntimes.has(layer.id)) {
          createLayerRuntime(layer);
          const rt = layerRuntimes.get(layer.id);
          layer.objects.forEach(function (obj) { drawObject(rt.ctx, obj); });
        }
        activeLayerId = layer.id;
      }
    );
    renderLayerList();
    renderLayerProps();
    updateHeader();
    renderToolOptions();
    updateHints();
    requestDraw(true);
    showToast('已复制图层，可用橡皮或选择工具继续修改', 'success');
  }

  function deleteLayer() {
    const layer = getActiveLayer();
    if (!layer) return;
    if (docState.layers.length <= 1) {
      showToast('至少需要保留一个图层', 'error');
      return;
    }
    const index = getLayerIndex(layer.id);
    const previousActive = activeLayerId;
    const fallbackId = docState.layers[index - 1] ? docState.layers[index - 1].id : docState.layers[index + 1].id;
    docState.layers.splice(index, 1);
    layerRuntimes.delete(layer.id);
    activeLayerId = fallbackId;
    selection = null;
    pushHistory('删除图层',
      function () {
        docState.layers.splice(Math.min(index, docState.layers.length), 0, layer);
        if (!layerRuntimes.has(layer.id)) {
          createLayerRuntime(layer);
          const rt = layerRuntimes.get(layer.id);
          layer.objects.forEach(function (obj) { drawObject(rt.ctx, obj); });
        }
        activeLayerId = previousActive;
      },
      function () {
        docState.layers = docState.layers.filter(function (l) { return l.id !== layer.id; });
        layerRuntimes.delete(layer.id);
        activeLayerId = fallbackId;
        selection = null;
      }
    );
    renderLayerList();
    renderLayerProps();
    updateHeader();
    renderToolOptions();
    updateHints();
    requestDraw(true);
    showToast('图层已删除，可按 Ctrl+Z 恢复');
  }

  function toggleLayerVisibility(layer) {
    const before = layer.visible;
    layer.visible = !layer.visible;
    if (!layer.visible && selection && selection.layerId === layer.id) selection = null;
    pushHistory(before ? '隐藏图层' : '显示图层',
      function () { layer.visible = before; renderLayerList(); requestDraw(true); },
      function () { layer.visible = !before; renderLayerList(); requestDraw(true); }
    );
    renderLayerList();
    renderLayerProps();
    renderToolOptions();
    updateHints();
    requestDraw(true);
  }

  function toggleLayerLock(layer) {
    const before = layer.locked;
    layer.locked = !layer.locked;
    if (layer.locked && selection && selection.layerId === layer.id) selection = null;
    pushHistory(before ? '解锁图层' : '锁定图层',
      function () { layer.locked = before; renderLayerList(); renderLayerProps(); },
      function () { layer.locked = !before; renderLayerList(); renderLayerProps(); }
    );
    renderLayerList();
    renderLayerProps();
    renderToolOptions();
    updateHints();
  }

  function beginLayerRename(input) {
    const row = input.closest('.layer-row');
    if (!row) return;
    input.removeAttribute('readonly');
    input.dataset.original = input.value;
    row.classList.add('is-editing');
    input.focus();
    input.select();
  }

  function finishLayerRename(input, cancelled) {
    if (!input || input.hasAttribute('readonly')) return;
    const row = input.closest('.layer-row');
    const layer = row ? getLayer(row.dataset.layerId) : null;
    if (!layer) return;
    const original = input.dataset.original || layer.name;
    let next = input.value.trim().slice(0, 40);
    if (cancelled) next = original;
    input.setAttribute('readonly', '');
    if (row) row.classList.remove('is-editing');
    if (!next) {
      input.value = original;
      return;
    }
    input.value = next;
    if (next === original) return;
    layer.name = next;
    pushHistory('重命名图层',
      function () { layer.name = original; renderLayerList(); renderLayerProps(); updateHints(); },
      function () { layer.name = next; renderLayerList(); renderLayerProps(); updateHints(); }
    );
    renderLayerProps();
    renderToolOptions();
    updateHints();
  }

  /* ============================================================
     Layer popover
     ============================================================ */
  function openLayerPopover() {
    dom.layerPopover.innerHTML = '<div class="popover-head">添加一张新图层</div>' +
      LAYER_PRESETS.map(function (preset) {
        return '<button class="preset-item" data-preset="' + preset.key + '">' +
          '<span class="preset-icon">' + icon(preset.icon, 16) + '</span>' +
          '<span class="preset-copy"><span class="preset-name">' + escapeHtml(preset.label) + '</span>' +
          '<span class="preset-desc">' + escapeHtml(preset.desc) + '</span></span></button>';
      }).join('');
    const rect = dom.addLayerBtn.getBoundingClientRect();
    dom.layerPopover.hidden = false;
    const popWidth = 274;
    let left = rect.right - popWidth;
    left = clamp(left, 10, window.innerWidth - popWidth - 10);
    let top = rect.bottom + 8;
    const popHeight = Math.min(520, window.innerHeight - top - 12);
    if (top + dom.layerPopover.offsetHeight > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - popHeight - 10);
    }
    dom.layerPopover.style.left = left + 'px';
    dom.layerPopover.style.top = top + 'px';
    // The first frame is used only for sizing.
    dom.layerPopover.style.maxHeight = Math.max(240, window.innerHeight - top - 20) + 'px';
  }

  function closeLayerPopover() {
    dom.layerPopover.hidden = true;
  }

  /* ============================================================
     Tool rail and options
     ============================================================ */
  function buildToolRail() {
    let html = '';
    TOOL_GROUPS.forEach(function (group, groupIndex) {
      if (groupIndex > 0) html += '<div class="rail-sep"></div>';
      html += '<div class="rail-group">';
      group.forEach(function (id) {
        const tool = TOOL_DEFS[id];
        html += '<button class="tool-btn" data-tool="' + id + '" title="' + tool.name + ' (' + tool.shortcut + ')">' +
          icon(tool.icon, 20) +
          '<span class="tool-label">' + tool.name + '</span>' +
          '<span class="tool-shortcut">' + tool.shortcut + '</span>' +
          '</button>';
      });
      html += '</div>';
    });
    html += '<div class="rail-spacer"></div><div class="rail-version">ATLAS · 1.0</div>';
    dom.toolRail.innerHTML = html;
  }

  function setTool(id) {
    if (!TOOL_DEFS[id]) return;
    if (interaction && interaction.type !== 'pan') return;
    closeAppMenu();
    if (inlineState) closeInlineEditor(false);
    cancelDrafts();
    activeTool = id;
    dom.stage.dataset.tool = id;
    $$('.tool-btn', dom.toolRail).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.tool === id);
    });
    renderToolOptions();
    updateHints();
    requestDraw(false);
  }

  function colorGroup(label, key, current, palette) {
    const buttons = palette.map(function (color) {
      const active = color.toLowerCase() === String(current).toLowerCase();
      return '<button class="swatch' + (active ? ' is-active' : '') + '" data-color="' + color + '" style="--swatch:' + color +
        '" title="' + color + '" aria-label="颜色 ' + color + '"></button>';
    }).join('');
    const customActive = palette.map(function (c) { return c.toLowerCase(); }).indexOf(String(current).toLowerCase()) < 0;
    return '<div class="opt-group"><span class="opt-label">' + label + '</span><div class="swatch-row">' + buttons +
      '<label class="swatch swatch-custom' + (customActive ? ' is-active' : '') + '" style="background:' + escapeHtml(current) + '" title="自定义颜色">' +
      '<input type="color" data-key="' + key + '" value="' + escapeHtml(current) + '"></label></div></div>';
  }

  function rangeGroup(label, key, min, max, step, value) {
    const percent = ((value - min) / (max - min)) * 100;
    return '<label class="range-field"><span class="range-label"><span>' + label + '</span><b data-value-for="' + key +
      '">' + formatRangeValue(key, value) + '</b></span>' +
      '<input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step +
      '" value="' + value + '" style="--fill:' + clamp(percent, 0, 100) + '%"></label>';
  }

  function segGroup(label, key, options, value) {
    return '<div class="opt-group"><span class="opt-label">' + label + '</span><div class="seg">' +
      options.map(function (option) {
        return '<button data-key="' + key + '" data-value="' + option.value + '"' +
          (String(option.value) === String(value) ? ' class="is-active"' : '') + '>' + option.label + '</button>';
      }).join('') + '</div></div>';
  }

  function selectGroup(label, key, options, value) {
    return '<div class="opt-group"><span class="opt-label">' + label + '</span><select class="mini-select" data-key="' + key + '">' +
      options.map(function (option) {
        return '<option value="' + option.value + '"' + (String(option.value) === String(value) ? ' selected' : '') + '>' +
          option.label + '</option>';
      }).join('') + '</select></div>';
  }

  function layerBadge() {
    const layer = getActiveLayer();
    if (!layer) return '';
    return '<span class="layer-badge">绘制于 <b>' + escapeHtml(layer.name) + '</b></span>';
  }

  function optionHead(toolId) {
    const tool = TOOL_DEFS[toolId];
    return '<div class="to-head"><span class="to-icon">' + icon(tool.icon, 17) + '</span>' +
      '<span class="to-heading"><span class="to-title">' + tool.name + '</span>' +
      '<span class="to-sub">' + tool.sub + '</span></span></div>';
  }

  function renderToolOptions() {
    if (!docState) return;
    let html = '';
    const tool = activeTool;
    if (tool === 'select') {
      const selected = getSelectedRecord();
      html += optionHead(tool);
      if (selected) {
        const obj = selected.object;
        const name = obj.type === 'text' ? obj.text : obj.type === 'city' ? (obj.name || '未命名城邦') : '';
        const label = TYPE_LABELS[obj.type] || '对象';
        html += '<div class="to-controls">' +
          '<div class="opt-group"><span class="opt-label">当前对象</span><span class="selected-chip">' +
          icon(obj.type === 'city' ? 'city' : obj.type === 'text' ? 'text' : obj.type === 'stamps' ? (obj.stampType === 'tree' ? 'tree' : 'mountain') : 'cursor', 12) +
          escapeHtml(label + (name ? ' · ' + name : '')) + '</span></div>' +
          '<button class="opt-btn" data-action="duplicate-object">' + icon('copy', 12) + '复制</button>' +
          '<button class="opt-btn danger" data-action="delete-object">' + icon('trash', 12) + '删除</button>' +
          '<span class="layer-badge">图层 <b>' + escapeHtml(selected.layer.name) + '</b></span>' +
          '</div>';
      } else {
        html += '<div class="to-controls"><span class="opt-note">单击画布中的笔迹、图章或文字进行选择；拖动可移动，双击文字或城邦可改名。</span></div>';
      }
      dom.toolOptions.innerHTML = html;
      return;
    }

    if (tool === 'hand') {
      html += optionHead(tool);
      html += '<div class="to-controls">' +
        '<button class="opt-btn primary" data-action="fit-view">' + icon('fit', 12) + '适应画布</button>' +
        '<button class="opt-btn" data-action="actual-size">1:1 显示</button>' +
        '<span class="opt-note">拖动平移画布 · 滚轮缩放 · 按住空格可快速平移</span>' +
        '</div>';
      dom.toolOptions.innerHTML = html;
      return;
    }

    const settings = toolSettings[tool];
    html += optionHead(tool);
    html += '<div class="to-controls">';
    if (tool === 'brush') {
      html += colorGroup('颜色', 'color', settings.color, PALETTES.ink);
      html += rangeGroup('笔触', 'size', 4, 160, 1, settings.size);
      html += rangeGroup('不透明度', 'opacity', 0.05, 1, 0.01, settings.opacity);
      html += segGroup('边缘', 'hardness', [
        { value: 0.12, label: '柔边' },
        { value: 0.5, label: '适中' },
        { value: 0.9, label: '硬边' }
      ], settings.hardness);
    } else if (tool === 'eraser') {
      html += rangeGroup('大小', 'size', 4, 220, 1, settings.size);
      html += rangeGroup('强度', 'opacity', 0.1, 1, 0.01, settings.opacity);
      html += segGroup('边缘', 'hardness', [
        { value: 0.16, label: '柔边' },
        { value: 0.5, label: '适中' },
        { value: 0.95, label: '硬边' }
      ], settings.hardness);
    } else if (tool === 'shape') {
      html += colorGroup('填充', 'fill', settings.fill, PALETTES.land);
      html += rangeGroup('描边', 'strokeWidth', 0, 8, 0.2, settings.strokeWidth);
      html += rangeGroup('不透明度', 'opacity', 0.1, 1, 0.01, settings.opacity);
    } else if (tool === 'river') {
      html += colorGroup('水色', 'color', settings.color, PALETTES.water);
      html += rangeGroup('河宽', 'width', 2, 32, 0.5, settings.width);
      html += rangeGroup('不透明度', 'opacity', 0.2, 1, 0.01, settings.opacity);
    } else if (tool === 'mountain') {
      html += colorGroup('墨色', 'color', settings.color, PALETTES.ink);
      html += rangeGroup('大小', 'size', 10, 60, 1, settings.size);
      html += rangeGroup('不透明度', 'opacity', 0.2, 1, 0.01, settings.opacity);
    } else if (tool === 'forest') {
      html += colorGroup('林色', 'color', settings.color, PALETTES.forest);
      html += rangeGroup('大小', 'size', 7, 34, 1, settings.size);
      html += rangeGroup('不透明度', 'opacity', 0.2, 1, 0.01, settings.opacity);
    } else if (tool === 'city') {
      html += selectGroup('样式', 'style', CITY_STYLES, settings.style);
      html += rangeGroup('大小', 'size', 10, 42, 1, settings.size);
      html += colorGroup('墨色', 'color', settings.color, PALETTES.city);
    } else if (tool === 'text') {
      html += selectGroup('字体', 'font', FONT_OPTIONS, settings.font);
      html += rangeGroup('字号', 'size', 10, 72, 1, settings.size);
      html += colorGroup('墨色', 'color', settings.color, PALETTES.ink);
      html += rangeGroup('字距', 'letterSpacing', 0, 16, 0.5, settings.letterSpacing);
    }
    html += layerBadge();
    html += '</div>';
    dom.toolOptions.innerHTML = html;
  }

  function updateOptionRange(input) {
    if (!input || input.type !== 'range') return;
    const key = input.dataset.key;
    const min = Number(input.min);
    const max = Number(input.max);
    const value = Number(input.value);
    const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;
    input.style.setProperty('--fill', clamp(percent, 0, 100) + '%');
    const label = dom.toolOptions.querySelector('[data-value-for="' + key + '"]');
    if (label) label.textContent = formatRangeValue(key, value);
  }

  function setCurrentSetting(key, value) {
    const settings = toolSettings[activeTool];
    if (!settings) return;
    settings[key] = value;
  }

  function syncSwatches(currentColor) {
    $$('.swatch-row', dom.toolOptions).forEach(function (row) {
      const custom = $('.swatch-custom', row);
      let matched = false;
      $$('.swatch[data-color]', row).forEach(function (swatch) {
        const active = swatch.dataset.color.toLowerCase() === String(currentColor).toLowerCase();
        swatch.classList.toggle('is-active', active);
        if (active) matched = true;
      });
      if (custom) {
        custom.classList.toggle('is-active', !matched);
        custom.style.background = currentColor;
        const input = $('input', custom);
        if (input && /^#[0-9a-fA-F]{6}$/.test(currentColor)) input.value = currentColor;
      }
    });
  }

  function handleToolOptionsEvent(event) {
    const colorButton = event.target.closest('.swatch[data-color]');
    if (colorButton) {
      const key = activeTool === 'shape' ? 'fill' : 'color';
      setCurrentSetting(key, colorButton.dataset.color);
      renderToolOptions();
      requestDraw(false);
      return;
    }
    const segButton = event.target.closest('.seg button');
    if (segButton) {
      const key = segButton.dataset.key;
      let value = segButton.dataset.value;
      if (/^-?\d+(\.\d+)?$/.test(value)) value = Number(value);
      setCurrentSetting(key, value);
      $$('button', segButton.parentElement).forEach(function (btn) {
        btn.classList.toggle('is-active', btn === segButton);
      });
      requestDraw(false);
      return;
    }
    const action = event.target.closest('[data-action]');
    if (action) {
      const name = action.dataset.action;
      if (name === 'delete-object') deleteSelected();
      else if (name === 'duplicate-object') duplicateSelected();
      else if (name === 'fit-view') fitToScreen();
      else if (name === 'actual-size') setZoom(1);
      return;
    }
    const select = event.target.closest('select[data-key]');
    if (select) {
      setCurrentSetting(select.dataset.key, select.value);
    }
  }

  function handleToolOptionsInput(event) {
    const colorInput = event.target.closest('input[type="color"][data-key]');
    if (colorInput) {
      const color = colorInput.value;
      setCurrentSetting(colorInput.dataset.key, color);
      syncSwatches(color);
      requestDraw(false);
      return;
    }
    const range = event.target.closest('input[type="range"][data-key]');
    if (range) {
      setCurrentSetting(range.dataset.key, Number(range.value));
      updateOptionRange(range);
      if (activeTool === 'brush' || activeTool === 'eraser') requestDraw(false);
    }
  }

  /* ============================================================
     Hints, header, settings
     ============================================================ */
  function hintForTool() {
    const layer = getActiveLayer();
    const layerName = layer ? escapeHtml(layer.name) : '';
    if (activeTool === 'select') {
      if (selection) return '拖动移动所选对象 · <kbd>Delete</kbd> 删除 · 双击文字或城邦可改名';
      return '单击选择对象 · 拖动移动 · <kbd>Delete</kbd> 删除';
    }
    if (activeTool === 'hand') return '拖动平移画布 · 滚轮缩放 · 按住 <kbd>空格</kbd> 快速平移';
    if (activeTool === 'brush') return '按住拖动绘制 · <kbd>[</kbd> / <kbd>]</kbd> 调整笔触 · 图层：<b>' + layerName + '</b>';
    if (activeTool === 'eraser') return '擦除当前图层笔迹 · <kbd>[</kbd> / <kbd>]</kbd> 调整大小 · 图层：<b>' + layerName + '</b>';
    if (activeTool === 'shape') {
      if (shapeDraft) return '已落 ' + shapeDraft.points.length + ' 点 · 点击起点或按 <kbd>Enter</kbd> 闭合 · <kbd>Esc</kbd> 取消';
      return '单击开始勾画 · 依次落点 · <kbd>Enter</kbd> 闭合 · 图层：<b>' + layerName + '</b>';
    }
    if (activeTool === 'river') {
      if (riverDraft) return '继续拖动，松开完成河流 · <kbd>Esc</kbd> 取消';
      return '按住拖动，从源头画向入海口 · 图层：<b>' + layerName + '</b>';
    }
    if (activeTool === 'mountain') return '按住拖动铺开山脊 · 单击放置一座山峰 · 图层：<b>' + layerName + '</b>';
    if (activeTool === 'forest') return '按住拖动种下林海 · 单击放置一丛树 · 图层：<b>' + layerName + '</b>';
    if (activeTool === 'city') return '单击放置城邦，随后可命名 · 图层：<b>' + layerName + '</b>';
    if (activeTool === 'text') return '单击写下地名 · <kbd>Enter</kbd> 确认 · 图层：<b>' + layerName + '</b>';
    return '';
  }

  function updateHints() {
    dom.toolHint.innerHTML = '<span class="hint-dot"></span><span>' + hintForTool() + '</span>';
  }

  function updateHeader() {
    if (!docState) return;
    const count = docState.layers.length;
    dom.docStats.textContent = W + ' × ' + H + ' · ' + count + ' 个图层';
    dom.layerCount.textContent = count + ' 层';
    document.title = 'Atlas Studio · ' + docState.title;
    if (document.activeElement !== dom.docTitle) dom.docTitle.value = docState.title;
  }

  function syncSettingsUI() {
    if (!docState) return;
    $$('.theme-btn', dom.themeRow).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.theme === docState.settings.theme);
    });
    dom.gridToggle.checked = docState.settings.grid;
    dom.frameToggle.checked = docState.settings.frame;
    dom.compassToggle.checked = docState.settings.compass;
  }

  /* ============================================================
     Inline editor
     ============================================================ */
  function positionInlineEditor(world) {
    const screen = worldToScreen(world);
    const stageRect = dom.stage.getBoundingClientRect();
    const width = 272;
    const height = 108;
    let left = screen.x + 14;
    let top = screen.y + 14;
    if (left + width > stageRect.width - 10) left = screen.x - width - 14;
    if (top + height > stageRect.height - 10) top = screen.y - height - 14;
    left = clamp(left, 10, stageRect.width - width - 10);
    top = clamp(top, 76, stageRect.height - height - 10);
    dom.inlineEditor.style.left = left + 'px';
    dom.inlineEditor.style.top = top + 'px';
  }

  function openInlineEditor(mode, data) {
    inlineState = { mode: mode, data: data };
    let label = '添加地名';
    let placeholder = '输入名称…';
    let value = '';
    if (mode === 'new-city') {
      label = '命名城邦 · 可留空';
      placeholder = '城邦名称';
    } else if (mode === 'edit-text') {
      label = '修改地名';
      value = data.obj.text || '';
    } else if (mode === 'edit-city') {
      label = '修改城邦名称';
      placeholder = '城邦名称';
      value = data.obj.name || '';
    }
    dom.inlineLabel.textContent = label;
    dom.inlineInput.placeholder = placeholder;
    dom.inlineInput.value = value;
    positionInlineEditor({ x: data.x, y: data.y });
    dom.inlineEditor.hidden = false;
    window.requestAnimationFrame(function () {
      dom.inlineInput.focus();
      dom.inlineInput.select();
    });
  }

  function closeInlineEditor(commit) {
    if (!inlineState) {
      dom.inlineEditor.hidden = true;
      return;
    }
    const state = inlineState;
    const value = dom.inlineInput.value.trim();
    inlineState = null;
    dom.inlineEditor.hidden = true;
    if (document.activeElement === dom.inlineInput) dom.inlineInput.blur();
    if (commit === false) return;
    if (state.mode === 'new-text') {
      if (!value) return;
      const layer = getLayer(state.data.layerId);
      if (!layer) return;
      const obj = {
        id: uid('obj'),
        type: 'text',
        text: value,
        x: state.data.x,
        y: state.data.y,
        size: state.data.size,
        color: state.data.color,
        opacity: 1,
        font: state.data.font,
        align: 'center',
        letterSpacing: state.data.letterSpacing,
        rotation: 0,
        italic: false
      };
      commitAddedObjects(layer, [obj], '添加地名');
      updateHints();
    } else if (state.mode === 'new-city') {
      const layer = getLayer(state.data.layerId);
      if (!layer) return;
      const obj = {
        id: uid('obj'),
        type: 'city',
        name: value,
        x: state.data.x,
        y: state.data.y,
        size: state.data.size,
        style: state.data.style,
        color: state.data.color,
        opacity: 1,
        labelSize: Math.max(14, state.data.size * 1.05)
      };
      commitAddedObjects(layer, [obj], '放置城邦');
      updateHints();
    } else if (state.mode === 'edit-text') {
      const layer = getLayer(state.data.layerId);
      const obj = layer ? getObjectById(layer, state.data.objectId) : null;
      if (!layer || !obj) return;
      if (!value) {
        showToast('地名不能为空', 'error');
        return;
      }
      const before = deepClone(obj);
      const after = deepClone(obj);
      after.text = value;
      commitReplaceObject(layer, before, after, '修改地名');
      renderToolOptions();
    } else if (state.mode === 'edit-city') {
      const layer = getLayer(state.data.layerId);
      const obj = layer ? getObjectById(layer, state.data.objectId) : null;
      if (!layer || !obj) return;
      const before = deepClone(obj);
      const after = deepClone(obj);
      after.name = value;
      commitReplaceObject(layer, before, after, '修改城邦名称');
      renderToolOptions();
    }
  }

  function handleInlineKeydown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      closeInlineEditor(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeInlineEditor(false);
    }
    event.stopPropagation();
  }

  /* ============================================================
     Selection + hit testing
     ============================================================ */
  function pointSegmentDistance(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - a.x, py - a.y);
    let t = ((px - a.x) * dx + (py - a.y) * dy) / len2;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
  }

  function pointInPolygon(x, y, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const xi = points[i].x;
      const yi = points[i].y;
      const xj = points[j].x;
      const yj = points[j].y;
      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function hitTestObject(obj, x, y, tolerance) {
    if (!obj) return false;
    if (obj.type === 'shape') {
      if (!obj.points || obj.points.length < 3) return false;
      if (obj.fill && pointInPolygon(x, y, obj.points)) return true;
      for (let i = 0; i < obj.points.length; i++) {
        const next = obj.points[(i + 1) % obj.points.length];
        if (pointSegmentDistance(x, y, obj.points[i], next) <= (obj.strokeWidth || 2) / 2 + tolerance) return true;
      }
      return false;
    }
    if (obj.type === 'stroke' || obj.type === 'erase' || obj.type === 'river' || obj.type === 'route') {
      if (!obj.points || obj.points.length < 2) return false;
      for (let i = 1; i < obj.points.length; i++) {
        if (pointSegmentDistance(x, y, obj.points[i - 1], obj.points[i]) <= (obj.size || obj.width || 4) / 2 + tolerance) return true;
      }
      return false;
    }
    if (obj.type === 'stamps') {
      if (!obj.items) return false;
      return obj.items.some(function (item) {
        return Math.hypot(x - item.x, y - item.y) <= item.size * 0.8 + tolerance;
      });
    }
    if (obj.type === 'text' || obj.type === 'city') {
      const bounds = objectBounds(obj);
      if (!bounds) return false;
      return x >= bounds.x - tolerance && x <= bounds.x + bounds.w + tolerance &&
        y >= bounds.y - tolerance && y <= bounds.y + bounds.h + tolerance;
    }
    return false;
  }

  function findObjectAt(world, tolerance) {
    for (let layerIndex = docState.layers.length - 1; layerIndex >= 0; layerIndex--) {
      const layer = docState.layers[layerIndex];
      if (!layer.visible || layer.locked) continue;
      for (let objIndex = layer.objects.length - 1; objIndex >= 0; objIndex--) {
        const obj = layer.objects[objIndex];
        if (obj.type === 'erase') continue;
        if (obj.type === 'shape' && obj.blur > 0 && !obj.stroke) continue;
        if (hitTestObject(obj, world.x, world.y, tolerance)) {
          return { layer: layer, object: obj };
        }
      }
    }
    return null;
  }

  function selectObject(layer, obj) {
    if (!layer || !obj) return;
    activeLayerId = layer.id;
    selection = { layerId: layer.id, objectId: obj.id };
    $$('.layer-row', dom.layerList).forEach(function (row) {
      row.classList.toggle('is-active', row.dataset.layerId === layer.id);
    });
    renderLayerProps();
    renderToolOptions();
    updateHints();
    requestDraw(false);
  }

  function clearSelection() {
    if (!selection) return;
    selection = null;
    renderToolOptions();
    updateHints();
    requestDraw(false);
  }

  function openSelectedEditor() {
    const selected = getSelectedRecord();
    if (!selected) return;
    if (selected.object.type === 'text') {
      openInlineEditor('edit-text', {
        x: selected.object.x,
        y: selected.object.y,
        layerId: selected.layer.id,
        objectId: selected.object.id,
        obj: selected.object
      });
    } else if (selected.object.type === 'city') {
      openInlineEditor('edit-city', {
        x: selected.object.x,
        y: selected.object.y,
        layerId: selected.layer.id,
        objectId: selected.object.id,
        obj: selected.object
      });
    }
  }

  /* ============================================================
     Pointer interactions
     ============================================================ */
  function makeBrushObject(tool, point) {
    const settings = toolSettings[tool];
    return {
      id: uid('obj'),
      type: tool === 'eraser' ? 'erase' : 'stroke',
      points: [point],
      color: tool === 'eraser' ? '#000000' : settings.color,
      size: settings.size,
      opacity: settings.opacity,
      hardness: settings.hardness
    };
  }

  function startPan(event) {
    const screen = pointerScreen(event);
    interaction = {
      type: 'pan',
      startScreen: screen,
      startView: { x: view.x, y: view.y }
    };
    dom.stage.classList.add('is-panning');
    dom.mapCanvas.setPointerCapture && dom.mapCanvas.setPointerCapture(event.pointerId);
    hoverPoint = null;
    requestDraw(false);
    event.preventDefault();
  }

  function beginBrushStroke(world, event) {
    const layer = ensureDrawableLayer();
    if (!layer) return;
    const tool = activeTool;
    const obj = makeBrushObject(tool, world);
    const runtime = layerRuntimes.get(layer.id);
    if (!runtime) return;
    layer.objects.push(obj);
    drawObject(runtime.ctx, obj);
    interaction = {
      type: tool === 'eraser' ? 'erase' : 'brush',
      layer: layer,
      object: obj,
      lastPoint: world,
      pointerId: event.pointerId
    };
    dom.mapCanvas.setPointerCapture && dom.mapCanvas.setPointerCapture(event.pointerId);
    requestDraw(true);
    event.preventDefault();
  }

  function beginRiver(world, event) {
    const layer = ensureDrawableLayer();
    if (!layer) return;
    riverDraft = {
      type: 'river',
      points: [world],
      layerId: layer.id
    };
    interaction = {
      type: 'river',
      layer: layer,
      pointerId: event.pointerId
    };
    dom.mapCanvas.setPointerCapture && dom.mapCanvas.setPointerCapture(event.pointerId);
    updateHints();
    requestDraw(false);
    event.preventDefault();
  }

  function makeStampItem(tool, point, baseSize) {
    const spread = tool === 'forest' ? 0.95 : 1.15;
    const seed = Math.floor(Math.random() * 2147483647);
    return {
      x: point.x + (Math.random() - 0.5) * baseSize * 0.2,
      y: point.y + (Math.random() - 0.5) * baseSize * 0.12,
      size: baseSize * (spread * 0.78 + Math.random() * 0.36),
      seed: seed
    };
  }

  function beginStamp(world, event) {
    const layer = ensureDrawableLayer();
    if (!layer) return;
    const tool = activeTool;
    const settings = toolSettings[tool];
    const baseSize = settings.size;
    const item = makeStampItem(tool, world, baseSize);
    stampDraft = {
      tool: tool,
      layerId: layer.id,
      color: settings.color,
      opacity: settings.opacity,
      items: [item],
      lastPoint: world,
      baseSize: baseSize,
      pointerId: event.pointerId
    };
    interaction = { type: 'stamp', layer: layer, pointerId: event.pointerId };
    dom.mapCanvas.setPointerCapture && dom.mapCanvas.setPointerCapture(event.pointerId);
    requestDraw(false);
    event.preventDefault();
  }

  function beginSelection(event, world) {
    const hit = findObjectAt(world, 8 / view.scale);
    if (!hit) {
      clearSelection();
      return;
    }
    selectObject(hit.layer, hit.object);
    interaction = {
      type: 'select-drag',
      layer: hit.layer,
      object: hit.object,
      original: deepClone(hit.object),
      startWorld: world,
      screenStart: pointerScreen(event),
      moved: false,
      pointerId: event.pointerId,
      index: hit.layer.objects.findIndex(function (o) { return o.id === hit.object.id; })
    };
    dom.mapCanvas.setPointerCapture && dom.mapCanvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function handleShapePointerDown(world, event) {
    if (!shapeDraft) {
      const layer = ensureDrawableLayer();
      if (!layer) return;
      shapeDraft = {
        points: [world],
        cursor: world,
        layerId: layer.id
      };
      updateHints();
      requestDraw(false);
      event.preventDefault();
      return;
    }
    const firstScreen = worldToScreen(shapeDraft.points[0]);
    const thisScreen = pointerScreen(event);
    if (shapeDraft.points.length >= 3 && Math.hypot(firstScreen.x - thisScreen.x, firstScreen.y - thisScreen.y) <= 12) {
      finishShape();
      event.preventDefault();
      return;
    }
    const last = shapeDraft.points[shapeDraft.points.length - 1];
    if (Math.hypot(world.x - last.x, world.y - last.y) > 3 / view.scale) {
      shapeDraft.points.push(world);
    }
    shapeDraft.cursor = world;
    updateHints();
    requestDraw(false);
    event.preventDefault();
  }

  function finishShape() {
    if (!shapeDraft) return;
    const draft = shapeDraft;
    if (draft.points.length < 3) {
      showToast('至少需要三个点才能闭合地块', 'error');
      return;
    }
    const layer = getLayer(draft.layerId);
    if (!layer || !layer.visible || layer.locked) {
      shapeDraft = null;
      updateHints();
      requestDraw(false);
      return;
    }
    const settings = toolSettings.shape;
    const obj = {
      id: uid('obj'),
      type: 'shape',
      points: draft.points.slice(),
      fill: settings.fill,
      stroke: settings.strokeWidth > 0 ? settings.stroke : null,
      strokeWidth: settings.strokeWidth,
      opacity: settings.opacity,
      texture: false,
      glow: true,
      blur: 0
    };
    shapeDraft = null;
    updateHints();
    commitAddedObjects(layer, [obj], '绘制地块');
    updateLayerCounts();
    requestDraw(true);
  }

  function cancelShape() {
    if (!shapeDraft) return;
    shapeDraft = null;
    updateHints();
    requestDraw(false);
  }

  function finishRiver() {
    if (!riverDraft) return;
    const draft = riverDraft;
    riverDraft = null;
    if (!draft.points.length || draft.points.length < 2) {
      updateHints();
      requestDraw(false);
      return;
    }
    const layer = getLayer(draft.layerId);
    if (!layer || !layer.visible || layer.locked) {
      updateHints();
      requestDraw(false);
      return;
    }
    const settings = toolSettings.river;
    const obj = {
      id: uid('obj'),
      type: 'river',
      points: draft.points.slice(),
      width: settings.width,
      color: settings.color,
      opacity: settings.opacity
    };
    commitAddedObjects(layer, [obj], '绘制河流');
    updateHints();
    requestDraw(true);
  }

  function finishStamps() {
    if (!stampDraft) return;
    const draft = stampDraft;
    stampDraft = null;
    const layer = getLayer(draft.layerId);
    if (!layer || !layer.visible || layer.locked) {
      requestDraw(false);
      return;
    }
    if (!draft.items.length) {
      requestDraw(false);
      return;
    }
    const obj = {
      id: uid('obj'),
      type: 'stamps',
      stampType: draft.tool === 'forest' ? 'tree' : 'mountain',
      items: draft.items.slice(),
      color: draft.color,
      opacity: draft.opacity
    };
    commitAddedObjects(layer, [obj], draft.tool === 'forest' ? '绘制森林' : '绘制山脉');
    requestDraw(true);
  }

  function handlePointerDown(event) {
    if (!docState) return;
    if (dom.modalBackdrop.hidden === false) return;
    if (event.button !== 0 && event.button !== 1) return;
    closeLayerPopover();
    if (inlineState) {
      closeInlineEditor(true);
      event.preventDefault();
      return;
    }
    if (event.button === 1 || spaceDown || activeTool === 'hand') {
      startPan(event);
      return;
    }
    if (event.button !== 0) return;
    const screen = pointerScreen(event);
    const world = screenToWorld(screen);
    updateReadout(world);
    if (!pointInMap(world)) return;

    if (activeTool === 'select') {
      beginSelection(event, world);
      return;
    }
    if (activeTool === 'brush' || activeTool === 'eraser') {
      beginBrushStroke(world, event);
      return;
    }
    if (activeTool === 'shape') {
      handleShapePointerDown(world, event);
      return;
    }
    if (activeTool === 'river') {
      beginRiver(world, event);
      return;
    }
    if (activeTool === 'mountain' || activeTool === 'forest') {
      beginStamp(world, event);
      return;
    }
    if (activeTool === 'city') {
      const layer = ensureDrawableLayer();
      if (!layer) return;
      const settings = toolSettings.city;
      openInlineEditor('new-city', {
        x: world.x,
        y: world.y,
        layerId: layer.id,
        size: settings.size,
        style: settings.style,
        color: settings.color
      });
      event.preventDefault();
      return;
    }
    if (activeTool === 'text') {
      const layer = ensureDrawableLayer();
      if (!layer) return;
      const settings = toolSettings.text;
      openInlineEditor('new-text', {
        x: world.x,
        y: world.y,
        layerId: layer.id,
        size: settings.size,
        color: settings.color,
        font: settings.font,
        letterSpacing: settings.letterSpacing
      });
      event.preventDefault();
    }
  }

  function handlePointerMove(event) {
    const screen = pointerScreen(event);
    const world = screenToWorld(screen);
    hoverPoint = screen;
    updateReadout(world);

    if (interaction) {
      if (interaction.type === 'pan') {
        const dx = screen.x - interaction.startScreen.x;
        const dy = screen.y - interaction.startScreen.y;
        view.x = interaction.startView.x + dx;
        view.y = interaction.startView.y + dy;
        constrainView();
        requestDraw(true);
        return;
      }
      if (interaction.type === 'brush' || interaction.type === 'erase') {
        if (!pointInMap(world) && (world.x < 0 || world.y < 0 || world.x > W || world.y > H)) {
          // Keep the stroke on the sheet when the pointer slides past the edge.
          world.x = clamp(world.x, 0, W);
          world.y = clamp(world.y, 0, H);
        }
        const last = interaction.lastPoint;
        if (Math.hypot(world.x - last.x, world.y - last.y) < 0.45 / Math.max(0.2, view.scale)) return;
        const runtime = layerRuntimes.get(interaction.layer.id);
        if (runtime) {
          stampSegment(runtime.ctx, interaction.object, last, world, false);
          interaction.object.points.push({ x: world.x, y: world.y });
          interaction.lastPoint = { x: world.x, y: world.y };
          requestDraw(true);
        }
        return;
      }
      if (interaction.type === 'river') {
        if (!riverDraft) return;
        const last = riverDraft.points[riverDraft.points.length - 1];
        if (Math.hypot(world.x - last.x, world.y - last.y) > 2 / Math.max(0.2, view.scale)) {
          riverDraft.points.push({ x: clamp(world.x, 0, W), y: clamp(world.y, 0, H) });
          requestDraw(false);
        }
        return;
      }
      if (interaction.type === 'stamp') {
        if (!stampDraft) return;
        const dist = Math.hypot(world.x - stampDraft.lastPoint.x, world.y - stampDraft.lastPoint.y);
        const spacing = stampDraft.baseSize * (stampDraft.tool === 'forest' ? 0.78 : 0.58);
        if (dist >= spacing) {
          const item = makeStampItem(stampDraft.tool, world, stampDraft.baseSize);
          stampDraft.items.push(item);
          stampDraft.lastPoint = { x: world.x, y: world.y };
          requestDraw(false);
        }
        return;
      }
      if (interaction.type === 'select-drag') {
        const dx = world.x - interaction.startWorld.x;
        const dy = world.y - interaction.startWorld.y;
        if (!interaction.moved && Math.hypot(screen.x - interaction.screenStart.x, screen.y - interaction.screenStart.y) > 2.5) {
          interaction.moved = true;
        }
        if (!interaction.moved) return;
        const moved = translateObject(interaction.original, dx, dy);
        const index = interaction.layer.objects.findIndex(function (o) { return o.id === interaction.object.id; });
        if (index >= 0) {
          interaction.layer.objects[index] = moved;
          interaction.object = moved;
          renderLayerCache(interaction.layer);
          requestDraw(true);
        }
        return;
      }
    }

    if (shapeDraft) {
      shapeDraft.cursor = world;
      requestDraw(false);
      return;
    }

    if (activeTool === 'brush' || activeTool === 'eraser') {
      requestDraw(false);
    } else if (activeTool === 'select') {
      // Selection hover is intentionally quiet; cursor handles the rest.
    } else {
      requestDraw(false);
    }
  }

  function handlePointerUp(event) {
    if (!interaction) return;
    if (interaction.type === 'pan') {
      dom.stage.classList.remove('is-panning');
      interaction = null;
      requestDraw(false);
      return;
    }
    if (interaction.type === 'brush' || interaction.type === 'erase') {
      const finished = interaction;
      interaction = null;
      const label = finished.type === 'erase' ? '橡皮擦除' : '笔刷笔触';
      if (finished.object.points.length === 0) {
        finished.layer.objects = finished.layer.objects.filter(function (o) { return o.id !== finished.object.id; });
        renderLayerCache(finished.layer);
      } else {
        commitBrushObject(finished.layer, finished.object, label);
      }
      queueThumbnails();
      requestDraw(true);
      return;
    }
    if (interaction.type === 'river') {
      interaction = null;
      finishRiver();
      return;
    }
    if (interaction.type === 'stamp') {
      interaction = null;
      finishStamps();
      return;
    }
    if (interaction.type === 'select-drag') {
      const finished = interaction;
      interaction = null;
      if (finished.moved) {
        const after = finished.object;
        const before = finished.original;
        pushHistory('移动对象',
          function () {
            const index = finished.layer.objects.findIndex(function (o) { return o.id === before.id; });
            if (index >= 0) finished.layer.objects[index] = before;
            renderLayerCache(finished.layer);
          },
          function () {
            const index = finished.layer.objects.findIndex(function (o) { return o.id === after.id; });
            if (index >= 0) finished.layer.objects[index] = after;
            renderLayerCache(finished.layer);
          }
        );
        renderToolOptions();
        requestDraw(false);
      }
      return;
    }
  }

  function handlePointerCancel() {
    if (!interaction) return;
    if (interaction.type === 'brush' || interaction.type === 'erase') {
      const finished = interaction;
      interaction = null;
      commitBrushObject(finished.layer, finished.object, finished.type === 'erase' ? '橡皮擦除' : '笔刷笔触');
      requestDraw(true);
      return;
    }
    if (interaction.type === 'river') {
      interaction = null;
      finishRiver();
      return;
    }
    if (interaction.type === 'stamp') {
      interaction = null;
      finishStamps();
      return;
    }
    if (interaction.type === 'select-drag') {
      const finished = interaction;
      interaction = null;
      if (finished.moved) {
        pushHistory('移动对象',
          function () {
            const index = finished.layer.objects.findIndex(function (o) { return o.id === finished.original.id; });
            if (index >= 0) finished.layer.objects[index] = finished.original;
            renderLayerCache(finished.layer);
          },
          function () {
            const index = finished.layer.objects.findIndex(function (o) { return o.id === finished.object.id; });
            if (index >= 0) finished.layer.objects[index] = finished.object;
            renderLayerCache(finished.layer);
          }
        );
      }
      return;
    }
    interaction = null;
    dom.stage.classList.remove('is-panning');
  }

  function cancelDrafts() {
    if (shapeDraft) {
      shapeDraft = null;
      updateHints();
    }
    if (riverDraft) {
      riverDraft = null;
      updateHints();
    }
    if (stampDraft) {
      stampDraft = null;
    }
  }

  /* ============================================================
     Keyboard
     ============================================================ */
  function adjustToolSize(delta) {
    const tool = activeTool;
    if (tool === 'river') {
      toolSettings.river.width = clamp(toolSettings.river.width + delta * 0.8, 2, 32);
    } else if (tool === 'text') {
      toolSettings.text.size = clamp(toolSettings.text.size + delta, 10, 72);
    } else if (tool === 'city') {
      toolSettings.city.size = clamp(toolSettings.city.size + Math.ceil(delta / 2), 10, 42);
    } else if (toolSettings[tool] && typeof toolSettings[tool].size === 'number') {
      const max = tool === 'eraser' ? 220 : tool === 'mountain' ? 60 : tool === 'forest' ? 34 : 160;
      toolSettings[tool].size = clamp(toolSettings[tool].size + delta, 4, max);
    } else {
      return;
    }
    renderToolOptions();
    requestDraw(false);
  }

  function handleKeyDown(event) {
    if (modalSession) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal(false);
      }
      return;
    }
    if (!dom.inlineEditor.hidden) {
      return;
    }
    if (isTypingTarget(event.target)) return;
    const key = event.key;
    const lower = key.toLowerCase();
    const mod = event.ctrlKey || event.metaKey;

    if (openMenuKey) {
      if (key === 'Escape') {
        event.preventDefault();
        closeAppMenu();
      }
      return;
    }

    if (key === ' ' && !mod) {
      if (!spaceDown) {
        spaceDown = true;
        dom.stage.classList.add('is-space-pan');
      }
      event.preventDefault();
      return;
    }

    if (mod && lower === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && lower === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if (mod && lower === 's') {
      event.preventDefault();
      saveProjectFile();
      return;
    }
    if (mod && lower === 'o') {
      event.preventDefault();
      dom.importInput.click();
      return;
    }
    if (mod && lower === 'n') {
      event.preventDefault();
      startNewMap();
      return;
    }
    if (mod && lower === 'e') {
      event.preventDefault();
      exportPNG();
      return;
    }
    if (mod && lower === 'd') {
      if (selection) {
        event.preventDefault();
        duplicateSelected();
      }
      return;
    }
    if (mod) return;

    if (key === 'Delete' || key === 'Backspace') {
      if (selection) {
        event.preventDefault();
        deleteSelected();
      }
      return;
    }
    if (key === 'Escape') {
      if (shapeDraft) {
        cancelShape();
        event.preventDefault();
        return;
      }
      if (riverDraft) {
        riverDraft = null;
        if (interaction && interaction.type === 'river') interaction = null;
        updateHints();
        requestDraw(false);
        event.preventDefault();
        return;
      }
      if (stampDraft) {
        stampDraft = null;
        if (interaction && interaction.type === 'stamp') interaction = null;
        requestDraw(false);
        event.preventDefault();
        return;
      }
      if (selection) {
        clearSelection();
        event.preventDefault();
        return;
      }
      closeLayerPopover();
      setTool('brush');
      return;
    }
    if (key === 'Enter') {
      if (shapeDraft) {
        event.preventDefault();
        finishShape();
        return;
      }
    }
    if (key === '[') {
      event.preventDefault();
      adjustToolSize(-2);
      return;
    }
    if (key === ']') {
      event.preventDefault();
      adjustToolSize(2);
      return;
    }
    if (key === '0') {
      event.preventDefault();
      fitToScreen();
      return;
    }
    if (key === '1') {
      event.preventDefault();
      setZoom(1);
      return;
    }
    if (key === '?') {
      event.preventDefault();
      openHelp();
      return;
    }
    const shortcutMap = {
      v: 'select', h: 'hand', b: 'brush', e: 'eraser', g: 'shape',
      r: 'river', m: 'mountain', f: 'forest', c: 'city', t: 'text'
    };
    if (shortcutMap[lower]) {
      event.preventDefault();
      setTool(shortcutMap[lower]);
    }
  }

  function handleKeyUp(event) {
    if (event.key === ' ') {
      spaceDown = false;
      dom.stage.classList.remove('is-space-pan');
    }
  }

  /* ============================================================
     Inline text editing and modal wiring
     ============================================================ */
  function showModal(options) {
    modalSession = {
      onClose: options.onClose || null
    };
    dom.modalTitle.textContent = options.title || '';
    dom.modalBody.innerHTML = options.body || '';
    dom.modalActions.innerHTML = '';
    (options.actions || []).forEach(function (action) {
      const button = document.createElement('button');
      button.className = 'btn ' + (action.className || '');
      button.textContent = action.label;
      button.addEventListener('click', function () {
        closeModal(action.value == null ? null : action.value);
      });
      dom.modalActions.appendChild(button);
    });
    dom.modalBackdrop.hidden = false;
    hydrateIcons(dom.modalBody);
    window.setTimeout(function () {
      const first = dom.modalActions.querySelector('button');
      if (first) first.focus();
    }, 30);
  }

  function closeModal(value) {
    if (!modalSession) {
      dom.modalBackdrop.hidden = true;
      return;
    }
    const session = modalSession;
    modalSession = null;
    dom.modalBackdrop.hidden = true;
    if (session.onClose) session.onClose(value);
  }

  function confirmDialog(options) {
    return new Promise(function (resolve) {
      showModal({
        title: options.title || '请确认',
        body: '<p>' + (options.body || '') + '</p>',
        actions: [
          { label: options.cancelLabel || '取消', value: false, className: 'btn' },
          { label: options.confirmLabel || '继续', value: true, className: options.danger ? 'btn-danger' : 'btn-primary' }
        ],
        onClose: function (value) {
          resolve(value === true);
        }
      });
    });
  }

  function promptLoadSample() {
    confirmDialog({
      title: '载入示例地图？',
      body: '当前地图将被「艾瑟兰大陆」示例替换。未导出的内容会丢失。',
      confirmLabel: '载入示例',
      danger: true
    }).then(function (ok) {
      if (ok) loadDocument(createSampleWorld(), { tool: 'brush', toastText: '已载入示例地图', dirty: true });
    });
  }

  function openHelp() {
    closeLayerPopover();
    const body =
      '<div class="guide-lead">在图层上绘制海岸、山川与城邦，用混合模式和透明度叠出一张完整的世界地图。</div>' +
      '<div class="guide-section"><h4>快速上手</h4><div class="guide-tips">' +
      '<div class="guide-tip"><b>① 先画陆地</b>用「地块」连续点击勾勒海岸线，按 Enter 或点回起点闭合。</div>' +
      '<div class="guide-tip"><b>② 叠加细节</b>在山脉图层拖出山脊，在森林图层种下树丛，在城邦图层放下城市。</div>' +
      '<div class="guide-tip"><b>③ 管理图层</b>在图层面板中拖动排序，调整不透明度、混合模式，或锁定已经画好的内容。</div>' +
      '<div class="guide-tip"><b>④ 保存与导出</b>工程会自动保存在本机浏览器。使用「保存工程」下载 .json 备份，或导出高清 PNG。</div>' +
      '</div></div>' +
      '<div class="guide-section"><h4>快捷键</h4><div class="shortcut-grid">' +
      '<div class="shortcut"><span>选择 / 移动 / 笔刷</span><span><kbd>V</kbd> <kbd>H</kbd> <kbd>B</kbd></span></div>' +
      '<div class="shortcut"><span>橡皮 / 地块 / 河流</span><span><kbd>E</kbd> <kbd>G</kbd> <kbd>R</kbd></span></div>' +
      '<div class="shortcut"><span>山脉 / 森林 / 城邦 / 标注</span><span><kbd>M</kbd> <kbd>F</kbd> <kbd>C</kbd> <kbd>T</kbd></span></div>' +
      '<div class="shortcut"><span>撤销 / 重做</span><span><kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd></span></div>' +
      '<div class="shortcut"><span>调整笔触大小</span><span><kbd>[</kbd> <kbd>]</kbd></span></div>' +
      '<div class="shortcut"><span>平移 / 缩放</span><span><kbd>空格</kbd> / <kbd>滚轮</kbd></span></div>' +
      '<div class="shortcut"><span>删除所选 / 复制</span><span><kbd>Delete</kbd> / <kbd>Ctrl</kbd>+<kbd>D</kbd></span></div>' +
      '<div class="shortcut"><span>适应画布 / 实际大小</span><span><kbd>0</kbd> / <kbd>1</kbd></span></div>' +
      '</div></div>' +
      '<div class="guide-section"><h4>一点提示</h4><p>图层从下往上叠加；图层面板中越靠上的图层，会盖住下面的内容。用「选择」工具可以移动或删除已经画下的对象，双击文字与城邦可以直接修改。</p></div>' +
      '<div class="modal-footnote">工程存储在本机浏览器中 · 建议定期下载工程文件</div>';
    showModal({
      title: '使用指南',
      body: body,
      actions: [
        { label: '载入示例地图', value: 'sample', className: 'btn' },
        { label: '开始编辑', value: null, className: 'btn-primary' }
      ],
      onClose: function (value) {
        if (value === 'sample') promptLoadSample();
      }
    });
  }

  /* ============================================================
     Panels and application menus
     ============================================================ */
  function activateSidebarTab(name) {
    const tab = name === 'map' ? 'map' : 'layers';
    activeSidebarTab = tab;
    if (dom.sidebar) dom.sidebar.dataset.panel = tab;
    $$('[data-panel-tab]', dom.sidebar).forEach(function (btn) {
      const active = btn.dataset.panelTab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    $$('[data-panel-page]', dom.sidebar).forEach(function (page) {
      const active = page.dataset.panelPage === tab;
      page.hidden = !active;
      page.classList.toggle('is-active', active);
    });
    if (tab !== 'layers') closeLayerPopover();
  }

  const MENU_DEFS = {
    file: [
      { label: '新建地图', shortcut: 'Ctrl+N', action: 'new' },
      { sep: true },
      { label: '导入工程…', shortcut: 'Ctrl+O', action: 'import' },
      { label: '保存工程…', shortcut: 'Ctrl+S', action: 'save' },
      { label: '导出 PNG…', shortcut: 'Ctrl+E', action: 'export' }
    ],
    edit: [
      { label: '撤销', shortcut: 'Ctrl+Z', action: 'undo', enabled: function () { return historyUndo.length > 0; } },
      { label: '重做', shortcut: 'Ctrl+Shift+Z', action: 'redo', enabled: function () { return historyRedo.length > 0; } },
      { sep: true },
      { label: '复制所选对象', shortcut: 'Ctrl+D', action: 'duplicate-selection', enabled: function () { return !!selection; } },
      { label: '删除所选对象', shortcut: 'Delete', action: 'delete-selection', enabled: function () { return !!selection; } }
    ],
    layer: [
      { label: '新建图层…', action: 'add-layer' },
      { label: '复制当前图层', action: 'duplicate-layer', enabled: function () { return !!getActiveLayer(); } },
      { label: '删除当前图层', action: 'delete-layer', enabled: function () { return !!getActiveLayer() && docState.layers.length > 1; } }
    ],
    view: [
      { label: '适应画布', shortcut: '0', action: 'fit' },
      { label: '实际大小 100%', shortcut: '1', action: 'actual-size' },
      { sep: true },
      { label: '显示经纬网格', action: 'toggle-grid', checked: function () { return docState.settings.grid; } },
      { label: '显示画布边框', action: 'toggle-frame', checked: function () { return docState.settings.frame; } },
      { label: '显示指北与比例尺', action: 'toggle-compass', checked: function () { return docState.settings.compass; } }
    ],
    help: [
      { label: '使用指南', shortcut: '?', action: 'help' },
      { label: '载入示例地图…', action: 'sample' }
    ]
  };

  function closeAppMenu() {
    if (!openMenuKey) return;
    openMenuKey = null;
    if (dom.menuPopover) dom.menuPopover.hidden = true;
    $$('.menu-trigger', dom.menubar).forEach(function (btn) {
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  function openAppMenu(key, trigger) {
    if (!MENU_DEFS[key]) return;
    if (openMenuKey === key) {
      closeAppMenu();
      return;
    }
    closeAppMenu();
    const items = MENU_DEFS[key];
    let html = '';
    items.forEach(function (item) {
      if (item.sep) {
        html += '<div class="menu-sep"></div>';
        return;
      }
      const disabled = item.enabled ? !item.enabled() : false;
      const checked = item.checked ? !!item.checked() : false;
      html += '<button class="menu-item" data-menu-action="' + item.action + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="menu-label"><span class="menu-check">' + (checked ? '✓' : '') + '</span>' + escapeHtml(item.label) + '</span>' +
        (item.shortcut ? '<kbd>' + escapeHtml(item.shortcut) + '</kbd>' : '') +
        '</button>';
    });
    dom.menuPopover.innerHTML = html;
    dom.menuPopover.hidden = false;
    openMenuKey = key;
    $$('.menu-trigger', dom.menubar).forEach(function (btn) {
      const active = btn.dataset.menu === key;
      btn.classList.toggle('is-open', active);
      btn.setAttribute('aria-expanded', active ? 'true' : 'false');
    });
    const rect = trigger.getBoundingClientRect();
    const popRect = dom.menuPopover.getBoundingClientRect();
    let left = Math.min(rect.left, window.innerWidth - popRect.width - 8);
    let top = rect.bottom + 3;
    if (top + popRect.height > window.innerHeight - 8) top = Math.max(8, rect.top - popRect.height - 3);
    dom.menuPopover.style.left = Math.max(8, left) + 'px';
    dom.menuPopover.style.top = top + 'px';
  }

  function handleMenuAction(action) {
    closeAppMenu();
    switch (action) {
      case 'new': startNewMap(); break;
      case 'import': dom.importInput.click(); break;
      case 'save': saveProjectFile(); break;
      case 'export': exportPNG(); break;
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'duplicate-selection': if (selection) duplicateSelected(); break;
      case 'delete-selection': if (selection) deleteSelected(); break;
      case 'add-layer':
        if (isNarrow()) {
          dom.sidebar.classList.add('is-open');
          dom.sidebarToggle.setAttribute('aria-expanded', 'true');
        }
        activateSidebarTab('layers');
        openLayerPopover();
        break;
      case 'duplicate-layer': duplicateLayer(); break;
      case 'delete-layer': deleteLayer(); break;
      case 'fit': fitToScreen(); break;
      case 'actual-size': setZoom(1); break;
      case 'toggle-grid': dom.gridToggle.click(); break;
      case 'toggle-frame': dom.frameToggle.click(); break;
      case 'toggle-compass': dom.compassToggle.click(); break;
      case 'help': openHelp(); break;
      case 'sample': promptLoadSample(); break;
      default: break;
    }
  }

  /* ============================================================
     Document loading, new, import, export
     ============================================================ */
  function createBlankWorld(settings) {
    const currentSettings = settings || (docState ? deepClone(docState.settings) : { theme: 'moss', grid: true, frame: true, compass: true });
    return {
      title: '未命名世界',
      settings: currentSettings,
      activeLayerIndex: 0,
      layers: LAYER_PRESETS.slice(0, 5).map(function (preset) {
        return {
          name: preset.name,
          icon: preset.icon,
          opacity: 1,
          blend: 'normal',
          visible: true,
          locked: false,
          objects: []
        };
      })
    };
  }

  function loadDocument(rawDoc, options) {
    const opts = options || {};
    isInitializing = true;
    interaction = null;
    selection = null;
    shapeDraft = null;
    riverDraft = null;
    stampDraft = null;
    closeInlineEditor(false);
    closeLayerPopover();
    dom.stage.classList.remove('is-panning', 'is-space-pan');

    docState = normalizeDoc(rawDoc);
    activeLayerId = docState.layers[docState.activeLayerIndex] ? docState.layers[docState.activeLayerIndex].id : docState.layers[0].id;
    historyUndo = [];
    historyRedo = [];
    layerRuntimes.clear();
    stampCache.clear();
    landTexture = null;
    grainPatterns = new Map();

    renderBase();
    buildRuntimes();
    dom.docTitle.value = docState.title;
    renderLayerList();
    renderLayerProps();
    updateHeader();
    updateHistoryButtons();
    syncSettingsUI();
    setTool(opts.tool || 'brush');
    fitToScreen(false);
    requestDraw(true);
    window.setTimeout(refreshAllThumbnails, 40);
    isInitializing = false;
    isDirty = false;

    if (opts.dirty) {
      markDirty();
    } else {
      setSaveState(lastSaveLabel || '本地自动保存', 'saved');
    }
    if (opts.toastText) showToast(opts.toastText, 'success');
  }

  async function startNewMap() {
    const ok = await confirmDialog({
      title: '新建空白地图？',
      body: '这会替换当前地图。建议先通过「保存工程」下载一份备份。',
      confirmLabel: '新建空白',
      danger: true
    });
    if (!ok) return;
    isInitializing = false;
    loadDocument(createBlankWorld(), { tool: 'shape', dirty: true, toastText: '空白地图已铺好，开始勾画海岸吧' });
  }

  function exportPNG() {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      drawMapContent(ctx);
      canvas.toBlob(function (blob) {
        if (!blob) {
          showToast('图片导出失败，请稍后重试', 'error');
          return;
        }
        downloadBlob(blob, safeFilename(docState.title) + '.png');
        setSaveState('图片已导出', 'saved');
        showToast('已导出 ' + W + ' × ' + H + ' PNG 图片', 'success');
      }, 'image/png');
    } catch (err) {
      showToast('图片导出失败：' + err.message, 'error');
    }
  }

  function importProjectFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const normalized = normalizeDoc(parsed);
        loadDocument(normalized, { tool: 'select', dirty: true, toastText: '已载入工程「' + normalized.title + '」' });
      } catch (err) {
        showToast('无法读取工程文件：' + err.message, 'error');
      }
    };
    reader.onerror = function () {
      showToast('文件读取失败', 'error');
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ============================================================
     Event wiring
     ============================================================ */
  function wireEvents() {
    dom.toolRail.addEventListener('click', function (event) {
      const button = event.target.closest('.tool-btn');
      if (button) setTool(button.dataset.tool);
    });

    dom.toolOptions.addEventListener('click', handleToolOptionsEvent);
    dom.toolOptions.addEventListener('input', handleToolOptionsInput);
    dom.toolOptions.addEventListener('change', handleToolOptionsEvent);
    dom.toolOptions.addEventListener('mousedown', function (event) {
      if (event.target.closest('.swatch-custom')) event.stopPropagation();
    });

    dom.menubar.addEventListener('click', function (event) {
      const trigger = event.target.closest('.menu-trigger');
      if (!trigger) return;
      event.stopPropagation();
      openAppMenu(trigger.dataset.menu, trigger);
    });

    dom.menuPopover.addEventListener('click', function (event) {
      const item = event.target.closest('[data-menu-action]');
      if (item && !item.disabled) handleMenuAction(item.dataset.menuAction);
    });

    dom.sidebar.addEventListener('click', function (event) {
      const tab = event.target.closest('[data-panel-tab]');
      if (tab) activateSidebarTab(tab.dataset.panelTab);
    });

    dom.layerList.addEventListener('click', function (event) {
      const row = event.target.closest('.layer-row');
      if (!row) return;
      const layer = getLayer(row.dataset.layerId);
      if (!layer) return;
      const action = event.target.closest('[data-action]');
      if (action) {
        event.preventDefault();
        if (action.dataset.action === 'toggle-visible') toggleLayerVisibility(layer);
        else if (action.dataset.action === 'toggle-lock') toggleLayerLock(layer);
        return;
      }
      if (row.classList.contains('is-editing')) return;
      selectLayer(layer.id);
    });

    dom.layerList.addEventListener('dblclick', function (event) {
      const name = event.target.closest('.layer-name');
      if (!name) return;
      event.preventDefault();
      beginLayerRename(name);
    });

    dom.layerList.addEventListener('focusout', function (event) {
      const input = event.target.closest('.layer-name');
      if (input && !input.hasAttribute('readonly')) finishLayerRename(input, false);
    });

    dom.layerList.addEventListener('keydown', function (event) {
      const input = event.target.closest('.layer-name');
      if (!input || input.hasAttribute('readonly')) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        finishLayerRename(input, true);
        input.blur();
      }
      event.stopPropagation();
    });

    let dragLayerId = null;
    let dragTarget = null;
    dom.layerList.addEventListener('dragstart', function (event) {
      const row = event.target.closest('.layer-row');
      if (!row) return;
      if (event.target.closest('button, input')) {
        event.preventDefault();
        return;
      }
      dragLayerId = row.dataset.layerId;
      dragTarget = null;
      row.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', dragLayerId);
      }
    });
    dom.layerList.addEventListener('dragover', function (event) {
      const row = event.target.closest('.layer-row');
      if (!row || !dragLayerId) return;
      event.preventDefault();
      if (dragTarget && dragTarget !== row) dragTarget.classList.remove('is-drop-target');
      dragTarget = row;
      row.classList.add('is-drop-target');
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    });
    dom.layerList.addEventListener('drop', function (event) {
      event.preventDefault();
      const targetRow = event.target.closest('.layer-row');
      if (!targetRow || !dragLayerId) return;
      const dragged = getLayer(dragLayerId);
      if (!dragged) return;
      const ids = Array.prototype.map.call(dom.layerList.querySelectorAll('.layer-row'), function (row) { return row.dataset.layerId; });
      const without = ids.filter(function (id) { return id !== dragLayerId; });
      let targetIndex = without.indexOf(targetRow.dataset.layerId);
      if (targetIndex < 0) targetIndex = without.length;
      const rect = targetRow.getBoundingClientRect();
      if (event.clientY > rect.top + rect.height / 2) targetIndex += 1;
      without.splice(targetIndex, 0, dragLayerId);
      const newLayers = without.slice().reverse().map(getLayer).filter(Boolean);
      dragLayerId = null;
      commitLayerOrder(newLayers, '调整图层顺序');
    });
    dom.layerList.addEventListener('dragend', function () {
      dragLayerId = null;
      if (dragTarget) dragTarget.classList.remove('is-drop-target');
      dragTarget = null;
      $$('.layer-row', dom.layerList).forEach(function (row) { row.classList.remove('is-dragging'); });
    });

    dom.layerProps.addEventListener('click', function (event) {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'move-up') moveLayer(1);
      else if (action === 'move-down') moveLayer(-1);
      else if (action === 'duplicate-layer') duplicateLayer();
      else if (action === 'delete-layer') deleteLayer();
    });

    dom.addLayerBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      activateSidebarTab('layers');
      if (!dom.layerPopover.hidden) closeLayerPopover();
      else openLayerPopover();
    });

    dom.layerPopover.addEventListener('click', function (event) {
      const item = event.target.closest('[data-preset]');
      if (item) addLayerFromPreset(item.dataset.preset);
    });

    dom.mapCanvas.addEventListener('pointerdown', handlePointerDown);
    dom.mapCanvas.addEventListener('pointermove', handlePointerMove);
    dom.mapCanvas.addEventListener('pointerup', handlePointerUp);
    dom.mapCanvas.addEventListener('pointercancel', handlePointerCancel);
    dom.mapCanvas.addEventListener('pointerleave', function () {
      hoverPoint = null;
      if (!interaction) {
        updateReadout(null);
        requestDraw(false);
      }
    });
    dom.mapCanvas.addEventListener('dblclick', function (event) {
      if (activeTool === 'shape' && shapeDraft) {
        if (shapeDraft.points.length >= 3) finishShape();
        return;
      }
      if (activeTool === 'select' && selection) {
        openSelectedEditor();
      }
    });
    dom.mapCanvas.addEventListener('contextmenu', function (event) {
      event.preventDefault();
      if (shapeDraft) finishShape();
    });
    dom.mapCanvas.addEventListener('wheel', function (event) {
      event.preventDefault();
      const screen = pointerScreen(event);
      const factor = Math.exp(-event.deltaY * 0.0014);
      setZoom(view.scale * factor, screen.x, screen.y);
    }, { passive: false });

    dom.zoomIn.addEventListener('click', function () { setZoom(view.scale * 1.22); });
    dom.zoomOut.addEventListener('click', function () { setZoom(view.scale / 1.22); });
    dom.zoomValue.addEventListener('click', function () { fitToScreen(); });
    dom.fitBtn.addEventListener('click', function () { fitToScreen(); });

    dom.docTitle.addEventListener('input', function () {
      if (!docState) return;
      docState.title = dom.docTitle.value.slice(0, 48);
      requestDraw(true);
      updateHints();
      markDirty();
    });
    dom.docTitle.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') dom.docTitle.blur();
    });
    dom.docTitle.addEventListener('blur', function () {
      if (!docState) return;
      if (!dom.docTitle.value.trim()) {
        docState.title = '未命名世界';
        dom.docTitle.value = docState.title;
      }
      requestDraw(true);
      markDirty();
    });

    dom.undoBtn.addEventListener('click', undo);
    dom.redoBtn.addEventListener('click', redo);
    dom.newBtn.addEventListener('click', startNewMap);
    dom.importBtn.addEventListener('click', function () { dom.importInput.click(); });
    dom.saveProjectBtn.addEventListener('click', saveProjectFile);
    dom.exportBtn.addEventListener('click', exportPNG);
    dom.helpBtn.addEventListener('click', openHelp);

    dom.importInput.addEventListener('change', function () {
      const file = dom.importInput.files && dom.importInput.files[0];
      dom.importInput.value = '';
      if (file) importProjectFile(file);
    });

    dom.themeRow.addEventListener('click', function (event) {
      const button = event.target.closest('.theme-btn');
      if (!button || !docState) return;
      docState.settings.theme = button.dataset.theme;
      syncSettingsUI();
      renderBase();
      requestDraw(true);
      markDirty();
    });

    dom.gridToggle.addEventListener('change', function () {
      docState.settings.grid = dom.gridToggle.checked;
      requestDraw(true);
      markDirty();
    });
    dom.frameToggle.addEventListener('change', function () {
      docState.settings.frame = dom.frameToggle.checked;
      requestDraw(true);
      markDirty();
    });
    dom.compassToggle.addEventListener('change', function () {
      docState.settings.compass = dom.compassToggle.checked;
      requestDraw(true);
      markDirty();
    });

    dom.sidebarToggle.addEventListener('click', function () {
      const open = dom.sidebar.classList.toggle('is-open');
      dom.sidebarToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    dom.inlineInput.addEventListener('keydown', handleInlineKeydown);
    dom.inlineInput.addEventListener('blur', function () {
      if (!dom.inlineEditor.hidden && inlineState) closeInlineEditor(true);
    });

    dom.modalBackdrop.addEventListener('mousedown', function (event) {
      if (event.target === dom.modalBackdrop) closeModal(false);
    });

    dom.modalClose.addEventListener('click', function () {
      closeModal(false);
    });

    document.addEventListener('pointerdown', function (event) {
      if (!dom.layerPopover.hidden && !event.target.closest('#layerPopover') && !event.target.closest('#addLayerBtn')) {
        closeLayerPopover();
      }
      if (openMenuKey && !event.target.closest('#menuPopover') && !event.target.closest('#menubar')) {
        closeAppMenu();
      }
      if (isNarrow() && dom.sidebar.classList.contains('is-open') &&
          !event.target.closest('#sidebar') && !event.target.closest('#sidebarToggle')) {
        dom.sidebar.classList.remove('is-open');
      }
    });

    window.addEventListener('resize', function () {
      closeAppMenu();
      closeLayerPopover();
    });

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', function () {
      spaceDown = false;
      dom.stage.classList.remove('is-space-pan');
    });
    window.addEventListener('beforeunload', function () {
      if (isDirty && docState) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeDoc()));
        } catch (err) { /* no-op */ }
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && isDirty) saveAutosave();
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(function () {
        resizeCanvases();
      });
      ro.observe(dom.stage);
    } else {
      window.addEventListener('resize', resizeCanvases);
    }

    dom.zoomValue.textContent = Math.round(view.scale * 100) + '%';
  }

  /* ============================================================
     Initialization
     ============================================================ */
  function init() {
    hydrateIcons(document);
    buildToolRail();
    wireEvents();

    let rawDoc = null;
    let restored = false;
    const saved = loadAutosave();
    if (saved) {
      try {
        rawDoc = normalizeDoc(saved);
        restored = true;
      } catch (err) {
        rawDoc = null;
      }
    }
    if (!rawDoc) rawDoc = window.createSampleWorld();

    try {
      loadDocument(rawDoc, { tool: 'brush', dirty: false });
    } catch (err) {
      console.error(err);
      const fallback = window.createSampleWorld();
      loadDocument(fallback, { tool: 'brush', dirty: false });
    }

    isInitializing = false;
    if (restored) {
      setSaveState('已恢复上次编辑', 'saved');
      showToast('已恢复上次自动保存的进度', 'success');
    } else {
      setSaveState('本地自动保存', 'saved');
    }
    window.setTimeout(function () {
      resizeCanvases();
      fitToScreen(false);
      dom.loading.classList.add('is-hidden');
      requestDraw(true);
      updateHints();
      window.setTimeout(function () { if (dom.loading) dom.loading.style.display = 'none'; }, 650);
    }, 30);
  }

  init();
})();
