/* The demo atlas — a hand-built sample world that shows what the layers can do. */
(function () {
  'use strict';

  const W = 2400;
  const H = 1500;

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

  function pt(x, y) { return { x: x, y: y }; }
  function points(list) { return list.map(function (p) { return pt(p[0], p[1]); }); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Midpoint-dispaced coastline: turns a loose silhouette into a rippled shore. */
  function roughCoast(raw, seed, amount, iterations) {
    const rng = mulberry32(seed);
    let pts = points(raw);
    let rough = amount;
    for (let pass = 0; pass < iterations; pass++) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        out.push(a);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const wobble = (rng() - 0.5) * 2 * rough;
        out.push(pt(
          (a.x + b.x) / 2 + (-dy / len) * wobble,
          (a.y + b.y) / 2 + (dx / len) * wobble
        ));
      }
      pts = out;
      rough *= 0.54;
    }
    return pts;
  }

  function scaledCoast(pointsList, factor) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    pointsList.forEach(function (p) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    });
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    return pointsList.map(function (p) {
      return pt(cx + (p.x - cx) * factor, cy + (p.y - cy) * factor);
    });
  }

  function shelfRing(pointsList, factor, opacity) {
    return {
      type: 'shape',
      points: scaledCoast(pointsList, factor),
      fill: null,
      stroke: '#cbd6c6',
      strokeWidth: 1.5,
      opacity: opacity,
      texture: false,
      glow: false,
      blur: 0,
      dash: [8, 17]
    };
  }

  function smallIsland(cx, cy, rx, ry, seed) {
    const rng = mulberry32(seed);
    const base = [];
    const n = 7 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.2;
      const r = 0.7 + rng() * 0.5;
      base.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
    }
    return roughCoast(base, seed + 17, Math.min(rx, ry) * 0.12, 2);
  }

  function mountainRange(path, count, seed, minSize, maxSize, spread, extra) {
    const rng = mulberry32(seed);
    const pts = points(path);
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segs.push({ a: pts[i], b: pts[i + 1], len: len, from: total });
      total += len;
    }
    const items = [];
    for (let i = 0; i < count; i++) {
      const d = (i + 0.25 + rng() * 0.5) / count * total;
      const seg = segs.find(function (s) { return d <= s.from + s.len; }) || segs[segs.length - 1];
      const t = Math.max(0, Math.min(1, (d - seg.from) / (seg.len || 1)));
      const x = lerp(seg.a.x, seg.b.x, t);
      const y = lerp(seg.a.y, seg.b.y, t);
      const nx = -(seg.b.y - seg.a.y) / (seg.len || 1);
      const ny = (seg.b.x - seg.a.x) / (seg.len || 1);
      const off = (rng() - 0.5) * 2 * (spread || 16);
      items.push({
        x: x + nx * off,
        y: y + ny * off + (rng() - 0.5) * 12,
        size: lerp(minSize, maxSize, Math.pow(rng(), 0.7)),
        seed: Math.floor(rng() * 100000) + seed
      });
    }
    if (extra && extra.peak) items.push(extra.peak);
    return items;
  }

  function forestCluster(cx, cy, rx, ry, count, seed, minSize, maxSize) {
    const rng = mulberry32(seed);
    const items = [];
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng());
      items.push({
        x: cx + Math.cos(angle) * rx * radius + (rng() - 0.5) * 12,
        y: cy + Math.sin(angle) * ry * radius + (rng() - 0.5) * 10,
        size: lerp(minSize, maxSize, rng()),
        seed: Math.floor(rng() * 100000) + seed
      });
    }
    return items;
  }

  function shapeObj(pointsList, fill, stroke, strokeWidth, extra) {
    return Object.assign({
      type: 'shape',
      points: pointsList,
      fill: fill,
      stroke: stroke || null,
      strokeWidth: strokeWidth == null ? 2.6 : strokeWidth,
      opacity: 1,
      texture: false,
      glow: false
    }, extra || {});
  }

  function washObj(pointsList, fill, opacity, blur) {
    return shapeObj(pointsList, fill, null, 0, {
      opacity: opacity,
      blur: blur || 0,
      texture: false
    });
  }

  function riverObj(pointsList, width, color, opacity) {
    return {
      type: 'river',
      points: pointsList,
      width: width,
      color: color || '#6f8f91',
      opacity: opacity == null ? 0.9 : opacity
    };
  }

  function routeObj(pointsList, color, width, dash, opacity) {
    return {
      type: 'route',
      points: pointsList,
      color: color || '#7f684c',
      width: width || 2,
      opacity: opacity == null ? 0.62 : opacity,
      dash: dash || [8, 8]
    };
  }

  function labelObj(text, x, y, size, opts) {
    opts = opts || {};
    return {
      type: 'text',
      text: text,
      x: x,
      y: y,
      size: size,
      color: opts.color || '#37453a',
      opacity: opts.opacity == null ? 0.95 : opts.opacity,
      font: opts.font || 'kai',
      align: opts.align || 'center',
      letterSpacing: opts.letterSpacing || 0,
      rotation: opts.rotation || 0,
      italic: !!opts.italic
    };
  }

  function cityObj(name, x, y, style, opts) {
    opts = opts || {};
    return {
      type: 'city',
      name: name,
      x: x,
      y: y,
      size: opts.size || 27,
      style: style || 'city',
      color: opts.color || '#283529',
      opacity: 1,
      labelSize: opts.labelSize || 28,
      labelSide: opts.labelSide || 'right'
    };
  }

  function createSampleWorld() {
    /* ---- coastlines ---------------------------------------------------- */
    const mainCoast = roughCoast([
      [438, 360], [500, 316], [566, 330], [624, 294], [700, 308], [760, 276],
      [838, 300], [902, 292], [966, 332], [1028, 360], [1074, 408], [1120, 426],
      [1154, 488], [1220, 522], [1272, 570], [1238, 618], [1184, 644], [1214, 704],
      [1172, 764], [1122, 794], [1096, 850], [1030, 884], [992, 940], [936, 972],
      [892, 1028], [820, 1052], [754, 1040], [710, 990], [654, 1000], [608, 954],
      [552, 930], [510, 884], [456, 872], [436, 816], [474, 770], [446, 718],
      [480, 672], [438, 618], [466, 566], [426, 516], [456, 468], [414, 414]
    ], 71, 9, 3);

    const northCoast = roughCoast([
      [1372, 340], [1440, 284], [1518, 304], [1592, 252], [1672, 278], [1752, 246],
      [1822, 286], [1904, 262], [1982, 316], [2050, 372], [2022, 444], [1940, 482],
      [1842, 460], [1756, 506], [1660, 474], [1578, 520], [1492, 470], [1416, 482],
      [1386, 414], [1432, 390]
    ], 42, 8, 3);

    const southCoast = roughCoast([
      [1288, 1112], [1348, 1056], [1422, 1024], [1508, 1046], [1584, 1080],
      [1664, 1128], [1704, 1210], [1652, 1284], [1560, 1266], [1488, 1312],
      [1402, 1274], [1342, 1300], [1284, 1236], [1268, 1162]
    ], 58, 8, 3);

    const westIsle = roughCoast([
      [274, 764], [324, 718], [382, 736], [422, 790], [410, 856], [360, 888],
      [304, 864], [264, 826]
    ], 90, 6, 2);

    const farIsle = roughCoast([
      [2088, 646], [2142, 606], [2200, 630], [2234, 690], [2200, 744], [2130, 760],
      [2080, 724], [2058, 678]
    ], 130, 6, 3);

    const eastIsles = [
      roughCoast([[1722, 646], [1778, 622], [1832, 654], [1840, 704], [1790, 732], [1730, 708]], 101, 5, 2),
      roughCoast([[1860, 742], [1912, 720], [1962, 756], [1948, 808], [1892, 818], [1846, 788]], 102, 5, 2),
      roughCoast([[1648, 796], [1692, 778], [1732, 810], [1718, 854], [1664, 850]], 103, 4, 2),
      roughCoast([[1770, 888], [1824, 872], [1880, 906], [1868, 960], [1808, 962], [1762, 928]], 104, 5, 2),
      roughCoast([[1978, 948], [2024, 934], [2064, 970], [2042, 1008], [1988, 1002]], 105, 4, 2)
    ];

    const southIsle = roughCoast([
      [1104, 1208], [1160, 1172], [1224, 1198], [1246, 1248], [1204, 1282],
      [1142, 1266], [1092, 1242]
    ], 113, 5, 2);

    const isletDefs = [
      [382, 264, 28, 18, 121], [322, 514, 21, 15, 122], [282, 1006, 26, 18, 123],
      [436, 1104, 24, 17, 124], [504, 1162, 25, 17, 125], [690, 1328, 30, 19, 126],
      [802, 1380, 24, 15, 127], [922, 1362, 18, 13, 128], [1018, 1358, 24, 16, 129],
      [1242, 1372, 27, 18, 130], [1318, 1418, 19, 14, 131], [1376, 1358, 30, 18, 132],
      [1246, 580, 19, 14, 133], [1308, 436, 25, 18, 134], [1322, 812, 22, 16, 135],
      [1450, 912, 28, 19, 136], [1518, 646, 18, 13, 137], [1580, 560, 15, 11, 138],
      [2016, 566, 28, 18, 139], [2154, 906, 24, 17, 140], [1558, 1046, 22, 16, 141],
      [1152, 306, 20, 14, 142], [982, 1126, 17, 12, 143], [606, 1120, 16, 11, 144]
    ];
    const tinyIsles = isletDefs.map(function (def) {
      return smallIsland(def[0], def[1], def[2], def[3], def[4]);
    });

    const landStyle = {
      fill: '#e9dbbb',
      stroke: '#495547',
      strokeWidth: 3.8,
      texture: true,
      glow: true,
      opacity: 1
    };
    const northStyle = Object.assign({}, landStyle, { fill: '#e3ddc6', stroke: '#4f5d51', strokeWidth: 3.5 });
    const southStyle = Object.assign({}, landStyle, { fill: '#e7cfa8', stroke: '#575b48', strokeWidth: 3.5 });
    const eastStyle = Object.assign({}, landStyle, { fill: '#e7dab9', strokeWidth: 3.2 });
    const isleStyle = Object.assign({}, landStyle, { fill: '#e6d7b6', strokeWidth: 2.9 });

    const shelfObjects = [
      shelfRing(mainCoast, 1.028, 0.36),
      shelfRing(mainCoast, 1.062, 0.2),
      shelfRing(northCoast, 1.035, 0.3),
      shelfRing(northCoast, 1.075, 0.16),
      shelfRing(southCoast, 1.04, 0.28),
      shelfRing(westIsle, 1.07, 0.22),
      shelfRing(farIsle, 1.045, 0.25)
    ];

    const landObjects = [
      shapeObj(mainCoast, landStyle.fill, landStyle.stroke, landStyle.strokeWidth, {
        texture: true, glow: true
      }),
      shapeObj(northCoast, northStyle.fill, northStyle.stroke, northStyle.strokeWidth, {
        texture: true, glow: true
      }),
      shapeObj(southCoast, southStyle.fill, southStyle.stroke, southStyle.strokeWidth, {
        texture: true, glow: true
      }),
      shapeObj(westIsle, isleStyle.fill, isleStyle.stroke, isleStyle.strokeWidth, {
        texture: true, glow: true
      }),
      shapeObj(farIsle, eastStyle.fill, eastStyle.stroke, eastStyle.strokeWidth, {
        texture: true, glow: true
      }),
      shapeObj(southIsle, isleStyle.fill, isleStyle.stroke, isleStyle.strokeWidth, {
        texture: true, glow: true
      })
    ];
    eastIsles.forEach(function (coast) {
      landObjects.push(shapeObj(coast, eastStyle.fill, eastStyle.stroke, eastStyle.strokeWidth, {
        texture: true, glow: true
      }));
    });
    tinyIsles.forEach(function (coast) {
      landObjects.push(shapeObj(coast, isleStyle.fill, isleStyle.stroke, 2.2, {
        texture: true, glow: true
      }));
    });

    const terrainObjects = shelfObjects.concat(landObjects);

    /* dry interior, highlands and a cool tundra — soft washes inside the land */
    terrainObjects.push(
      washObj(points([
        [560, 530], [660, 480], [780, 500], [880, 470], [1000, 520], [1080, 600],
        [1100, 690], [1030, 760], [930, 780], [820, 740], [720, 760], [610, 700],
        [520, 630]
      ]), '#c5b387', 0.17, 20),
      washObj(points([
        [900, 800], [990, 790], [1080, 812], [1135, 760], [1100, 688], [1010, 700],
        [930, 722], [884, 752]
      ]), '#d3af6f', 0.3, 18),
      washObj(points([
        [1420, 320], [1580, 300], [1780, 310], [1940, 350], [1980, 410], [1860, 450],
        [1700, 430], [1540, 470], [1440, 420]
      ]), '#91a695', 0.22, 16),
      washObj(points([
        [1360, 1100], [1460, 1080], [1570, 1110], [1650, 1160], [1580, 1220],
        [1460, 1200], [1380, 1170]
      ]), '#d3b178', 0.19, 18)
    );

    const ridges = [
      {
        items: mountainRange([[630, 498], [732, 466], [820, 504], [904, 466], [986, 528], [1054, 588], [1116, 632]], 28, 901, 24, 52, 24, {
          peak: { x: 846, y: 438, size: 58, seed: 99011 }
        }),
        color: '#303d2d', opacity: 0.96
      },
      {
        items: mountainRange([[540, 708], [614, 744], [686, 776], [752, 820]], 13, 902, 16, 34, 15),
        color: '#374532', opacity: 0.88
      },
      {
        items: mountainRange([[1498, 380], [1594, 348], [1688, 388], [1784, 354], [1876, 404]], 18, 903, 19, 40, 18),
        color: '#334231', opacity: 0.9
      },
      {
        items: mountainRange([[1384, 1118], [1466, 1142], [1550, 1160], [1618, 1198]], 9, 904, 15, 29, 12),
        color: '#494b35', opacity: 0.82
      },
      {
        items: [{ x: 2154, y: 664, size: 46, seed: 93009 }],
        color: '#374534', opacity: 0.86
      }
    ];

    ridges.forEach(function (ridge) {
      terrainObjects.push({
        type: 'stamps',
        stampType: 'mountain',
        items: ridge.items,
        color: ridge.color,
        opacity: ridge.opacity
      });
    });

    /* ---- vegetation ---------------------------------------------------- */
    const vegetationObjects = [
      washObj(points([
        [584, 618], [682, 576], [786, 596], [878, 640], [918, 712], [878, 790],
        [790, 822], [692, 792], [612, 758], [562, 682]
      ]), '#8fa27a', 0.25, 22),
      washObj(points([
        [1408, 492], [1484, 494], [1570, 524], [1662, 496], [1748, 526], [1696, 572],
        [1578, 568], [1488, 558], [1420, 540]
      ]), '#7d9372', 0.2, 16),
      washObj(points([
        [1338, 1104], [1424, 1084], [1532, 1110], [1610, 1158], [1542, 1216],
        [1442, 1200], [1362, 1170]
      ]), '#8e9d68', 0.18, 16),
      washObj(points([
        [1800, 676], [1880, 658], [1970, 686], [2028, 742], [1970, 796], [1870, 784],
        [1802, 734]
      ]), '#889879', 0.16, 18)
    ];

    vegetationObjects.push(
      { type: 'stamps', stampType: 'tree', items: forestCluster(746, 682, 142, 92, 86, 301, 14, 24), color: '#50684f', opacity: 0.88 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1018, 566, 68, 48, 34, 302, 12, 20), color: '#4d654e', opacity: 0.82 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1584, 522, 116, 42, 38, 303, 12, 20), color: '#516a55', opacity: 0.8 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1440, 1140, 100, 50, 30, 304, 12, 21), color: '#5a6e4b', opacity: 0.76 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(332, 802, 53, 42, 17, 305, 11, 19), color: '#526b51', opacity: 0.78 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1804, 762, 84, 54, 22, 306, 10, 18), color: '#596e55', opacity: 0.72 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1940, 956, 42, 26, 10, 307, 9, 16), color: '#5d7057', opacity: 0.7 },
      { type: 'stamps', stampType: 'tree', items: forestCluster(1136, 1222, 62, 28, 16, 308, 10, 17), color: '#617249', opacity: 0.7 }
    );

    /* ---- water --------------------------------------------------------- */
    const lakeOne = shapeObj(points([
      [782, 680], [814, 660], [850, 674], [858, 704], [830, 724], [796, 714], [776, 698]
    ]), '#86a8a2', '#526f6d', 2.8, { texture: false, glow: true });

    const lakeTwo = shapeObj(points([
      [1624, 428], [1658, 414], [1692, 430], [1688, 460], [1654, 470], [1624, 452]
    ]), '#91ada7', '#5c7977', 2.2, { texture: false });

    const waterObjects = [
      lakeOne,
      lakeTwo,
      riverObj(points([[812, 692], [790, 728], [756, 766], [716, 808], [678, 850], [638, 886], [600, 912], [568, 934]]), 10.5, '#5f8387', 0.9),
      riverObj(points([[932, 588], [964, 642], [988, 700], [1028, 740], [1080, 778], [1116, 814], [1152, 840]]), 11.5, '#5a7e83', 0.9),
      riverObj(points([[1658, 432], [1640, 460], [1596, 480], [1558, 506]]), 5.8, '#67898c', 0.85),
      riverObj(points([[1438, 1100], [1470, 1136], [1506, 1170], [1520, 1214], [1544, 1242]]), 6.5, '#67888a', 0.82),
      riverObj(points([[330, 762], [342, 794], [336, 824], [350, 850]]), 4.2, '#6c8a8b', 0.78),
      riverObj(points([[1008, 518], [1034, 546], [1060, 580], [1086, 618]]), 4.6, '#6a898a', 0.76),
      riverObj(points([[1842, 418], [1814, 452], [1780, 474], [1752, 506], [1716, 520]]), 4.2, '#6f8d8f', 0.72)
    ];

    /* ---- people, roads and sea routes --------------------------------- */
    const humanObjects = [
      routeObj(points([[846, 672], [892, 646], [944, 598], [994, 556]]), '#7c6244', 3, [9, 8], 0.65),
      routeObj(points([[830, 676], [784, 720], [736, 762], [680, 810], [632, 850], [592, 884]]), '#7c6244', 3, [9, 8], 0.65),
      routeObj(points([[874, 684], [872, 736], [860, 790], [854, 848]]), '#7c6244', 2.8, [8, 8], 0.6),
      routeObj(points([[1176, 790], [1260, 844], [1400, 828], [1530, 742], [1640, 614], [1670, 522], [1616, 478]]), '#4f7476', 2.6, [6, 9], 0.68),
      routeObj(points([[384, 828], [452, 870], [512, 900], [562, 914]]), '#4f7476', 2.5, [6, 9], 0.64)
    ];

    const cities = [
      cityObj('白塔城', 858, 666, 'capital', { size: 36, labelSize: 36, labelSide: 'right' }),
      cityObj('石堡', 1008, 538, 'city', { size: 28, labelSize: 29, labelSide: 'right' }),
      cityObj('雾港', 1106, 782, 'port', { size: 30, labelSize: 30, labelSide: 'right' }),
      cityObj('银港', 576, 902, 'port', { size: 30, labelSize: 31, labelSide: 'left' }),
      cityObj('风谷镇', 652, 794, 'city', { size: 26, labelSize: 27, labelSide: 'left' }),
      cityObj('旧塔遗迹', 858, 884, 'ruin', { size: 27, labelSize: 25, color: '#4d4634', labelSide: 'below' }),
      cityObj('青屿港', 334, 806, 'port', { size: 27, labelSize: 27, labelSide: 'below' }),
      cityObj('晨星港', 1576, 480, 'port', { size: 30, labelSize: 30, labelSide: 'right' }),
      cityObj('雪哨', 1840, 392, 'city', { size: 25, labelSize: 26, labelSide: 'right' }),
      cityObj('赤砂城', 1492, 1180, 'city', { size: 29, labelSize: 30, color: '#433d2e', labelSide: 'below' }),
      cityObj('礁堡', 1884, 790, 'ruin', { size: 23, labelSize: 23, color: '#4d4738', labelSide: 'below' })
    ];

    humanObjects.push.apply(humanObjects, cities);

    /* ---- lettering ----------------------------------------------------- */
    const labels = [
      labelObj('苍梧林海', 682, 604, 42, { color: '#2f4533', letterSpacing: 7, font: 'kai' }),
      labelObj('霜脊山脉', 932, 408, 44, { color: '#2b392d', letterSpacing: 9, rotation: -13, font: 'kai' }),
      labelObj('赤沙半岛', 1480, 1252, 37, { color: '#463c29', letterSpacing: 7, font: 'kai' }),
      labelObj('雾隐群岛', 1806, 1042, 38, { color: '#2f463d', letterSpacing: 10, font: 'kai', opacity: 0.92 }),
      labelObj('霜 脊 北 境', 1690, 292, 36, { color: '#304136', letterSpacing: 12, font: 'kai', opacity: 0.92 }),
      labelObj('青 屿', 332, 864, 27, { color: '#3e4f3c', letterSpacing: 6, font: 'kai', opacity: 0.88 }),
      labelObj('远 屿', 2144, 786, 26, { color: '#3e4f3c', letterSpacing: 7, font: 'kai', opacity: 0.84 }),
      labelObj('寂 静 海', 318, 1190, 56, { color: '#325255', letterSpacing: 26, font: 'kai', italic: true, opacity: 0.9 }),
      labelObj('北 境 冰 海', 1424, 170, 36, { color: '#36565b', letterSpacing: 20, font: 'kai', opacity: 0.84 }),
      labelObj('回 响 湾', 1256, 682, 33, { color: '#36575b', letterSpacing: 14, font: 'kai', opacity: 0.82 }),
      labelObj('镜 湖', 846, 730, 20, { color: '#315456', letterSpacing: 4, font: 'kai', opacity: 0.84 }),
      labelObj('白 水 河', 640, 886, 19, { color: '#315255', letterSpacing: 3, font: 'kai', opacity: 0.8, rotation: -38 }),
      labelObj('越过霜脊，便是永冬之地。', 1886, 576, 20, { color: '#484c3b', letterSpacing: 3, font: 'kai', opacity: 0.76, align: 'right' }),
      labelObj('古图上，这片海被写作「世界尽头」', 2048, 1120, 19, { color: '#485241', letterSpacing: 3, font: 'kai', opacity: 0.68, align: 'right' }),
      labelObj('沉 船 湾', 1012, 1248, 28, { color: '#36565a', letterSpacing: 12, font: 'kai', opacity: 0.66 })
    ];

    const layers = [
      {
        name: '陆块与山脉',
        icon: 'mountain',
        opacity: 1,
        blend: 'normal',
        visible: true,
        locked: false,
        objects: terrainObjects
      },
      {
        name: '森林与植被',
        icon: 'tree',
        opacity: 1,
        blend: 'normal',
        visible: true,
        locked: false,
        objects: vegetationObjects
      },
      {
        name: '河湖与水系',
        icon: 'river',
        opacity: 1,
        blend: 'normal',
        visible: true,
        locked: false,
        objects: waterObjects
      },
      {
        name: '城邦与航路',
        icon: 'city',
        opacity: 1,
        blend: 'normal',
        visible: true,
        locked: false,
        objects: humanObjects
      },
      {
        name: '地名标注',
        icon: 'text',
        opacity: 1,
        blend: 'normal',
        visible: true,
        locked: false,
        objects: labels
      }
    ];

    return {
      title: '艾瑟兰大陆',
      width: W,
      height: H,
      settings: {
        theme: 'moss',
        grid: true,
        frame: true,
        compass: true
      },
      layers: layers,
      activeLayerIndex: 0
    };
  }

  window.createSampleWorld = createSampleWorld;
})();
