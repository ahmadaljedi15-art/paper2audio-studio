// ============================================================================
// Paper2Audio Whiteboard Studio v3.0 — Full AI & Vector Sketch Engine
// 1. AIDirectorV3: Full Gemini AI Scene Segmentation + Custom SVG Art Generation
// 2. ArtDirectorV3: 12 Semantic Scene Types + Offline Multi-Element Fallback
// 3. IllustrationEngineV3: Custom AI SVG Parser (getPointAtLength) + Procedural + Doodle Pack
// 4. LayoutEngineV3: Bounding-Box Collision Avoidance + Aspect Ratios + Quality Gate
// 5. HandEngineV3: Exact Curve Tangent Rotation, Pen Lift & Double-Pass Sketch Ink
// ============================================================================

const WB3_SCENE_TYPES = [
  'illustrated_concept',
  'people_activity',
  'environment_objects',
  'flowchart',
  'mindmap',
  'chart_data',
  'comparison_before_after',
  'timeline_sequence',
  'step_by_step',
  'visual_metaphor',
  'multi_relationship',
  'visual_summary'
];

const WB3_SCENE_TYPE_LABELS = {
  illustrated_concept: 'مشهد توضيحي مرسوم',
  people_activity: 'أشخاص وأنشطة',
  environment_objects: 'مبانٍ وبيئات وأشياء',
  flowchart: 'مخطط تدفق',
  mindmap: 'خريطة ذهنية',
  chart_data: 'رسم بياني ومؤشرات',
  comparison_before_after: 'مقارنة قبل وبعد',
  timeline_sequence: 'تسلسل زمني',
  step_by_step: 'خطوات وإجراءات',
  visual_metaphor: 'تشبيه واستعارة بصرية',
  multi_relationship: 'علاقات متعددة',
  visual_summary: 'تلخيص بصري'
};

const WB3_ASPECT_RATIOS = {
  '16:9': { w: 1280, h: 720, label: 'YouTube 16:9 (1280×720)' },
  '9:16': { w: 720, h: 1280, label: 'Shorts/Reels 9:16 (720×1280)' },
  '1:1':  { w: 1080, h: 1080, label: 'Square 1:1 (1080×1080)' }
};

// ---------- SVG Path & Shape Sampler (AI Custom SVG -> Smooth Polylines + Fills) ----------
const WB3_SvgCache = new Map();

function WB3_elementToPathD(node) {
  const tag = node.tagName.toLowerCase();
  if (tag === 'path') return node.getAttribute('d') || '';
  if (tag === 'line') {
    const x1 = parseFloat(node.getAttribute('x1') || 0), y1 = parseFloat(node.getAttribute('y1') || 0);
    const x2 = parseFloat(node.getAttribute('x2') || 0), y2 = parseFloat(node.getAttribute('y2') || 0);
    return `M${x1},${y1} L${x2},${y2}`;
  }
  if (tag === 'rect') {
    const x = parseFloat(node.getAttribute('x') || 0), y = parseFloat(node.getAttribute('y') || 0);
    const w = parseFloat(node.getAttribute('width') || 0), h = parseFloat(node.getAttribute('height') || 0);
    if (w <= 0 || h <= 0) return '';
    return `M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h} Z`;
  }
  if (tag === 'circle') {
    const cx = parseFloat(node.getAttribute('cx') || 0), cy = parseFloat(node.getAttribute('cy') || 0);
    const r = parseFloat(node.getAttribute('r') || 0);
    if (r <= 0) return '';
    return `M${cx - r},${cy} A${r},${r} 0 1,0 ${cx + r},${cy} A${r},${r} 0 1,0 ${cx - r},${cy} Z`;
  }
  if (tag === 'ellipse') {
    const cx = parseFloat(node.getAttribute('cx') || 0), cy = parseFloat(node.getAttribute('cy') || 0);
    const rx = parseFloat(node.getAttribute('rx') || 0), ry = parseFloat(node.getAttribute('ry') || 0);
    if (rx <= 0 || ry <= 0) return '';
    return `M${cx - rx},${cy} A${rx},${ry} 0 1,0 ${cx + rx},${cy} A${rx},${ry} 0 1,0 ${cx - rx},${cy} Z`;
  }
  if (tag === 'polyline' || tag === 'polygon') {
    const pts = (node.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
    if (pts.length < 4) return '';
    let d = `M${pts[0]},${pts[1]}`;
    for (let i = 2; i + 1 < pts.length; i += 2) d += ` L${pts[i]},${pts[i + 1]}`;
    if (tag === 'polygon') d += ' Z';
    return d;
  }
  return '';
}

function WB3_drawWobbleLine(ctx, x1, y1, x2, y2, p) {
  const prog = Math.max(0, Math.min(1, Number(p) || 1));
  const mx = x1 + (x2 - x1) * 0.5;
  const my = y1 + (y2 - y1) * 0.5;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const amp = Math.min(6, Math.max(2, len * 0.014));
  const ex = x1 + (x2 - x1) * prog;
  const ey = y1 + (y2 - y1) * prog;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(x1 + (mx - x1) * prog + nx * amp, y1 + (my - y1) * prog + ny * amp, ex, ey);
  ctx.stroke();
}

function WB3_drawHighlighterSweep(ctx, x, y, w, h, color, p) {
  const prog = Math.max(0, Math.min(1, Number(p) || 0));
  if (prog <= 0 || w <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = color || '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(8, w * prog), h, Math.min(10, h * 0.45));
  ctx.fill();
  ctx.restore();
}

function WB3_easeInOut(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function WB3_orderPathsNearestNeighbor(strokes) {
  if (!Array.isArray(strokes) || strokes.length < 3) return strokes;
  const rem = strokes.slice().sort((a, b) => (b.len || 0) - (a.len || 0));
  const ordered = [rem.shift()];
  while (rem.length) {
    const prev = ordered[ordered.length - 1];
    const endPt = (prev && prev.pts && prev.pts[prev.pts.length - 1]) || { x: 0, y: 0 };
    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < rem.length; i++) {
      const sPt = (rem[i] && rem[i].pts && rem[i].pts[0]) || { x: 0, y: 0 };
      const dist = Math.hypot(sPt.x - endPt.x, sPt.y - endPt.y);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    }
    ordered.push(rem.splice(bestIdx, 1)[0]);
  }
  return ordered;
}

function WB3_parseCustomSvg(svgMarkup) {
  if (!svgMarkup || typeof svgMarkup !== 'string') return null;
  if (WB3_SvgCache.has(svgMarkup)) return WB3_SvgCache.get(svgMarkup);

  try {
    const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return null;

    const vbAttr = (svgEl.getAttribute('viewBox') || '0 0 800 480').trim().split(/[\s,]+/).map(Number);
    const vbX = vbAttr[0] || 0, vbY = vbAttr[1] || 0;
    const vbW = vbAttr[2] || 800, vbH = vbAttr[3] || 480;

    if (!WB.svgBox) {
      WB.svgBox = document.createElement('div');
      WB.svgBox.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:24px;height:24px;visibility:hidden;pointer-events:none;';
      document.body.appendChild(WB.svgBox);
    }
    const NS = 'http://www.w3.org/2000/svg';
    const hostSvg = document.createElementNS(NS, 'svg');
    hostSvg.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`);
    WB.svgBox.appendChild(hostSvg);

    const strokes = [];
    const shapes = svgEl.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon');
    shapes.forEach((node) => {
      const d = WB3_elementToPathD(node);
      if (!d) return;
      const pEl = document.createElementNS(NS, 'path');
      pEl.setAttribute('d', d);
      const transforms = [];
      let cur = node;
      while (cur && cur !== svgEl) {
        const tf = cur.getAttribute && cur.getAttribute('transform');
        if (tf) transforms.unshift(tf);
        cur = cur.parentElement;
      }
      if (transforms.length) pEl.setAttribute('transform', transforms.join(' '));
      hostSvg.appendChild(pEl);
      let len = 0;
      try { len = pEl.getTotalLength(); } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
      if (!(len > 0.5)) return;

      let ctm = null;
      try {
        const hostCtm = hostSvg.getScreenCTM();
        const nodeCtm = pEl.getScreenCTM();
        if (hostCtm && nodeCtm) ctm = hostCtm.inverse().multiply(nodeCtm);
      } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
      const steps = Math.min(80, Math.max(12, Math.ceil(len * 0.25)));
      const pts = [];
      for (let s = 0; s <= steps; s++) {
        let pt = pEl.getPointAtLength((len * s) / steps);
        if (ctm && typeof DOMPoint !== 'undefined') {
          pt = new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
        }
        pts.push({ x: (pt.x - vbX) / vbW, y: (pt.y - vbY) / vbH });
      }
      const strokeAttr = node.getAttribute('stroke') || svgEl.getAttribute('stroke');
      const fillAttr = node.getAttribute('fill') || svgEl.getAttribute('fill') || 'none';
      const hasFill = fillAttr && fillAttr !== 'none' && fillAttr !== 'transparent';
      const sw = parseFloat(node.getAttribute('stroke-width') || svgEl.getAttribute('stroke-width') || '3.0');
      const effectiveStroke = (strokeAttr && strokeAttr !== 'none') ? strokeAttr : (hasFill ? '#2C221E' : '#2C221E');
      strokes.push({
        pts,
        len,
        stroke: effectiveStroke,
        fill: hasFill ? fillAttr : null,
        sw: Math.max(1.5, Math.min(8, sw)),
        path2d: typeof Path2D !== 'undefined' ? new Path2D(d) : null
      });
    });

    // Nearest-neighbor stroke ordering (delegated to clean reusable helper)
    if (strokes.length > 2) {
      const ordered = WB3_orderPathsNearestNeighbor(strokes);
      strokes.splice(0, strokes.length, ...ordered);
    }

    if (hostSvg.parentElement) hostSvg.parentElement.removeChild(hostSvg);
    const parsed = { vbX, vbY, vbW, vbH, strokes };
    WB3_SvgCache.set(svgMarkup, parsed);
    return parsed;
  } catch (e) {
    return null;
  }
}

// ---------- Double-Pass Organic Marker Stroke + Exact Curve Tangent ----------
function WB3_strokePolyWithAngle(ctx, pts, p, opts = {}) {
  if (!pts || pts.length < 2 || p <= 0) return null;
  const lens = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    lens.push(total);
  }
  if (total < 0.5) return null;
  const target = total * Math.max(0, Math.min(1, p));

  const tracePass = (ox, oy) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    let lx = pts[0].x, ly = pts[0].y, ang = 0;
    for (let i = 1; i < pts.length; i++) {
      if (lens[i] <= target) {
        ctx.lineTo(pts[i].x + ox, pts[i].y + oy);
        lx = pts[i].x; ly = pts[i].y;
        ang = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
      } else {
        const seg = lens[i] - lens[i - 1] || 1;
        const f = (target - lens[i - 1]) / seg;
        lx = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f;
        ly = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f;
        ang = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
        ctx.lineTo(lx + ox, ly + oy);
        break;
      }
    }
    ctx.stroke();
    return { lx, ly, ang };
  };

  const main = tracePass(0, 0);
  // Subtle organic second ink pass for authentic hand-drawn marker texture
  if (opts.sketch !== false) {
    ctx.save();
    ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.25;
    ctx.lineWidth = Math.max(1, (ctx.lineWidth || 3) * 0.65);
    tracePass(0.9, 0.7);
    ctx.restore();
  }

  const dp = ctx.getTransform().transformPoint({ x: main.lx, y: main.ly });
  return { x: dp.x, y: dp.y, angle: main.ang, drawing: p < 0.995 };
}

// ---------- 1. IllustrationEngineV3 (AI SVG + Doodle Pack + Procedural) ----------
const IllustrationEngineV3 = {
  catalog: [
    'person_standing','person_thinking','person_presenting','person_working','person_celebrating',
    'team_group','customer_crowd','small_shop','office_building','growing_company','house',
    'hospital','school','city_skyline','tree','road','sun_clouds','laptop','server_cloud',
    'smartphone','ai_brain','microscope','dna_helix','book_open','rocket','car_truck',
    'gears_system','lightbulb_idea','scale_balance','bridge','seed_to_tree','target_goal',
    'coins_money','shield_security','heart_health','globe_world','bar_chart','line_growth_chart',
    'pie_chart','cycle_loop','staircase_steps'
  ],

  pickIllustrationForText(text, fallback = 'lightbulb_idea') {
    const t = String(text || '').toLowerCase();
    const rules = [
      [/grow|expand|startup|business|company|enterprise|scale up|شركة|نمو|توسع/, 'growing_company'],
      [/shop|store|retail|local|متجر/, 'small_shop'],
      [/office|headquarter|corporate|مكتب/, 'office_building'],
      [/team|group|staff|employees|colleague|فريق|موظف/, 'team_group'],
      [/customer|client|crowd|audience|users|عملاء|جمهور/, 'customer_crowd'],
      [/think|wonder|question|idea|ponder|فكر|تساؤل/, 'person_thinking'],
      [/present|teach|explain|lecture|coach|شرح|عرض/, 'person_presenting'],
      [/work|code|write|desk|study|عمل|دراسة/, 'person_working'],
      [/success|win|celebrat|happy|achieve|نجاح|فوز/, 'person_celebrating'],
      [/person|human|user|people|author|شخص|إنسان/, 'person_standing'],
      [/ai|neural|brain|intelligence|mind|cognitive|ذكاء|دماغ/, 'ai_brain'],
      [/heart|blood|pulse|cardio|قلب|دم/, 'heart_health'],
      [/hospital|clinic|doctor|medical|health|مستشفى|طب/, 'hospital'],
      [/school|university|campus|education|مدرسة|جامعة/, 'school'],
      [/dna|gene|biology|cell|حمض|خلية/, 'dna_helix'],
      [/microscope|lab|research|experiment|مختبر|بحث/, 'microscope'],
      [/server|cloud|network|internet|database|سحابة|خادم/, 'server_cloud'],
      [/laptop|computer|software|program|حاسوب|برمجة/, 'laptop'],
      [/phone|mobile|app|هاتف|تطبيق/, 'smartphone'],
      [/book|read|paper|article|learn|كتاب|ورقة/, 'book_open'],
      [/rocket|launch|fast|space|صاروخ|انطلاق/, 'rocket'],
      [/car|truck|transport|delivery|vehicle|سيارة|نقل/, 'car_truck'],
      [/gear|system|process|engine|workflow|نظام|تروس/, 'gears_system'],
      [/balance|law|justice|tradeoff|compare|ميزان|مقارنة/, 'scale_balance'],
      [/bridge|connect|link|transition|جسر|ربط/, 'bridge'],
      [/seed|plant|nature|habit|compound|بذرة|شجرة|عادة/, 'seed_to_tree'],
      [/tree|forest|eco|green|شجرة|بيئة/, 'tree'],
      [/road|path|journey|way|طريق|مسار/, 'road'],
      [/city|urban|skyline|مدينة/, 'city_skyline'],
      [/house|home|family|منزل|بيت/, 'house'],
      [/target|goal|aim|focus|هدف/, 'target_goal'],
      [/money|finance|invest|dollar|profit|revenue|مال|استثمار|ربح/, 'coins_money'],
      [/shield|security|protect|safe|أمان|حماية/, 'shield_security'],
      [/globe|world|global|earth|عالم|كرة/, 'globe_world'],
      [/chart|stat|percent|data|metric|رسم|إحصاء/, 'line_growth_chart'],
      [/stair|step|stage|level|خطوة|سلم/, 'staircase_steps'],
      [/cycle|loop|repeat|feedback|دورة|تكرار/, 'cycle_loop'],
      [/plan|schedule|planner|notebook|calendar|habit|routine|monday|wednesday|sunday|خطة|جدول|دفتر|عادة/, 'planner_notebook'],
      [/time|hour|clock|morning|evening|noon|minute|وقت|ساعة|صباح|مساء/, 'clock_time'],
      [/fail|collapse|flaw|bug|error|broken|ruin|guilt|فشل|خطأ|خلل/, 'broken_plan'],
    ];
    for (const [re, name] of rules) {
      if (re.test(t)) return name;
    }
    return fallback;
  },

  drawAiSvg(ctx, svgMarkup, box, progress, ink, accent) {
    const parsed = WB3_parseCustomSvg(svgMarkup);
    if (!parsed || !parsed.strokes.length) return null;
    const total = parsed.strokes.length;
    let tip = null;

    // Soft color fills fade in progressively as shapes finish (aligned with transformed pts)
    if (progress > 0.35) {
      ctx.save();
      parsed.strokes.forEach((st, idx) => {
        if (!st.fill || !st.pts || st.pts.length < 3) return;
        const sEnd = ((idx + 1) / total) * 0.90;
        const fp = Math.max(0, Math.min(1, (progress - sEnd * 0.7) / 0.25));
        if (fp <= 0) return;
        ctx.globalAlpha = fp * 0.72;
        ctx.fillStyle = st.fill;
        ctx.beginPath();
        st.pts.forEach((pt, k) => {
          const px = box.x + pt.x * box.w;
          const py = box.y + pt.y * box.h;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    // Progressive stroke-by-stroke drawing
    parsed.strokes.forEach((st, idx) => {
      const s0 = (idx / total) * 0.90;
      const s1 = ((idx + 1.15) / total) * 0.95;
      const localP = Math.max(0, Math.min(1, (progress - s0) / Math.max(0.05, s1 - s0)));
      if (localP <= 0) return;
      const scaledPts = st.pts.map(pt => ({
        x: box.x + pt.x * box.w,
        y: box.y + pt.y * box.h
      }));
      ctx.save();
      ctx.strokeStyle = st.stroke || ink;
      ctx.lineWidth = st.sw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const tTip = WB3_strokePolyWithAngle(ctx, scaledPts, localP);
      if (localP > 0 && localP < 1 && tTip) tip = tTip;
      else if (localP >= 1 && !tip && tTip) tip = tTip;
      ctx.restore();
    });

    return tip;
  },

  getPaths(name, accent = '#C26D2D') {
    const circle = (cx, cy, r, n = 22) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return pts;
    };
    const rect = (x, y, w, h) => [
      { x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }
    ];
    const arc = (cx, cy, r, a0, a1, n = 14) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i / n) * (a1 - a0);
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
      return pts;
    };
    const P = {
      person_standing: () => [
        { pts: circle(50, 22, 11), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 46, y: 20 }, { x: 46.5, y: 20.5 }], role: 'detail' },
        { pts: [{ x: 54, y: 20 }, { x: 54.5, y: 20.5 }], role: 'detail' },
        { pts: arc(50, 23, 5, 0.2, Math.PI - 0.2, 8), role: 'detail' },
        { pts: [{ x: 38, y: 37 }, { x: 62, y: 37 }, { x: 58, y: 64 }, { x: 42, y: 64 }, { x: 38, y: 37 }], role: 'structure', fill: accent },
        { pts: [{ x: 38, y: 40 }, { x: 26, y: 56 }], role: 'structure' },
        { pts: [{ x: 62, y: 40 }, { x: 74, y: 56 }], role: 'structure' },
        { pts: [{ x: 44, y: 64 }, { x: 41, y: 92 }], role: 'structure' },
        { pts: [{ x: 56, y: 64 }, { x: 59, y: 92 }], role: 'structure' },
      ],
      person_thinking: () => [
        { pts: circle(44, 26, 11), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 40, y: 24 }, { x: 40.5, y: 24.5 }], role: 'detail' },
        { pts: [{ x: 48, y: 24 }, { x: 48.5, y: 24.5 }], role: 'detail' },
        { pts: [{ x: 34, y: 39 }, { x: 54, y: 39 }, { x: 52, y: 67 }, { x: 36, y: 67 }, { x: 34, y: 39 }], role: 'structure', fill: accent },
        { pts: [{ x: 54, y: 44 }, { x: 63, y: 38 }, { x: 52, y: 32 }], role: 'structure' },
        { pts: [{ x: 34, y: 44 }, { x: 26, y: 58 }], role: 'structure' },
        { pts: [{ x: 39, y: 67 }, { x: 37, y: 92 }], role: 'structure' },
        { pts: [{ x: 49, y: 67 }, { x: 52, y: 92 }], role: 'structure' },
        { pts: circle(64, 24, 2.5, 10), role: 'accent' },
        { pts: circle(71, 18, 4, 12), role: 'accent' },
        { pts: circle(82, 13, 9, 16), role: 'accent', fill: '#FEF3C7' },
      ],
      person_presenting: () => [
        { pts: circle(26, 26, 9), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 18, y: 37 }, { x: 34, y: 37 }, { x: 33, y: 64 }, { x: 19, y: 64 }, { x: 18, y: 37 }], role: 'structure', fill: accent },
        { pts: [{ x: 34, y: 41 }, { x: 52, y: 32 }], role: 'structure' },
        { pts: [{ x: 22, y: 64 }, { x: 20, y: 90 }], role: 'structure' },
        { pts: [{ x: 30, y: 64 }, { x: 32, y: 90 }], role: 'structure' },
        { pts: rect(50, 14, 42, 34), role: 'structure', fill: '#FFFFFF' },
        { pts: [{ x: 62, y: 48 }, { x: 54, y: 88 }], role: 'detail' },
        { pts: [{ x: 80, y: 48 }, { x: 88, y: 88 }], role: 'detail' },
        { pts: [{ x: 56, y: 38 }, { x: 66, y: 30 }, { x: 74, y: 34 }, { x: 86, y: 21 }], role: 'accent' },
      ],
      person_celebrating: () => [
        { pts: circle(50, 22, 10), role: 'structure', fill: '#FCD5B5' },
        { pts: arc(50, 23, 5, 0.15, Math.PI - 0.15, 8), role: 'detail' },
        { pts: [{ x: 40, y: 35 }, { x: 60, y: 35 }, { x: 57, y: 64 }, { x: 43, y: 64 }, { x: 40, y: 35 }], role: 'structure', fill: accent },
        { pts: [{ x: 40, y: 38 }, { x: 22, y: 18 }], role: 'structure' },
        { pts: [{ x: 60, y: 38 }, { x: 78, y: 18 }], role: 'structure' },
        { pts: [{ x: 45, y: 64 }, { x: 38, y: 92 }], role: 'structure' },
        { pts: [{ x: 55, y: 64 }, { x: 62, y: 92 }], role: 'structure' },
      ],
      team_group: () => [
        { pts: circle(24, 34, 8), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 14, y: 45 }, { x: 34, y: 45 }, { x: 32, y: 78 }, { x: 16, y: 78 }, { x: 14, y: 45 }], role: 'structure', fill: '#3B82F6' },
        { pts: circle(76, 34, 8), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 66, y: 45 }, { x: 86, y: 45 }, { x: 84, y: 78 }, { x: 68, y: 78 }, { x: 66, y: 45 }], role: 'structure', fill: '#10B981' },
        { pts: circle(50, 26, 9.5), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 38, y: 38 }, { x: 62, y: 38 }, { x: 60, y: 82 }, { x: 40, y: 82 }, { x: 38, y: 38 }], role: 'structure', fill: accent },
      ],
      small_shop: () => [
        { pts: rect(18, 38, 64, 48), role: 'structure', fill: '#FEF3C7' },
        { pts: [{ x: 12, y: 38 }, { x: 22, y: 20 }, { x: 78, y: 20 }, { x: 88, y: 38 }, { x: 12, y: 38 }], role: 'structure', fill: accent },
        { pts: rect(38, 56, 24, 30), role: 'detail', fill: '#FFFFFF' },
      ],
      growing_company: () => [
        { pts: rect(8, 56, 26, 32), role: 'structure', fill: '#FEF3C7' },
        { pts: [{ x: 6, y: 56 }, { x: 21, y: 42 }, { x: 36, y: 56 }], role: 'structure', fill: '#F59E0B' },
        { pts: [{ x: 36, y: 44 }, { x: 54, y: 22 }], role: 'accent' },
        { pts: [{ x: 46, y: 23 }, { x: 54, y: 22 }, { x: 53, y: 30 }], role: 'accent' },
        { pts: rect(52, 14, 40, 74), role: 'structure', fill: '#DBEAFE' },
        { pts: rect(58, 22, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(76, 22, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(58, 38, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(76, 38, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(66, 70, 12, 18), role: 'detail', fill: accent },
      ],
      bar_chart: () => [
        { pts: [{ x: 14, y: 16 }, { x: 14, y: 84 }, { x: 88, y: 84 }], role: 'structure' },
        { pts: rect(24, 58, 12, 26), role: 'detail', fill: '#93C5FD' },
        { pts: rect(44, 42, 12, 42), role: 'detail', fill: '#60A5FA' },
        { pts: rect(64, 24, 12, 60), role: 'accent', fill: accent },
      ],
      line_growth_chart: () => [
        { pts: [{ x: 14, y: 16 }, { x: 14, y: 84 }, { x: 88, y: 84 }], role: 'structure' },
        { pts: [{ x: 20, y: 74 }, { x: 40, y: 56 }, { x: 58, y: 60 }, { x: 82, y: 22 }], role: 'accent' },
        { pts: [{ x: 72, y: 24 }, { x: 82, y: 22 }, { x: 80, y: 32 }], role: 'accent' },
      ],
      lightbulb_idea: () => [
        { pts: arc(50, 38, 22, Math.PI * 0.75, Math.PI * 2.25, 20), role: 'structure', fill: '#FEF08A' },
        { pts: [{ x: 35, y: 54 }, { x: 40, y: 68 }, { x: 60, y: 68 }, { x: 65, y: 54 }], role: 'structure', fill: '#FEF08A' },
        { pts: rect(41, 68, 18, 14), role: 'detail', fill: '#CBD5E1' },
      ],
      seed_to_tree: () => [
        { pts: [{ x: 8, y: 86 }, { x: 92, y: 86 }], role: 'detail' },
        { pts: circle(20, 80, 5, 10), role: 'accent', fill: '#B45309' },
        { pts: [{ x: 42, y: 86 }, { x: 42, y: 66 }, { x: 35, y: 58 }], role: 'structure' },
        { pts: [{ x: 72, y: 86 }, { x: 72, y: 44 }], role: 'structure' },
        { pts: circle(72, 32, 18, 16), role: 'structure', fill: '#86EFAC' },
      ],
      target_goal: () => [
        { pts: circle(50, 50, 36, 24), role: 'structure', fill: '#FEE2E2' },
        { pts: circle(50, 50, 24, 20), role: 'structure', fill: '#FFFFFF' },
        { pts: circle(50, 50, 11, 16), role: 'accent', fill: accent },
      ],
      staircase_steps: () => [
        { pts: [{ x: 12, y: 84 }, { x: 32, y: 84 }, { x: 32, y: 66 }, { x: 52, y: 66 }, { x: 52, y: 48 }, { x: 72, y: 48 }, { x: 72, y: 28 }, { x: 88, y: 28 }], role: 'structure' },
        { pts: [{ x: 18, y: 64 }, { x: 80, y: 16 }], role: 'accent' },
        { pts: [{ x: 70, y: 17 }, { x: 80, y: 16 }, { x: 78, y: 26 }], role: 'accent' },
      ],
      person_working: () => [
        { pts: circle(34, 28, 9), role: 'structure', fill: '#FCD5B5' },
        { pts: [{ x: 24, y: 40 }, { x: 44, y: 40 }, { x: 42, y: 62 }, { x: 26, y: 62 }, { x: 24, y: 40 }], role: 'structure', fill: accent },
        { pts: [{ x: 10, y: 62 }, { x: 90, y: 62 }], role: 'structure' },
        { pts: [{ x: 20, y: 62 }, { x: 20, y: 88 }], role: 'detail' },
        { pts: [{ x: 80, y: 62 }, { x: 80, y: 88 }], role: 'detail' },
        { pts: [{ x: 50, y: 62 }, { x: 56, y: 42 }, { x: 82, y: 42 }, { x: 76, y: 62 }], role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 42, y: 48 }, { x: 55, y: 58 }], role: 'detail' },
      ],
      customer_crowd: () => [
        { pts: circle(22, 36, 7), role: 'structure', fill: '#FCD5B5' },
        { pts: rect(14, 46, 16, 26), role: 'structure', fill: '#93C5FD' },
        { pts: circle(50, 30, 8), role: 'structure', fill: '#FCD5B5' },
        { pts: rect(40, 41, 20, 31), role: 'structure', fill: accent },
        { pts: circle(78, 36, 7), role: 'structure', fill: '#FCD5B5' },
        { pts: rect(70, 46, 16, 26), role: 'structure', fill: '#A7F3D0' },
        { pts: [{ x: 8, y: 82 }, { x: 92, y: 82 }], role: 'detail' },
      ],
      office_building: () => [
        { pts: rect(24, 14, 52, 74), role: 'structure', fill: '#DBEAFE' },
        { pts: rect(32, 24, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(58, 24, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(32, 42, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(58, 42, 10, 10), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(42, 66, 16, 22), role: 'accent', fill: accent },
      ],
      house: () => [
        { pts: [{ x: 16, y: 46 }, { x: 50, y: 18 }, { x: 84, y: 46 }, { x: 16, y: 46 }], role: 'structure', fill: accent },
        { pts: rect(24, 46, 52, 40), role: 'structure', fill: '#FEF3C7' },
        { pts: rect(42, 60, 16, 26), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(28, 54, 10, 10), role: 'detail', fill: '#DBEAFE' },
      ],
      hospital: () => [
        { pts: rect(20, 22, 60, 66), role: 'structure', fill: '#FFFFFF' },
        { pts: [{ x: 44, y: 32 }, { x: 56, y: 32 }, { x: 56, y: 40 }, { x: 64, y: 40 }, { x: 64, y: 50 }, { x: 56, y: 50 }, { x: 56, y: 58 }, { x: 44, y: 58 }, { x: 44, y: 50 }, { x: 36, y: 50 }, { x: 36, y: 40 }, { x: 44, y: 40 }, { x: 44, y: 32 }], role: 'accent', fill: '#EF4444' },
        { pts: rect(40, 68, 20, 20), role: 'detail', fill: '#DBEAFE' },
      ],
      school: () => [
        { pts: [{ x: 14, y: 44 }, { x: 50, y: 24 }, { x: 86, y: 44 }], role: 'structure', fill: accent },
        { pts: rect(20, 44, 60, 42), role: 'structure', fill: '#FEF3C7' },
        { pts: circle(50, 35, 5), role: 'detail', fill: '#FFFFFF' },
        { pts: rect(42, 60, 16, 26), role: 'detail', fill: '#FFFFFF' },
      ],
      city_skyline: () => [
        { pts: rect(12, 42, 20, 46), role: 'structure', fill: '#DBEAFE' },
        { pts: rect(36, 18, 26, 70), role: 'structure', fill: '#E0E7FF' },
        { pts: rect(66, 32, 22, 56), role: 'structure', fill: '#FEF3C7' },
        { pts: [{ x: 6, y: 88 }, { x: 94, y: 88 }], role: 'detail' },
      ],
      tree: () => [
        { pts: rect(45, 56, 10, 32), role: 'structure', fill: '#B45309' },
        { pts: circle(50, 38, 22), role: 'structure', fill: '#86EFAC' },
        { pts: circle(36, 44, 14), role: 'detail', fill: '#86EFAC' },
        { pts: circle(64, 44, 14), role: 'detail', fill: '#86EFAC' },
      ],
      road: () => [
        { pts: [{ x: 16, y: 88 }, { x: 42, y: 20 }], role: 'structure' },
        { pts: [{ x: 84, y: 88 }, { x: 58, y: 20 }], role: 'structure' },
        { pts: [{ x: 50, y: 82 }, { x: 50, y: 68 }], role: 'accent' },
        { pts: [{ x: 50, y: 56 }, { x: 50, y: 44 }], role: 'accent' },
        { pts: [{ x: 50, y: 34 }, { x: 50, y: 24 }], role: 'accent' },
      ],
      sun_clouds: () => [
        { pts: circle(34, 34, 14), role: 'accent', fill: '#FEF08A' },
        { pts: circle(54, 46, 14), role: 'structure', fill: '#FFFFFF' },
        { pts: circle(68, 48, 11), role: 'structure', fill: '#FFFFFF' },
        { pts: [{ x: 40, y: 58 }, { x: 78, y: 58 }], role: 'structure' },
      ],
      laptop: () => [
        { pts: rect(22, 24, 56, 38), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 14, y: 64 }, { x: 86, y: 64 }, { x: 92, y: 76 }, { x: 8, y: 76 }, { x: 14, y: 64 }], role: 'structure', fill: '#CBD5E1' },
        { pts: [{ x: 32, y: 36 }, { x: 48, y: 36 }], role: 'accent' },
        { pts: [{ x: 32, y: 46 }, { x: 64, y: 46 }], role: 'detail' },
      ],
      server_cloud: () => [
        { pts: circle(38, 36, 14), role: 'structure', fill: '#DBEAFE' },
        { pts: circle(56, 32, 16), role: 'structure', fill: '#DBEAFE' },
        { pts: circle(68, 40, 11), role: 'structure', fill: '#DBEAFE' },
        { pts: rect(24, 58, 52, 12), role: 'detail', fill: '#E2E8F0' },
        { pts: rect(24, 74, 52, 12), role: 'detail', fill: '#E2E8F0' },
        { pts: [{ x: 50, y: 48 }, { x: 50, y: 58 }], role: 'accent' },
      ],
      smartphone: () => [
        { pts: rect(32, 14, 36, 72), role: 'structure', fill: '#DBEAFE' },
        { pts: rect(36, 22, 28, 52), role: 'detail', fill: '#FFFFFF' },
        { pts: circle(50, 80, 3), role: 'accent' },
      ],
      ai_brain: () => [
        { pts: arc(40, 44, 20, Math.PI * 0.5, Math.PI * 1.65, 16), role: 'structure', fill: '#FCE7F3' },
        { pts: arc(60, 44, 20, -Math.PI * 0.65, Math.PI * 0.5, 16), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 50, y: 24 }, { x: 50, y: 66 }], role: 'detail' },
        { pts: circle(36, 40, 4), role: 'accent', fill: accent },
        { pts: circle(64, 40, 4), role: 'accent', fill: accent },
        { pts: [{ x: 40, y: 40 }, { x: 60, y: 40 }], role: 'accent' },
        { pts: [{ x: 38, y: 52 }, { x: 62, y: 52 }], role: 'accent' },
      ],
      microscope: () => [
        { pts: [{ x: 26, y: 84 }, { x: 74, y: 84 }], role: 'structure' },
        { pts: [{ x: 60, y: 84 }, { x: 68, y: 54 }, { x: 54, y: 34 }], role: 'structure' },
        { pts: [{ x: 36, y: 22 }, { x: 52, y: 46 }, { x: 44, y: 52 }, { x: 28, y: 28 }, { x: 36, y: 22 }], role: 'accent', fill: '#DBEAFE' },
        { pts: [{ x: 30, y: 64 }, { x: 54, y: 64 }], role: 'detail' },
      ],
      dna_helix: () => [
        { pts: [{ x: 32, y: 16 }, { x: 68, y: 38 }, { x: 32, y: 62 }, { x: 68, y: 84 }], role: 'structure' },
        { pts: [{ x: 68, y: 16 }, { x: 32, y: 38 }, { x: 68, y: 62 }, { x: 32, y: 84 }], role: 'accent' },
        { pts: [{ x: 38, y: 27 }, { x: 62, y: 27 }], role: 'detail' },
        { pts: [{ x: 38, y: 50 }, { x: 62, y: 50 }], role: 'detail' },
        { pts: [{ x: 38, y: 73 }, { x: 62, y: 73 }], role: 'detail' },
      ],
      book_open: () => [
        { pts: [{ x: 14, y: 28 }, { x: 50, y: 34 }, { x: 50, y: 76 }, { x: 14, y: 70 }, { x: 14, y: 28 }], role: 'structure', fill: '#FEF3C7' },
        { pts: [{ x: 86, y: 28 }, { x: 50, y: 34 }, { x: 50, y: 76 }, { x: 86, y: 70 }, { x: 86, y: 28 }], role: 'structure', fill: '#FFFFFF' },
        { pts: [{ x: 22, y: 44 }, { x: 42, y: 47 }], role: 'detail' },
        { pts: [{ x: 58, y: 47 }, { x: 78, y: 44 }], role: 'accent' },
      ],
      rocket: () => [
        { pts: [{ x: 50, y: 12 }, { x: 66, y: 38 }, { x: 62, y: 68 }, { x: 38, y: 68 }, { x: 34, y: 38 }, { x: 50, y: 12 }], role: 'structure', fill: '#DBEAFE' },
        { pts: circle(50, 42, 7), role: 'detail', fill: '#FFFFFF' },
        { pts: [{ x: 36, y: 56 }, { x: 24, y: 72 }, { x: 38, y: 68 }], role: 'accent', fill: accent },
        { pts: [{ x: 64, y: 56 }, { x: 76, y: 72 }, { x: 62, y: 68 }], role: 'accent', fill: accent },
        { pts: [{ x: 44, y: 72 }, { x: 50, y: 88 }, { x: 56, y: 72 }], role: 'accent', fill: '#F59E0B' },
      ],
      car_truck: () => [
        { pts: rect(14, 46, 52, 26), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 66, y: 52 }, { x: 84, y: 52 }, { x: 88, y: 72 }, { x: 66, y: 72 }], role: 'structure', fill: accent },
        { pts: circle(28, 76, 8), role: 'detail', fill: '#334155' },
        { pts: circle(72, 76, 8), role: 'detail', fill: '#334155' },
      ],
      gears_system: () => [
        { pts: circle(38, 42, 18), role: 'structure', fill: '#E2E8F0' },
        { pts: circle(38, 42, 7), role: 'detail', fill: '#FFFFFF' },
        { pts: circle(66, 60, 14), role: 'accent', fill: '#FEF3C7' },
        { pts: circle(66, 60, 5), role: 'detail', fill: '#FFFFFF' },
      ],
      scale_balance: () => [
        { pts: [{ x: 50, y: 20 }, { x: 50, y: 82 }], role: 'structure' },
        { pts: [{ x: 34, y: 82 }, { x: 66, y: 82 }], role: 'structure' },
        { pts: [{ x: 20, y: 32 }, { x: 80, y: 26 }], role: 'accent' },
        { pts: [{ x: 14, y: 54 }, { x: 28, y: 54 }, { x: 21, y: 32 }, { x: 14, y: 54 }], role: 'detail', fill: '#DBEAFE' },
        { pts: [{ x: 72, y: 48 }, { x: 86, y: 48 }, { x: 79, y: 26 }, { x: 72, y: 48 }], role: 'detail', fill: '#FEF3C7' },
      ],
      bridge: () => [
        { pts: [{ x: 10, y: 66 }, { x: 90, y: 66 }], role: 'structure' },
        { pts: arc(50, 66, 32, Math.PI, 0, 18), role: 'accent' },
        { pts: [{ x: 26, y: 66 }, { x: 26, y: 84 }], role: 'detail' },
        { pts: [{ x: 74, y: 66 }, { x: 74, y: 84 }], role: 'detail' },
      ],
      coins_money: () => [
        { pts: circle(38, 56, 18), role: 'structure', fill: '#FEF08A' },
        { pts: circle(60, 44, 18), role: 'accent', fill: '#FDE047' },
        { pts: [{ x: 60, y: 34 }, { x: 60, y: 54 }], role: 'detail' },
      ],
      shield_security: () => [
        { pts: [{ x: 24, y: 22 }, { x: 50, y: 14 }, { x: 76, y: 22 }, { x: 72, y: 60 }, { x: 50, y: 84 }, { x: 28, y: 60 }, { x: 24, y: 22 }], role: 'structure', fill: '#D1FAE5' },
        { pts: [{ x: 38, y: 48 }, { x: 47, y: 58 }, { x: 64, y: 38 }], role: 'accent' },
      ],
      heart_health: () => [
        { pts: [{ x: 50, y: 80 }, { x: 20, y: 50 }, { x: 24, y: 28 }, { x: 42, y: 24 }, { x: 50, y: 36 }, { x: 58, y: 24 }, { x: 76, y: 28 }, { x: 80, y: 50 }, { x: 50, y: 80 }], role: 'structure', fill: '#FECACA' },
        { pts: [{ x: 28, y: 50 }, { x: 40, y: 50 }, { x: 46, y: 38 }, { x: 54, y: 60 }, { x: 60, y: 50 }, { x: 72, y: 50 }], role: 'accent' },
      ],
      globe_world: () => [
        { pts: circle(50, 50, 32), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 18, y: 50 }, { x: 82, y: 50 }], role: 'detail' },
        { pts: [{ x: 50, y: 18 }, { x: 50, y: 82 }], role: 'detail' },
        { pts: arc(50, 50, 32, -0.6, 0.6, 10), role: 'accent' },
      ],
      pie_chart: () => [
        { pts: circle(50, 50, 32), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 50, y: 50 }, { x: 50, y: 18 }], role: 'detail' },
        { pts: [{ x: 50, y: 50 }, { x: 80, y: 58 }], role: 'accent' },
      ],
      cycle_loop: () => [
        { pts: arc(50, 50, 28, 0.3, Math.PI * 1.1, 14), role: 'structure' },
        { pts: arc(50, 50, 28, Math.PI + 0.3, Math.PI * 2.1, 14), role: 'accent' },
        { pts: [{ x: 22, y: 40 }, { x: 24, y: 52 }, { x: 34, y: 48 }], role: 'structure' },
        { pts: [{ x: 78, y: 60 }, { x: 76, y: 48 }, { x: 66, y: 52 }], role: 'accent' },
      ],
      planner_notebook: () => [
        { pts: rect(22, 16, 56, 70), role: 'structure', fill: '#FEF3C7' },
        { pts: [{ x: 22, y: 30 }, { x: 78, y: 30 }], role: 'accent' },
        { pts: [{ x: 32, y: 42 }, { x: 68, y: 42 }], role: 'detail' },
        { pts: [{ x: 32, y: 54 }, { x: 68, y: 54 }], role: 'detail' },
        { pts: [{ x: 32, y: 66 }, { x: 58, y: 66 }], role: 'detail' },
        { pts: [{ x: 20, y: 24 }, { x: 26, y: 24 }], role: 'accent' },
        { pts: [{ x: 20, y: 40 }, { x: 26, y: 40 }], role: 'accent' },
        { pts: [{ x: 20, y: 56 }, { x: 26, y: 56 }], role: 'accent' },
        { pts: [{ x: 20, y: 72 }, { x: 26, y: 72 }], role: 'accent' },
      ],
      clock_time: () => [
        { pts: circle(50, 50, 32), role: 'structure', fill: '#DBEAFE' },
        { pts: [{ x: 50, y: 50 }, { x: 50, y: 28 }], role: 'accent' },
        { pts: [{ x: 50, y: 50 }, { x: 68, y: 56 }], role: 'structure' },
        { pts: circle(50, 50, 3), role: 'accent', fill: accent },
      ],
      broken_plan: () => [
        { pts: rect(22, 18, 56, 66), role: 'structure', fill: '#FEE2E2' },
        { pts: [{ x: 30, y: 34 }, { x: 70, y: 34 }], role: 'detail' },
        { pts: [{ x: 30, y: 48 }, { x: 70, y: 48 }], role: 'detail' },
        { pts: [{ x: 28, y: 28 }, { x: 72, y: 74 }], role: 'accent' },
        { pts: [{ x: 72, y: 28 }, { x: 28, y: 74 }], role: 'accent' },
      ],
    };
    return (P[name] || P.lightbulb_idea)();
  },

  drawProcedural(ctx, name, box, progress, ink, accent, seed = 1, fallbackIconName = null, useDoodlePack = false) {
    // Only use OpenMoji Doodle Pack when explicitly requested, and NEVER fall through on completion
    if (useDoodlePack && fallbackIconName && typeof WB !== 'undefined' && WB.byName) {
      const ic = WB.byName.get(fallbackIconName);
      if (ic && ic.kind === 'd' && typeof drawIconStrokes === 'function') {
        const s = Math.min(box.w, box.h);
        const sqBox = { x: box.x + (box.w - s) / 2, y: box.y + (box.h - s) / 2, s };
        return drawIconStrokes(ctx, ic, sqBox, progress, Math.max(0, (progress - 0.5) * 2), ink, accent);
      }
    }

    const paths = this.getPaths(name, accent);
    const total = paths.length || 1;
    let tip = null;

    if (progress > 0.50) {
      const washAlpha = Math.min(0.32, ((progress - 0.50) / 0.50) * 0.32);
      ctx.save();
      ctx.globalAlpha = washAlpha;
      paths.forEach((p) => {
        if (!p.fill || p.pts.length < 3) return;
        ctx.fillStyle = p.fill;
        ctx.beginPath();
        p.pts.forEach((pt, idx) => {
          const px = box.x + (pt.x / 100) * box.w;
          const py = box.y + (pt.y / 100) * box.h;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    const ordered = [
      ...paths.filter(p => p.role === 'structure'),
      ...paths.filter(p => p.role === 'detail'),
      ...paths.filter(p => p.role === 'accent'),
    ];
    ordered.forEach((p, idx) => {
      const s0 = (idx / total) * 0.88;
      const s1 = ((idx + 1.2) / total) * 0.92;
      const localP = Math.max(0, Math.min(1, (progress - s0) / Math.max(0.06, s1 - s0)));
      if (localP <= 0) return;
      const scaledPts = p.pts.map((pt, k) => {
        const wob = Math.sin(seed * 0.7 + idx * 3.1 + k * 1.9) * 1.0;
        return {
          x: box.x + (pt.x / 100) * box.w + wob,
          y: box.y + (pt.y / 100) * box.h - wob * 0.5
        };
      });
      ctx.save();
      ctx.strokeStyle = p.role === 'accent' ? accent : ink;
      ctx.lineWidth = p.role === 'structure' ? 3.5 : (p.role === 'accent' ? 3.1 : 2.3);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const tTip = WB3_strokePolyWithAngle(ctx, scaledPts, localP);
      if (localP > 0 && localP < 1 && tTip) tip = tTip;
      else if (localP >= 1 && !tip && tTip) tip = tTip;
      ctx.restore();
    });
    return tip;
  }
};

// ---------- 2. Full AI Scene & Custom SVG Director (Gemini-Powered) ----------
// ---------- Unified BiDi & Punctuation Text Engine ----------
const WB3_TextEngine = {
  isArabic(text) {
    return /[\u0600-\u06FF]/.test(String(text || ''));
  },
  clean(text) {
    return String(text || '')
      .replace(/\s+([.,!?;:»”’)\]])/g, '$1')
      .replace(/([«“‘(\[])\s+/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
  },
  applyDirection(ctx, text, align = 'center') {
    const ar = this.isArabic(text);
    ctx.direction = ar ? 'rtl' : 'ltr';
    if (align === 'start') ctx.textAlign = ar ? 'right' : 'left';
    else if (align === 'end') ctx.textAlign = ar ? 'left' : 'right';
    else ctx.textAlign = align;
    return ar;
  },
  wrap(ctx, text, maxW, font, maxLines = 4) {
    const cleanText = this.clean(text);
    if (!cleanText) return [];
    ctx.font = font;
    // Keep trailing punctuation attached to its word token
    const tokens = cleanText.split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const tok of tokens) {
      const test = cur ? `${cur} ${tok}` : tok;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = tok;
        if (lines.length >= maxLines - 1) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }
};

// ---------- Unified Visual Design System (5 Named Output Presets) ----------
const WB3_DESIGN_STYLES = {
  classic_whiteboard: { label: 'Classic Whiteboard', hand: true, cardBg: '#FFFFFF', lineWidth: 3.2, radius: 16, accent: '#1E3A5F' },
  modern_educational: { label: 'Modern Educational', hand: true, cardBg: '#F8FAFC', lineWidth: 2.8, radius: 22, accent: '#4F46E5' },
  minimal_hand_drawn: { label: 'Minimal Hand Drawn', hand: true, cardBg: '#FFFEFB', lineWidth: 3.6, radius: 12, accent: '#334155' },
  professional_explainer: { label: 'Professional Explainer', hand: false, cardBg: '#FFFFFF', lineWidth: 2.6, radius: 20, accent: '#0F766E' },
  hybrid_whiteboard: { label: 'Hybrid Whiteboard', hand: true, cardBg: '#FFFFFF', lineWidth: 3.0, radius: 18, accent: '#B45309' }
};

function WB3_limitWords(str, maxWords = 4) {
  const clean = String(str || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (typeof state !== 'undefined' && state.wbConciseText === false) return clean;
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= maxWords) return clean;
  return words.slice(0, maxWords).join(' ').replace(/[،,.;:!?؛]+$/, '');
}

const AIDirectorV3 = {
  async generateFullStoryboard(rawText, apiKey, model = 'gemini-3.5-flash-lite', onProgress) {
    if (!apiKey) throw new Error('يرجى إدخال مفتاح Gemini API أولاً لتشغيل المخرج الذكي الكامل.');
    const cleanText = String(rawText || '').trim();
    if (!cleanText) throw new Error('أدخل نصاً أو استورد ملف PDF أولاً.');

    const brief = [
      document.getElementById('wb-art-audience')?.value,
      document.getElementById('wb-art-style')?.value,
      document.getElementById('wb-art-density')?.value
    ].filter(Boolean).join('; ');

    if (onProgress) onProgress('الذكاء الاصطناعي يحلل النص ويقسمه إلى مشاهد متماسكة...');
    const visualNotes = [];
    const strippedText = cleanText
      .replace(/\[\s*\d{1,2}:\d{2}\s*[–—-]\s*\d{1,2}:\d{2}\s*\]/g, ' ')
      .replace(/\[\s*Visual\s*Note\s*:([^\]]+)\]/gi, (_, note) => { visualNotes.push(note.trim()); return ' '; })
      .replace(/\s+/g, ' ')
      .trim();

    // Build compact sample of loaded SVG repo vocabulary so Gemini maps Arabic/English metaphors directly to available scenes
    let repoVocabHint = '';
    if (GitHubSceneRepo.items.length > 0) {
      const seenVocab = new Set();
      const sample = [];
      for (let i = 0; i < GitHubSceneRepo.items.length && sample.length < 75; i++) {
        const kw = String(GitHubSceneRepo.items[i].t || '').trim();
        if (kw && !seenVocab.has(kw)) {
          seenVocab.add(kw);
          sample.push(kw);
        }
      }
      if (sample.length) {
        repoVocabHint = `\nAvailable SVG Scene Library (${GitHubSceneRepo.repo || 'loaded'} - ${GitHubSceneRepo.items.length} SVGs). Sample scene names: ${sample.join(', ')}.`;
      }
    }

    // Step 1: Split long scripts into chunks (~3000 chars each) so Gemini NEVER truncates or drops scenes
    const fullSource = strippedText || cleanText;
    const rawSents = fullSource.match(/[^.!?؟]+[.!?؟]*\s*/g) || [fullSource];
    const textChunks = [];
    let curChunk = '';
    for (const part of rawSents) {
      const piece = part.trim();
      if (!piece) continue;
      if (curChunk && (curChunk.length + piece.length + 1) > 3000) {
        textChunks.push(curChunk.trim());
        curChunk = piece;
      } else {
        curChunk += (curChunk ? ' ' : '') + piece;
      }
    }
    if (curChunk.trim()) textChunks.push(curChunk.trim());

    const WB3_TEMPLATE_FAMILY = {
      // Visual (SVG artwork)
      hero_visual: 'visual', visual_bullets: 'visual', stat_with_visual: 'visual', wrong_belief_cross: 'visual',
      // Compare & Decision
      split_compare: 'compare', myth_vs_fact: 'compare', scale_balance: 'compare', crossroads_fork: 'compare',
      chat_bubble_dialogue: 'compare', venn_overlap: 'compare',
      // Sequence & Journey
      process_steps: 'sequence', cycle_loop: 'sequence', timeline_flow: 'sequence', progress_stairs: 'sequence',
      bridge_gap: 'sequence', domino_effect: 'sequence',
      // Structure & Systems
      pyramid_levels: 'structure', matrix_2x2: 'structure', funnel_stages: 'structure', wheel_segments: 'structure',
      radar_web: 'structure', cause_effect_pairs: 'structure', visual_equation: 'structure', iceberg_hidden: 'structure',
      traffic_light: 'structure',
      // Metrics, Energy & Time
      big_stat: 'metrics', battery_charge: 'metrics', habit_tracker_grid: 'metrics', hourglass_timer: 'metrics',
      // Editorial & Spotlight
      typography_quote: 'editorial', quote_with_book: 'editorial', question_focus: 'editorial', key_points: 'editorial'
    };

    const WB3_VALID_TEMPLATES = new Set(Object.keys(WB3_TEMPLATE_FAMILY));

    function WB3_extractStatFromText(txt) {
      const s = String(txt || '');
      const m = s.match(/(\b\d+(?:[.,]\d+)?\s*(?:%|x|X|×|hrs?|h|mins?|m|days?|d|yrs?|y|weeks?|k|M|B)\b|\b\d{1,3}\/\d{1,3}\b|\$\d+(?:[.,]\d+)?[kMB]?)/);
      return m ? m[1].trim() : '';
    }

    function WB3_splitTwoClauses(txt) {
      const clean = String(txt || '').replace(/\s+/g, ' ').trim();
      if (!clean) return ['', ''];
      const parts = clean.split(/(?:[.!?؟;؛]+|\s+—\s+|\s+vs\.?\s+|\s+مقابل\s+|\s+بينما\s+|\s+لكن\s+|\s+however\s+|\s+while\s+)/i)
        .map(p => p.trim()).filter(p => p.length > 2);
      if (parts.length >= 2) return [WB3_limitWords(parts[0], 10), WB3_limitWords(parts[1], 10)];
      const words = clean.split(' ');
      if (words.length >= 6) {
        const mid = Math.ceil(words.length / 2);
        return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
      }
      return [clean, ''];
    }

    function WB3_validateAndRepairScene(raw, prevLayout, prevFamily) {
      const s = { ...raw };
      let tpl = String(s.layoutTemplate || 'hero_visual').toLowerCase().trim();
      if (!WB3_VALID_TEMPLATES.has(tpl)) tpl = 'hero_visual';

      const steps = Array.isArray(s.steps)
        ? s.steps.map(x => String(x || '').trim()).filter(Boolean).slice(0, 6)
        : [];
      const narr = String(s.narrationText || '').trim();
      const head = String(s.headlineText || '').trim();
      const main = String(s.mainIdea || '').trim();
      let stat = String(s.statValue || '').trim();
      let leftT = String(s.compareLeftTitle || '').trim();
      let leftX = String(s.compareLeftText || '').trim();
      let rightT = String(s.compareRightTitle || '').trim();
      let rightX = String(s.compareRightText || '').trim();
      const repairs = [];

      // 1. Validate cause_effect_pairs requires "=>"
      if (tpl === 'cause_effect_pairs') {
        const goodPairs = steps.filter(x => x.includes('=>') || x.includes('->') || x.includes('→'));
        if (goodPairs.length >= 2) {
          s.steps = goodPairs.map(x => x.replace(/->|→/g, '=>')).slice(0, 3);
        } else if (steps.length >= 2) {
          tpl = 'process_steps';
          repairs.push('cause_effect_pairs->process_steps(missing =>)');
        } else {
          tpl = 'hero_visual';
          repairs.push('cause_effect_pairs->hero_visual(too few steps)');
        }
      }

      // 2. Validate strict-count structure templates
      if (tpl === 'radar_web' && steps.length < 5) {
        tpl = steps.length >= 4 ? 'wheel_segments' : (steps.length >= 2 ? 'key_points' : 'hero_visual');
        repairs.push(`radar_web->${tpl}(steps=${steps.length})`);
      }
      if (tpl === 'matrix_2x2' && steps.length < 4) {
        tpl = steps.length >= 2 ? 'key_points' : 'split_compare';
        repairs.push(`matrix_2x2->${tpl}(steps=${steps.length})`);
      }
      if ((tpl === 'pyramid_levels' || tpl === 'visual_equation' || tpl === 'traffic_light') && steps.length < 3) {
        tpl = steps.length >= 2 ? 'process_steps' : 'hero_visual';
        repairs.push(`${s.layoutTemplate}->${tpl}(steps=${steps.length})`);
      }
      if ((tpl === 'cycle_loop' || tpl === 'timeline_flow' || tpl === 'funnel_stages' || tpl === 'progress_stairs' || tpl === 'domino_effect') && steps.length < 3) {
        tpl = steps.length >= 2 ? 'process_steps' : 'hero_visual';
        repairs.push(`${s.layoutTemplate}->${tpl}(steps=${steps.length})`);
      }
      if (tpl === 'wheel_segments' && steps.length < 4) {
        tpl = steps.length >= 2 ? 'key_points' : 'hero_visual';
        repairs.push(`wheel_segments->${tpl}(steps=${steps.length})`);
      }
      if ((tpl === 'process_steps' || tpl === 'key_points' || tpl === 'visual_bullets') && steps.length < 2) {
        tpl = 'hero_visual';
        repairs.push(`${s.layoutTemplate}->hero_visual(steps=${steps.length})`);
      }

      // 3. Validate stat-based templates
      if (tpl === 'big_stat' || tpl === 'stat_with_visual' || tpl === 'battery_charge' || tpl === 'hourglass_timer') {
        if (!stat) stat = WB3_extractStatFromText(head + ' ' + narr);
        if (!stat && (tpl === 'big_stat' || tpl === 'stat_with_visual')) {
          tpl = tpl === 'stat_with_visual' ? 'hero_visual' : (head || main ? 'typography_quote' : 'hero_visual');
          repairs.push(`${s.layoutTemplate}->${tpl}(no stat)`);
        }
        s.statValue = stat || (tpl === 'battery_charge' ? '50%' : (tpl === 'hourglass_timer' ? '24h' : ''));
      }

      // 4. Validate two-sided compare templates (ensure non-empty text)
      if (tpl === 'split_compare' || tpl === 'myth_vs_fact' || tpl === 'scale_balance' || tpl === 'crossroads_fork' || tpl === 'chat_bubble_dialogue') {
        if (!leftX || !rightX) {
          if (steps.length >= 2) {
            if (!leftX) leftX = steps[0];
            if (!rightX) rightX = steps[1];
          } else {
            const [c1, c2] = WB3_splitTwoClauses(narr || head || main);
            if (!leftX) leftX = c1;
            if (!rightX) rightX = c2;
          }
        }
        if (!leftT) leftT = tpl === 'myth_vs_fact' ? 'Myth' : (tpl === 'chat_bubble_dialogue' ? 'Doubt' : 'Before');
        if (!rightT) rightT = tpl === 'myth_vs_fact' ? 'Fact' : (tpl === 'chat_bubble_dialogue' ? 'Truth' : 'After');
        if (!leftX && !rightX) {
          tpl = 'hero_visual';
          repairs.push(`${s.layoutTemplate}->hero_visual(empty compare)`);
        }
        s.compareLeftTitle = leftT; s.compareLeftText = leftX;
        s.compareRightTitle = rightT; s.compareRightText = rightX;
      }

      if (tpl === 'venn_overlap') {
        if (!leftT || !rightT) {
          tpl = 'hero_visual';
          repairs.push('venn_overlap->hero_visual(missing labels)');
        }
      }

      if (tpl === 'iceberg_hidden' && steps.length < 2) {
        tpl = (leftX || rightX) ? 'split_compare' : 'hero_visual';
        repairs.push(`iceberg_hidden->${tpl}(steps=${steps.length})`);
      }

      if (tpl === 'bridge_gap' && (!leftT || !rightT) && steps.length < 2) {
        tpl = steps.length >= 2 ? 'process_steps' : 'hero_visual';
        repairs.push(`bridge_gap->${tpl}(missing gap ends)`);
      }

      // 5. Validate headline-based editorial templates
      if (tpl === 'typography_quote' || tpl === 'quote_with_book' || tpl === 'question_focus' || tpl === 'wrong_belief_cross') {
        if (!head && !main) {
          s.headlineText = WB3_limitWords(narr, 12);
        }
        if (tpl === 'question_focus' && !(s.headlineText || head).includes('?') && !(s.headlineText || head).includes('؟')) {
          tpl = 'typography_quote';
          repairs.push('question_focus->typography_quote(no question mark)');
        }
      }

      // 6. Anti-repetition: prevent exact duplicate template back-to-back
      if (prevLayout && tpl === prevLayout) {
        if (steps.length >= 2 && tpl !== 'key_points') tpl = 'key_points';
        else if (head && tpl !== 'typography_quote') tpl = 'typography_quote';
        else tpl = tpl === 'hero_visual' ? (head || narr ? 'typography_quote' : 'hero_visual') : 'hero_visual';
        repairs.push(`dedupe(${prevLayout}->${tpl})`);
      }

      // 7. Keep family-level rhythm clean (avoid 2 identical families when non-visual repeats)
      const fam = WB3_TEMPLATE_FAMILY[tpl] || 'visual';
      if (prevFamily && fam === prevFamily && fam !== 'visual' && (!s.searchQueries || s.searchQueries.length > 0)) {
        if (fam !== 'editorial' && head && head.split(' ').length >= 4) {
          // keep editorial safe option only if needed
        }
      }

      s.layoutTemplate = tpl;
      if (!s.steps || !Array.isArray(s.steps)) s.steps = steps;
      else s.steps = tpl === 'cause_effect_pairs' ? s.steps : steps;
      if (repairs.length) {
        try { console.debug('[WB3 Director Guard]', repairs.join(', ')); } catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }
      }
      return s;
    }

    const WB3_LAYOUT_TEMPLATES = ['hero_visual', 'visual_bullets', 'typography_quote', 'big_stat', 'split_compare', 'process_steps', 'cycle_loop', 'timeline_flow', 'pyramid_levels', 'key_points', 'wheel_segments', 'cause_effect_pairs', 'myth_vs_fact', 'wrong_belief_cross', 'question_focus', 'matrix_2x2', 'funnel_stages', 'stat_with_visual', 'quote_with_book', 'scale_balance', 'venn_overlap', 'visual_equation', 'bridge_gap', 'domino_effect', 'crossroads_fork', 'iceberg_hidden', 'battery_charge', 'habit_tracker_grid', 'progress_stairs', 'traffic_light', 'chat_bubble_dialogue', 'radar_web', 'hourglass_timer'];
    const segSchema = {
      type: 'OBJECT',
      properties: {
        genre: { type: 'STRING' },
        scenes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              narrationText: { type: 'STRING' },
              sceneType: { type: 'STRING' },
              layoutTemplate: { type: 'STRING' },
              mainIdea: { type: 'STRING' },
              headlineText: { type: 'STRING' },
              statValue: { type: 'STRING' },
              compareLeftTitle: { type: 'STRING' },
              compareLeftText: { type: 'STRING' },
              compareRightTitle: { type: 'STRING' },
              compareRightText: { type: 'STRING' },
              steps: { type: 'ARRAY', items: { type: 'STRING' } },
              viewerMessage: { type: 'STRING' },
              visualComposition: { type: 'STRING' },
              searchQueries: { type: 'ARRAY', items: { type: 'STRING' } },
              labels: { type: 'ARRAY', items: { type: 'STRING' } }
            },
            required: ['narrationText', 'sceneType', 'layoutTemplate', 'mainIdea', 'viewerMessage', 'visualComposition', 'searchQueries', 'labels']
          }
        }
      },
      required: ['genre', 'scenes']
    };

    const allSegScenes = [];
    let detectedGenre = 'educational';
    for (let cIdx = 0; cIdx < textChunks.length; cIdx++) {
      if (onProgress) {
        onProgress(textChunks.length > 1
          ? `الذكاء الاصطناعي يحلل الجزء ${cIdx + 1} من ${textChunks.length} (للحفاظ على كل المشاهد دون اختصار)...`
          : 'الذكاء الاصطناعي يحلل النص ويقسمه إلى مشاهد متماسكة...');
      }
      const prevSceneType = allSegScenes.length ? allSegScenes[allSegScenes.length - 1].sceneType : '';
      const prevLayout = allSegScenes.length ? (allSegScenes[allSegScenes.length - 1].layoutTemplate || '') : '';
      const prevFamily = prevLayout ? (WB3_TEMPLATE_FAMILY[prevLayout] || '') : '';
      const recentList = allSegScenes.slice(-4).map(x => x.layoutTemplate).filter(Boolean).join(', ');
      const segPrompt = `You are an elite YouTube Explainer & Whiteboard Art Director (combining the best of Vox, Ali Abdaal, Kurzgesagt, and RSA Animate).
You have 33 engineered layout templates grouped into 6 clear FAMILIES. Pick the BEST family first for the meaning of the sentence, then pick the most accurate exact template inside it — and fill ONLY the exact required fields for that template!

Break EVERY sentence in the script part below into coherent, self-contained visual scenes (each 1-3 sentences, 5-12 seconds of narration).
CRITICAL: Do NOT summarize, skip, or shorten the script! Every single idea and sentence in this part MUST appear in narrationText across your scenes.
Art Direction Brief: ${brief || 'Clear, engaging educational storytelling'}.${repoVocabHint}${prevSceneType ? `
ANTI-REPETITION: Previous scene used sceneType="${prevSceneType}", layoutTemplate="${prevLayout}", family="${prevFamily}". Recent layouts: [${recentList}]. Choose a DIFFERENT layoutTemplate AND prefer a DIFFERENT family!` : ''}

${visualNotes.length && cIdx === 0 ? `Director Visual Notes (use for searchQueries ONLY, do NOT put in narrationText): ${visualNotes.join(' | ')}
` : ''}SCRIPT PART (${cIdx + 1}/${textChunks.length}):
${textChunks[cIdx]}

Return JSON ONLY matching the schema.

=== 6-FAMILY TEMPLATE ROUTER (choose Family -> Exact Template) ===

FAMILY A — VISUAL (SVG Artwork — use for ~35-45% of scenes; MUST provide 2-4 concrete English "searchQueries"):
- "hero_visual": Concrete action, person, object, or metaphor scene + 1-2 short labels.
- "visual_bullets": Illustration SVG on one side + "steps" (2-3 crisp numbered takeaways, 2-6 words each).
- "stat_with_visual": Giant KPI "statValue" + "headlineText" caption + real SVG illustration side-by-side.
- "wrong_belief_cross": Reject a harmful habit/excuse with bold red "X" over "headlineText" (3-8 words) + optional "searchQueries".

FAMILY B — COMPARE & DECISION (NO DRAWING — fill Left/Right pairs completely!):
- "myth_vs_fact": Bust a misconception. Fill "compareLeftTitle" (Myth), "compareLeftText", "compareRightTitle" (Fact), "compareRightText".
- "split_compare": Neutral Before/After, Old/New, Pro/Con. Fill "compareLeftTitle", "compareLeftText", "compareRightTitle", "compareRightText".
- "scale_balance": Competing trade-offs or forces. Fill "compareLeftTitle", "compareLeftText", "compareRightTitle", "compareRightText".
- "crossroads_fork": One choice leading to 2 outcomes. Fill "mainIdea" (Choice), "compareLeftTitle" (Path A), "compareLeftText" (Outcome A), "compareRightTitle" (Path B), "compareRightText" (Outcome B).
- "chat_bubble_dialogue": Inner voice vs wise reframe / dialogue. Fill "compareLeftTitle" (Speaker 1), "compareLeftText", "compareRightTitle" (Speaker 2), "compareRightText".
- "venn_overlap": Two overlapping concepts sharing a sweet spot. Fill "compareLeftTitle" (Circle A), "compareRightTitle" (Circle B), "headlineText" (Shared center, 1-3 words).

FAMILY C — SEQUENCE & JOURNEY (NO DRAWING — chronological steps, loops, chains):
- "process_steps": 2-4 sequential steps linked by arrows. Fill "steps" (2-4 phrases, 2-5 words each).
- "cycle_loop": Repeating habit/feedback loop. Fill "steps" (3-4 stage names, 1-4 words each).
- "timeline_flow": Evolution or milestones over time. Fill "steps" (3-4 milestones in order, 2-5 words each).
- "progress_stairs": Ascending growth toward a goal. Fill "steps" (3-5 ascending labels, 1-3 words each) + "mainIdea" (Top goal).
- "bridge_gap": From current state to goal via steps. Fill "compareLeftTitle" (Now), "compareRightTitle" (Goal), "steps" (2-3 bridge steps, 1-3 words each).
- "domino_effect": Chain reaction / compounding triggers. Fill "steps" (3-5 domino labels in order, 1-3 words each).

FAMILY D — STRUCTURE & SYSTEMS (NO DRAWING — strict step counts!):
- "pyramid_levels": Hierarchy/foundation. Fill "steps" (EXACTLY 3 levels: bottom foundation -> middle -> top peak).
- "matrix_2x2": 2x2 quadrants (e.g. Eisenhower). Fill "steps" (EXACTLY 4 labels: top-left, top-right, bottom-left, bottom-right).
- "funnel_stages": Filtering wide input to result. Fill "steps" (3-4 stages: top widest -> bottom narrowest).
- "wheel_segments": Balanced life wheel / pillars. Fill "steps" (4-6 short labels, 1-2 words each).
- "radar_web": 5-axis skill/life radar chart. Fill "steps" (EXACTLY 5 short axis names, 1-2 words each).
- "cause_effect_pairs": Punchy Cause -> Effect pairs. Fill "steps" (2-3 strings STRICTLY formatted as "Cause => Effect").
- "visual_equation": Formula [A] + [B] = [Result]. Fill "steps" (EXACTLY 3 terms: A, B, Result).
- "iceberg_hidden": Visible tip vs hidden base. Fill "compareLeftTitle" (Above tip), "compareLeftText" (short visible result), "steps" (3-4 hidden factors below water).
- "traffic_light": Stop / Pause / Go rules. Fill "steps" (EXACTLY 3 short rules: Stop, Pause, Go).

FAMILY E — METRICS, ENERGY & TIME (NO DRAWING):
- "big_stat": Standalone standout number/percentage/timeframe. Fill "statValue" (e.g. "1%", "37x", "21 Days") + "headlineText".
- "battery_charge": Energy/focus meter. Fill "statValue" (e.g. "25%", "85%"), "headlineText", "steps" (2-3 drainers/chargers).
- "habit_tracker_grid": 14-day habit streak calendar. Fill "mainIdea" (Habit name) + "headlineText".
- "hourglass_timer": Time pressure/deadline metaphor. Fill "mainIdea" (Title), "statValue" (e.g. "24h"), "headlineText".

FAMILY F — EDITORIAL & SPOTLIGHT (NO DRAWING):
- "typography_quote": Punchy statement, rule, or hook. Fill "headlineText" (6-14 impactful words).
- "quote_with_book": Book/author quote card. Fill "headlineText" (6-16 words) + "mainIdea" (Book title or Author).
- "question_focus": Crucial turning-point question (MUST contain "?" or "؟"). Fill "headlineText" (the question) + "mainIdea" (1-2 key words to highlight).
- "key_points": Clean recap/principle list. Fill "steps" (2-4 concise takeaways, 3-7 words each).

=== STRICT CREATIVE & FIELD RULES ===
- Balance across the whole script: ~35-45% FAMILY A (Visual SVG) and ~55-65% FAMILIES B-F (Diagrams, Comparisons, Metrics, Editorial).
- NEVER repeat the same layoutTemplate twice in a row. Avoid repeating the same FAMILY twice in a row whenever possible.
- Distinguish similar templates carefully:
  * Misconception debunking -> "myth_vs_fact" (NOT "split_compare")
  * Weighing pros/cons or tension -> "scale_balance" (NOT "split_compare")
  * Two future choices -> "crossroads_fork"
  * Repeating loop -> "cycle_loop" (NOT "process_steps")
  * Exact 3-layer priority -> "pyramid_levels"
  * Must-include "=>" -> "cause_effect_pairs"
  * Must-include 5 axes -> "radar_web" (only when 5 dimensions genuinely fit!)
  * Must-include "?" -> "question_focus"
- Keep narrationText EXACT from the cleaned script above (never include timestamps or [Visual Note: ...]).
- Keep mainIdea concise (2-5 words). For non-drawing templates (Families B-F), set searchQueries to [].
`;

      const chunkRes = await this.callGemini(apiKey, model, segPrompt, segSchema, 0.25, 16384);
      if (chunkRes?.genre && cIdx === 0) detectedGenre = chunkRes.genre;
      if (Array.isArray(chunkRes?.scenes) && chunkRes.scenes.length) {
        allSegScenes.push(...chunkRes.scenes);
      }
    }

    // Run AI Director Guard & Auto-Repair with WHOLE-VIDEO diversity tracking
    const validatedScenes = [];
    const _tplCounts = {};
    for (let vi = 0; vi < allSegScenes.length; vi++) {
      const pLayout = validatedScenes.length ? validatedScenes[validatedScenes.length - 1].layoutTemplate : '';
      const pFamily = pLayout ? (WB3_TEMPLATE_FAMILY[pLayout] || '') : '';
      const vScene = WB3_validateAndRepairScene(allSegScenes[vi], pLayout, pFamily);
      const recent5 = validatedScenes.slice(-5).map(x => x.layoutTemplate);
      // Soft diversify if the exact template already appeared in the last 3 scenes OR >= 4x in video
      if (recent5.slice(-3).includes(vScene.layoutTemplate) && vScene.layoutTemplate !== 'hero_visual') {
        const alts = ['key_points', 'typography_quote', 'process_steps', 'hero_visual'];
        const picked = alts.find(a => a !== pLayout && !recent5.slice(-2).includes(a) && (_tplCounts[a] || 0) <= (_tplCounts[vScene.layoutTemplate] || 0));
        if (picked && (picked === 'hero_visual' || picked === 'typography_quote' || (Array.isArray(vScene.steps) && vScene.steps.length >= 2))) {
          vScene.layoutTemplate = picked;
        }
      }
      _tplCounts[vScene.layoutTemplate] = (_tplCounts[vScene.layoutTemplate] || 0) + 1;
      validatedScenes.push(vScene);
    }
    const segData = { genre: detectedGenre, scenes: validatedScenes };
    if (!segData.scenes.length) {
      throw new Error('لم يتمكن الذكاء الاصطناعي من تقسيم النص إلى مشاهد.');
    }

    // Step 2: If GitHubSceneRepo catalog is loaded, match & fetch distinct real scene SVGs;
    // for weak/unmatched scenes (score < 4.5), fall back to Gemini Custom SVG so nothing looks off-topic!
    const prefilledScenes = new Array(segData.scenes.length).fill(null);
    const scenesNeedingCustomSvg = [];
    if (GitHubSceneRepo.items.length > 0) {
      const usedPaths = new Set();
      const NO_SVG_LAYOUTS = new Set(['typography_quote', 'big_stat', 'split_compare', 'process_steps', 'key_points', 'cycle_loop', 'timeline_flow', 'pyramid_levels', 'wheel_segments', 'cause_effect_pairs', 'myth_vs_fact', 'question_focus', 'matrix_2x2', 'funnel_stages', 'quote_with_book', 'scale_balance', 'venn_overlap', 'visual_equation', 'bridge_gap', 'domino_effect', 'crossroads_fork', 'iceberg_hidden', 'battery_charge', 'habit_tracker_grid', 'progress_stairs', 'traffic_light', 'chat_bubble_dialogue', 'radar_web', 'hourglass_timer']);
      for (let i = 0; i < segData.scenes.length; i++) {
        const s = segData.scenes[i];
        const lType = String(s.layoutTemplate || 'hero_visual').toLowerCase();

        if (NO_SVG_LAYOUTS.has(lType)) {
          prefilledScenes[i] = {
            ...s,
            layoutTemplate: lType,
            mainIdea: WB3_limitWords(s.mainIdea, 5),
            svgMarkup: '',
            repoSvgPath: '',
            repoMatches: [],
            timedLabels: [],
            cameraBeats: []
          };
          continue;
        }
        if (onProgress) onProgress(`مطابقة رسمة المشهد ${i + 1} من ${segData.scenes.length} من مكتبة SVG...`);
        const q = [...(s.searchQueries || []).slice(0, 4), s.mainIdea || ''].join(' ');
        const scoredMatches = GitHubSceneRepo.searchWithScores(q, 10);
        const matches = scoredMatches.map(m => m.item);
        const chosenObj = scoredMatches.find(m => !usedPaths.has(m.item.p)) || scoredMatches[0];
        if (chosenObj && chosenObj.score >= 4.5) {
          usedPaths.add(chosenObj.item.p);
          const svgMarkup = (await GitHubSceneRepo.fetchSvg(chosenObj.item.p)) || '';
          if (svgMarkup) {
            prefilledScenes[i] = {
              ...s,
              mainIdea: WB3_limitWords(s.mainIdea, 4),
              svgMarkup,
              repoSvgPath: chosenObj.item.p,
              repoMatches: matches,
              timedLabels: (s.labels || []).slice(0, 2).map((txt, k) => ({
                text: WB3_limitWords(txt, 3), x: 780, y: 240 + k * 150, start: 0.45 + k * 0.2, end: 0.72 + k * 0.2
              })),
              cameraBeats: []
            };
            continue;
          }
        }
        scenesNeedingCustomSvg.push({ origIdx: i, scene: s, repoMatches: matches });
      }
      if (!scenesNeedingCustomSvg.length) {
        return { genre: segData.genre || 'educational', scenes: prefilledScenes };
      }
      if (onProgress) {
        onProgress(`توليد رسم SVG مخصص عبر Gemini لـ ${scenesNeedingCustomSvg.length} مشاهد بدون تطابق قوي في المكتبة...`);
      }
    } else {
      segData.scenes.forEach((s, i) => scenesNeedingCustomSvg.push({ origIdx: i, scene: s, repoMatches: [] }));
    }

    // Generate Custom Hand-Drawn SVG Artwork + Choreographed Timing only for scenes without a strong repo match
    const batchSize = 2;
    for (let i = 0; i < scenesNeedingCustomSvg.length; i += batchSize) {
      const batchWrap = scenesNeedingCustomSvg.slice(i, i + batchSize);
      const batch = batchWrap.map(w => w.scene);
      if (onProgress) {
        onProgress(`الذكاء الاصطناعي يرسم المشاهد المخصصة ${i + 1}–${Math.min(i + batchSize, scenesNeedingCustomSvg.length)} من ${scenesNeedingCustomSvg.length}...`);
      }

      const svgPrompt = `You are a master Whiteboard SVG Illustrator & Motion Choreographer.
For each scene below, generate:
1. "svgMarkup": A complete, clean, hand-drawn whiteboard-style <svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg"> containing 12 to 26 ordered <path>, <circle>, <rect>, or <line> elements.
   - Draw rich, recognizable scenes matching "visualComposition" (e.g. expressive characters, buildings, arrows, charts, metaphors, flow diagrams).
   - Use stroke="#2C221E" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" and selective accent stroke="#C26D2D" or "#2563EB" or "#059669".
   - Use soft pastel fills (fill="#FEF3C7", "#DBEAFE", "#D1FAE5", "#FEE2E2") or fill="none" — NEVER dark heavy black fills.
   - Order elements logically: main outline first -> inner details -> connecting arrows -> accent highlights.
   - Leave clean open space on the right or top/bottom where labels will sit without overlapping lines!
2. "timedLabels": 1 to 3 ultra-short labels (1-4 words max) positioned in normalized 0..1000 canvas coordinates (x, y) where they DO NOT overlap the SVG artwork, with start/end (0..1) timed to when spoken.
3. "cameraBeats": 2 to 3 camera focus keyframes { tStart, tEnd, cx, cy, zoom } (cx in 250..950, cy in 180..540, zoom 1.04..1.16) that follow the drawing smoothly.

SCENES:
${JSON.stringify(batch.map((s, idx) => ({ index: i + idx, ...s })))}

Return JSON ONLY.`;

      const svgSchema = {
        type: 'OBJECT',
        properties: {
          artworks: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                index: { type: 'INTEGER' },
                svgMarkup: { type: 'STRING' },
                timedLabels: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      text: { type: 'STRING' },
                      x: { type: 'NUMBER' },
                      y: { type: 'NUMBER' },
                      start: { type: 'NUMBER' },
                      end: { type: 'NUMBER' },
                      style: { type: 'STRING' },
                      color: { type: 'STRING' }
                    },
                    required: ['text', 'x', 'y', 'start', 'end']
                  }
                },
                cameraBeats: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      tStart: { type: 'NUMBER' },
                      tEnd: { type: 'NUMBER' },
                      cx: { type: 'NUMBER' },
                      cy: { type: 'NUMBER' },
                      zoom: { type: 'NUMBER' }
                    },
                    required: ['tStart', 'tEnd', 'cx', 'cy', 'zoom']
                  }
                }
              },
              required: ['index', 'svgMarkup', 'timedLabels', 'cameraBeats']
            }
          }
        },
        required: ['artworks']
      };

      const svgData = await this.callGemini(apiKey, model, svgPrompt, svgSchema, 0.35, 16384);
      const artworks = Array.isArray(svgData?.artworks) ? svgData.artworks : [];
      const byIdx = new Map(artworks.map(a => [Number(a.index), a]));

      batchWrap.forEach((wrap, k) => {
        const globalIdx = i + k;
        const s = wrap.scene;
        const art = byIdx.get(globalIdx) || artworks[k] || {};
        prefilledScenes[wrap.origIdx] = {
          ...s,
          mainIdea: WB3_limitWords(s.mainIdea, 4),
          svgMarkup: art.svgMarkup || '',
          repoMatches: wrap.repoMatches || [],
          timedLabels: Array.isArray(art.timedLabels) ? art.timedLabels : [],
          cameraBeats: Array.isArray(art.cameraBeats) ? art.cameraBeats : []
        };
      });
    }

    return { genre: segData.genre || 'educational', scenes: prefilledScenes };
  },

  parseGeminiJson(raw) {
    if (!raw) throw new Error('لم يُرجع Gemini استجابة صالحة.');
    let txt = String(raw).trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    // Direct parse
    try { return JSON.parse(txt); } catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }

    // Extract outermost JSON object
    const firstBrace = txt.indexOf('{');
    const lastBrace = txt.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      txt = txt.slice(firstBrace, lastBrace + 1);
      try { return JSON.parse(txt); } catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }
    } else if (firstBrace !== -1) {
      txt = txt.slice(firstBrace);
    }

    // Repair common LLM JSON syntax issues: trailing commas & unquoted property names
    const sanitizeJson = (s) => s
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":');

    const cleaned = sanitizeJson(txt);
    try { return JSON.parse(cleaned); } catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }

    // If truncated mid-output, walk characters to close open string/brackets or trim to last complete object in array
    const repairTruncated = (s) => {
      let inStr = false, esc = false;
      const stack = [];
      let lastCompleteObjEnd = -1;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (esc) { esc = false; continue; }
        if (ch === '\\' && inStr) { esc = true; continue; }
        if (ch === '"') { inStr = !inStr; continue; }
        if (inStr) continue;
        if (ch === '{' || ch === '[') stack.push(ch);
        else if (ch === '}' || ch === ']') {
          stack.pop();
          if (ch === '}' && stack.length === 2 && stack[0] === '{' && stack[1] === '[') {
            lastCompleteObjEnd = i;
          }
        }
      }
      if (lastCompleteObjEnd > 0) {
        const prefix = sanitizeJson(s.slice(0, lastCompleteObjEnd + 1));
        try { return JSON.parse(prefix + ']}'); } catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }
      }
      let out = s.replace(/,\s*$/, '');
      if (inStr) out += '"';
      out = out.replace(/,\s*$/, '');
      while (stack.length) {
        const top = stack.pop();
        out += (top === '{' ? '}' : ']');
      }
      return JSON.parse(sanitizeJson(out));
    };

    try { return repairTruncated(cleaned); } catch (finalErr) {
      throw new Error(`تعذر قراءة رد Gemini كـ JSON صالح (${finalErr.message}). جرّب تقليل طول النص أو إعادة المحاولة.`);
    }
  },

  activeProvider: 'gemini',

  async callOpenAI(apiKey, model, prompt, schema, temperature = 0.25, maxOutputTokens = 16384) {
    const schemaHint = schema ? `\n\nCRITICAL: Return ONLY a valid JSON object strictly following this schema structure (no markdown fences, no commentary):\n${JSON.stringify(schema)}` : '';
    const doFetch = async () => fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        temperature,
        max_tokens: Math.min(16384, maxOutputTokens || 8192),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are an elite YouTube Whiteboard & Explainer Art Director. Output strict JSON only.' },
          { role: 'user', content: prompt + schemaHint }
        ]
      })
    });
    let res = await doFetch();
    if (res.status === 429 || res.status === 503) {
      await new Promise(r => setTimeout(r, 1500));
      res = await doFetch();
    }
    if (!res.ok) {
      let msg = `OpenAI API error (${res.status})`;
      try { const d = await res.json(); msg = d.error?.message || msg; } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
      throw new Error(msg);
    }
    const payload = await res.json();
    const raw = (payload?.choices?.[0]?.message?.content || '').trim();
    return this.parseGeminiJson(raw);
  },

  async callGemini(apiKey, model, prompt, schema, temperature = 0.25, maxOutputTokens = 16384) {
    if (this.activeProvider === 'openai') {
      return this.callOpenAI(apiKey, model, prompt, schema, temperature, maxOutputTokens);
    }
    const doFetch = async () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema: schema
        }
      })
    });
    let res = await doFetch();
    if (res.status === 429 || res.status === 503) {
      await new Promise(r => setTimeout(r, 1500));
      res = await doFetch();
    }
    if (!res.ok) {
      let msg = `Gemini API error (${res.status})`;
      try { const d = await res.json(); msg = d.error?.message || msg; } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
      throw new Error(msg);
    }
    const payload = await res.json();
    const parts = payload?.candidates?.[0]?.content?.parts || [];
    const raw = parts.filter(p => !p.thought).map(p => p.text || '').join('\n').trim();
    return this.parseGeminiJson(raw);
  }
};

// ---------- 3. ArtDirectorV3 (Offline Multi-Element Fallback + Plan Wrapper) ----------
const ArtDirectorV3 = {
  detectSceneType(text, idx, prevType) {
    const t = String(text || '').toLowerCase();
    let candidate = 'illustrated_concept';
    if (/\b(vs|versus|unlike|contrast|compared to|whereas|successful|unsuccessful|instead of|on the other hand)\b|مقارنة|مقابل|بينما|الناجح/.test(t)) candidate = 'comparison_before_after';
    else if (/\b(procrastinat|habit|discipline|distract|focus|delay|routine|consistency|atomic)\b|تسويف|عادة|انضباط|تشتت|تركيز|روتين/.test(t)) candidate = 'visual_metaphor';
    else if (/\b(\d{4}|century|era|timeline|history|decade|ancient|modern)\b|تاريخ|عام|سنة/.test(t)) candidate = 'timeline_sequence';
    else if (/\b(\d+%|\$\d+|percent|billion|million|growth|increase|data|statistics|rate)\b|نسبة|زيادة|بيانات/.test(t)) candidate = 'chart_data';
    else if (/\b(step|first|second|third|next|finally|how to|process|stage)\b|خطوة|أولاً|ثانياً|مرحلة/.test(t)) candidate = 'step_by_step';
    else if (/\b(flow|pipeline|input|output|trigger|cause|effect|leads to|results in)\b|تدفق|يؤدي إلى/.test(t)) candidate = 'flowchart';
    else if (/\b(branch|aspect|category|types|pillars|components|includes)\b|أنواع|محاور|مكونات/.test(t)) candidate = 'mindmap';
    else if (/\b(cycle|feedback|ecosystem|interact|connect|network|relationship)\b|علاقة|دورة|تفاعل/.test(t)) candidate = 'multi_relationship';
    else if (/\b(like a|metaphor|seed|bridge|compass|muscle|engine|foundation)\b|مثل|كأنها|استعارة/.test(t)) candidate = 'visual_metaphor';
    else if (/\b(people|team|customer|person|user|student|doctor|leader|she|he|they)\b|شخص|فريق|عميل|ناس/.test(t)) candidate = 'people_activity';
    else if (/\b(company|shop|office|building|city|hospital|school|house|forest|road)\b|شركة|مبنى|مدينة|بيئة/.test(t)) candidate = 'environment_objects';
    else if (/\b(summary|conclusion|takeaway|overall|therefore|key lesson)\b|خلاصة|نتيجة|أخيراً/.test(t)) candidate = 'visual_summary';

    if (candidate === prevType) {
      const alts = WB3_SCENE_TYPES.filter(x => x !== prevType);
      candidate = alts[(idx * 3 + t.length) % alts.length];
    }
    return candidate;
  },

  extractKeywords(text, max = 4) {
    const clean = String(text || '').replace(/[^\p{L}\p{N}\s%-]/gu, ' ').trim();
    const words = clean.split(/\s+/).filter(w => w.length > 2);
    const stop = new Set(['the','and','that','this','with','from','into','your','have','were','they','been','their','about','which','when','where','what','will','more','than','also','very','some','such','only','over','after','before']);
    const picked = [];
    for (const w of words) {
      const lw = w.toLowerCase();
      if (!stop.has(lw) && !picked.some(p => p.toLowerCase() === lw)) {
        picked.push(w);
        if (picked.length >= max) break;
      }
    }
    return picked;
  },

  shortPhrase(text, maxWords = 4) {
    const clean = String(text || '').replace(/[\[\]"'“”()]/g, ' ').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const leadStop = new Set(['it','is','a','an','the','they','are','that','this','when','then','and','or','but','by','to','for','of','in','on','with','as','before','after','otherwise','because']);
    let start = 0;
    while (start < words.length - 2 && leadStop.has(words[start].toLowerCase())) start++;
    const slice = words.slice(start, start + maxWords);
    return slice.join(' ');
  },

  splitClauses(text) {
    const raw = String(text || '')
      .split(/[,;.!?،؛—–]+|\b(?:however|therefore|while|whereas|because|then|finally|versus|vs)\b|بينما|ثم|ولكن|لأن/i)
      .map(s => s.trim())
      .filter(s => s.length > 4);
    if (raw.length >= 2) return raw;
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (words.length > 8) {
      const mid = Math.ceil(words.length / 2);
      return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    return raw.length ? raw : [String(text || '').trim()];
  },

  buildScenePlan(scene, idx, total, prevType, W = 1280, H = 720) {
    const unifiedStyleMode = (typeof state !== 'undefined' && state.wbUnifiedVisualStyle) ? state.wbUnifiedVisualStyle : 'auto';


    // Creative AI Director Templates (No-drawing typography, big stat, split compare, process steps, key points)
    const aiLayout = String(scene.aiLayoutTemplate || '').toLowerCase();
    const isAiStructured = ['typography_quote', 'big_stat', 'split_compare', 'process_steps', 'key_points', 'cycle_loop', 'timeline_flow', 'pyramid_levels', 'visual_bullets', 'wheel_segments', 'cause_effect_pairs', 'myth_vs_fact', 'wrong_belief_cross', 'question_focus', 'matrix_2x2', 'funnel_stages', 'stat_with_visual', 'quote_with_book', 'scale_balance', 'venn_overlap', 'visual_equation', 'bridge_gap', 'domino_effect', 'crossroads_fork', 'iceberg_hidden', 'battery_charge', 'habit_tracker_grid', 'progress_stairs', 'traffic_light', 'chat_bubble_dialogue', 'radar_web', 'hourglass_timer'].includes(aiLayout);
    if (isAiStructured) {
      const elements = [];
      const accent = scene.accent || '#4F46E5';
      const secondaryAccent = ['#0EA5E9', '#D97706', '#059669', '#7C3AED', '#E11D48'][(idx || 0) % 5];

      if (aiLayout === 'typography_quote') {
        const quote = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || scene.text || '').slice(0, 130);
        elements.push({
          id: 'ai_quote',
          kind: 'hero_quote',
          text: quote,
          subtext: String(scene.aiMainIdea || '').trim().slice(0, 48),
          x: W * 0.11,
          y: H * 0.24,
          w: W * 0.78,
          h: H * 0.56,
          start: 0.05,
          end: 0.82,
          color: accent
        });
      } else if (aiLayout === 'big_stat') {
        const statVal = String(scene.aiStatValue || '').trim() || (String(scene.text || '').match(/\d+%?|\d+x|\$\d+/i)?.[0] || '1%');
        const desc = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || scene.text || '').slice(0, 108);
        elements.push({
          id: 'ai_stat',
          kind: 'big_stat',
          statValue: statVal.slice(0, 16),
          text: desc,
          subtext: String(scene.aiMainIdea || '').trim().slice(0, 42),
          x: W * 0.12,
          y: H * 0.21,
          w: W * 0.76,
          h: H * 0.60,
          start: 0.05,
          end: 0.84,
          color: accent
        });
      } else if (aiLayout === 'split_compare') {
        const lTitle = String(scene.aiCompareLeftTitle || 'Before').trim().slice(0, 32);
        const _spSents = String(scene.text || '').split(/(?<=[.!?؟])\s+/).map(s => s.trim()).filter(s => s.length > 4);
        const _spMainLow = String(scene.aiMainIdea || '').toLowerCase().trim();
        const _spSafeB = (b) => b && String(b).toLowerCase().trim() !== _spMainLow ? b : '';
        const lText = WB3_TextEngine.clean(scene.aiCompareLeftText || scene.aiSteps?.[0] || _spSents[0] || _spSafeB(scene.bullets?.[1]) || '').slice(0, 110);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'After').slice(0, 32);
        const rText = WB3_TextEngine.clean(scene.aiCompareRightText || scene.aiSteps?.[1] || _spSents[1] || _spSafeB(scene.bullets?.[2]) || scene.aiHeadlineText || '').slice(0, 110);
        const cardW = W * 0.39;
        const cardH = H * 0.52;
        const cardY = H * 0.27;
        elements.push({
          id: 'ai_cmp_left',
          kind: 'compare_card',
          badge: lTitle,
          text: lText,
          tone: 'muted',
          x: W * 0.075,
          y: cardY,
          w: cardW,
          h: cardH,
          start: 0.06,
          end: 0.45,
          color: '#64748B'
        });
        elements.push({
          id: 'ai_cmp_arrow',
          kind: 'arrow',
          x: W * 0.468,
          y: cardY + cardH * 0.5,
          x2: W * 0.532,
          y2: cardY + cardH * 0.5,
          start: 0.42,
          end: 0.58,
          color: accent
        });
        elements.push({
          id: 'ai_cmp_right',
          kind: 'compare_card',
          badge: rTitle,
          text: rText,
          tone: 'accent',
          x: W * 0.535,
          y: cardY,
          w: cardW,
          h: cardH,
          start: 0.50,
          end: 0.88,
          color: accent
        });
      } else if (aiLayout === 'process_steps') {
        const steps = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 4);
        const count = Math.max(2, steps.length);
        const marginX = 76;
        const gap = count >= 4 ? 54 : 74;
        const cardW = (W - marginX * 2 - gap * (count - 1)) / count;
        const cardH = count >= 4 ? 236 : 254;
        const cardY = Math.round((H - cardH) / 2 + 28);
        steps.forEach((st, k) => {
          const cx = marginX + k * (cardW + gap);
          const sStart = 0.05 + k * (0.78 / count);
          const sEnd = Math.min(0.95, sStart + 0.24);
          elements.push({
            id: `ai_step_${k}`,
            kind: 'step_card',
            stepNum: String(k + 1),
            text: String(st).trim().slice(0, 68),
            x: cx,
            y: cardY,
            w: cardW,
            h: cardH,
            start: sStart,
            end: sEnd,
            color: k % 2 === 0 ? accent : secondaryAccent
          });
          if (k < count - 1) {
            elements.push({
              id: `ai_step_arr_${k}`,
              kind: 'arrow',
              x: cx + cardW + 8,
              y: cardY + cardH * 0.5,
              x2: cx + cardW + gap - 8,
              y2: cardY + cardH * 0.5,
              start: Math.max(0.1, sEnd - 0.06),
              end: Math.min(0.96, sEnd + 0.08),
              color: accent
            });
          }
        });
      } else if (aiLayout === 'key_points') {
        const pts = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 4);
        const count = Math.max(1, pts.length);
        const rowH = count >= 4 ? 92 : 108;
        const gapY = 20;
        const totalH = count * rowH + (count - 1) * gapY;
        const startY = Math.max(148, Math.round((H - totalH) / 2 + 26));
        pts.forEach((pt, k) => {
          const sStart = 0.06 + k * (0.76 / count);
          elements.push({
            id: `ai_kp_${k}`,
            kind: 'bullet_row',
            stepNum: String(k + 1),
            text: String(pt).trim().slice(0, 88),
            x: W * 0.12,
            y: startY + k * (rowH + gapY),
            w: W * 0.76,
            h: rowH,
            start: sStart,
            end: Math.min(0.95, sStart + 0.24),
            color: k % 2 === 0 ? accent : secondaryAccent
          });
        });
      } else if (aiLayout === 'cycle_loop') {
        const rawSteps = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const steps = rawSteps.slice(0, 4);
        if (steps.length < 3) { while (steps.length < 3) steps.push(`Stage ${steps.length + 1}`); }
        const count = steps.length;
        const centerX = W / 2;
        const centerY = H / 2 + 34;
        const rx = count === 4 ? Math.min(285, W * 0.24) : Math.min(265, W * 0.22);
        const ry = count === 4 ? Math.min(168, H * 0.235) : Math.min(162, H * 0.225);
        const nodeW = 228;
        const nodeH = 92;
        const pts = [];
        for (let k = 0; k < count; k++) {
          const ang = -Math.PI / 2 + (k * Math.PI * 2) / count;
          const nx = centerX + Math.cos(ang) * rx;
          const ny = centerY + Math.sin(ang) * ry;
          pts.push({ nx, ny, ang });
          const sStart = 0.05 + k * (0.76 / count);
          const sEnd = Math.min(0.95, sStart + 0.24);
          elements.push({
            id: `ai_cyc_${k}`,
            kind: 'cycle_node',
            stepNum: String(k + 1),
            text: String(steps[k]).trim().slice(0, 42),
            x: nx - nodeW / 2,
            y: ny - nodeH / 2,
            w: nodeW,
            h: nodeH,
            start: sStart,
            end: sEnd,
            color: k % 2 === 0 ? accent : secondaryAccent
          });
        }
        // Smooth curved arrows connecting node edges clockwise
        for (let k = 0; k < count; k++) {
          const a = pts[k];
          const b = pts[(k + 1) % count];
          const dx = b.nx - a.nx, dy = b.ny - a.ny;
          const d = Math.hypot(dx, dy) || 1;
          const padA = 88, padB = 88;
          if (d > padA + padB + 20) {
            const sEnd = Math.min(0.92, 0.05 + k * (0.76 / count) + 0.18);
            elements.push({
              id: `ai_cyc_arr_${k}`,
              kind: 'arrow',
              x: a.nx + (dx / d) * padA,
              y: a.ny + (dy / d) * padA,
              x2: b.nx - (dx / d) * padB,
              y2: b.ny - (dy / d) * padB,
              start: sEnd,
              end: Math.min(0.97, sEnd + 0.12),
              color: accent
            });
          }
        }
      } else if (aiLayout === 'timeline_flow') {
        const steps = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 4);
        const count = Math.max(2, steps.length);
        const marginX = 115;
        const axisY = H * 0.54;
        const spanW = W - marginX * 2;
        elements.push({
          id: 'ai_tl_axis',
          kind: 'divider',
          x: marginX - 30,
          y: axisY,
          x2: W - marginX + 30,
          y2: axisY,
          start: 0.03,
          end: 0.25,
          color: accent
        });
        const cardW = count >= 4 ? 236 : 268;
        const cardH = 112;
        steps.forEach((st, k) => {
          const cx = count === 1 ? W / 2 : marginX + (spanW * k) / (count - 1);
          const above = k % 2 === 0;
          const sStart = 0.08 + k * (0.76 / count);
          const sEnd = Math.min(0.95, sStart + 0.22);
          elements.push({
            id: `ai_tl_node_${k}`,
            kind: 'timeline_node',
            stepNum: String(k + 1),
            text: String(st).trim().slice(0, 54),
            above,
            cx,
            axisY,
            x: cx - cardW / 2,
            y: above ? (axisY - 46 - cardH) : (axisY + 46),
            w: cardW,
            h: cardH,
            start: sStart,
            end: sEnd,
            color: k % 2 === 0 ? accent : secondaryAccent
          });
        });
      } else if (aiLayout === 'pyramid_levels') {
        const rawSteps = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        // Bottom foundation → Middle → Top peak
        const levels = rawSteps.slice(0, 3);
        while (levels.length < 3) levels.push(`Level ${levels.length + 1}`);
        const baseY = H * 0.84;
        const tierH = 118;
        const gap = 16;
        const widths = [W * 0.72, W * 0.50, W * 0.30];
        const tierColors = [accent, secondaryAccent, '#D97706'];
        levels.forEach((lv, k) => {
          const tw = widths[k];
          const ty = baseY - (k + 1) * tierH - k * gap;
          const sStart = 0.06 + k * 0.24;
          elements.push({
            id: `ai_pyr_${k}`,
            kind: 'pyramid_tier',
            stepNum: String(k + 1),
            text: String(lv).trim().slice(0, 48),
            isTop: k === 2,
            x: (W - tw) / 2,
            y: ty,
            w: tw,
            h: tierH,
            start: sStart,
            end: Math.min(0.95, sStart + 0.26),
            color: tierColors[k % tierColors.length]
          });
        });
      } else if (aiLayout === 'visual_bullets') {
        const hasSvg = !!(scene.aiSvgMarkup && WB3_parseCustomSvg(scene.aiSvgMarkup));
        const pts = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 3);
        const count = Math.max(1, pts.length);
        const sideRight = (idx || 0) % 2 === 1;
        if (hasSvg) {
          const svgW = Math.min(W * 0.43, 520);
          const svgH = Math.min(H * 0.62, 430);
          const svgX = sideRight ? (W - svgW - 56) : 56;
          const svgY = Math.max(128, (H - svgH) / 2 + 24);
          elements.push({
            id: 'ai_vb_svg',
            kind: 'ai_svg',
            svgMarkup: scene.aiSvgMarkup,
            x: svgX, y: svgY, w: svgW, h: svgH,
            start: 0.0, end: 0.56
          });
          const bx = sideRight ? 64 : (svgX + svgW + 58);
          const bw = sideRight ? (svgX - 58 - 64) : (W - bx - 64);
          const rowH = count === 3 ? 104 : 118;
          const gapY = 20;
          const totalH = count * rowH + (count - 1) * gapY;
          const startY = Math.max(150, Math.round((H - totalH) / 2 + 26));
          pts.forEach((pt, k) => {
            const sStart = 0.28 + k * (0.60 / count);
            elements.push({
              id: `ai_vb_pt_${k}`,
              kind: 'bullet_row',
              stepNum: String(k + 1),
              text: String(pt).trim().slice(0, 68),
              x: bx, y: startY + k * (rowH + gapY), w: bw, h: rowH,
              start: sStart, end: Math.min(0.96, sStart + 0.24),
              color: k % 2 === 0 ? accent : secondaryAccent
            });
          });
        } else {
          // Graceful fallback to key_points when no strong SVG match
          const rowH = 108, gapY = 20;
          const totalH = count * rowH + (count - 1) * gapY;
          const startY = Math.max(150, Math.round((H - totalH) / 2 + 26));
          pts.forEach((pt, k) => {
            const sStart = 0.08 + k * (0.76 / count);
            elements.push({
              id: `ai_vb_fb_${k}`,
              kind: 'bullet_row',
              stepNum: String(k + 1),
              text: String(pt).trim().slice(0, 88),
              x: W * 0.12, y: startY + k * (rowH + gapY), w: W * 0.76, h: rowH,
              start: sStart, end: Math.min(0.96, sStart + 0.24),
              color: k % 2 === 0 ? accent : secondaryAccent
            });
          });
        }
      } else if (aiLayout === 'wheel_segments') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const slices = raw.slice(0, 6);
        while (slices.length < 4) slices.push(`Part ${slices.length + 1}`);
        const radius = Math.min(225, H * 0.31);
        elements.push({
          id: 'ai_wheel_0',
          kind: 'wheel_diagram',
          slices: slices.map(s => String(s).trim().slice(0, 22)),
          cx: W / 2,
          cy: H / 2 + 34,
          r: radius,
          x: W / 2 - radius,
          y: H / 2 + 34 - radius,
          w: radius * 2,
          h: radius * 2,
          start: 0.05,
          end: 0.88,
          color: accent
        });
      } else if (aiLayout === 'cause_effect_pairs') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 3);
        const pairs = raw.map((item, k) => {
          const s = String(item);
          const parts = s.split(/=>|->|←|→|:/).map(x => x.trim()).filter(Boolean);
          return parts.length >= 2
            ? { cause: parts[0].slice(0, 34), effect: parts[1].slice(0, 34) }
            : { cause: s.slice(0, 34), effect: (scene.bullets?.[k + 1] || 'Result').slice(0, 34) };
        });
        if (!pairs.length) pairs.push({ cause: 'Small Habit', effect: 'Big Growth' });
        const count = pairs.length;
        const marginX = 96;
        const gapX = 56;
        const colW = (W - marginX * 2 - gapX * (count - 1)) / count;
        const colY = H * 0.28;
        const colH = H * 0.52;
        pairs.forEach((pr, k) => {
          const sStart = 0.06 + k * (0.76 / count);
          elements.push({
            id: `ai_ce_${k}`,
            kind: 'cause_effect_col',
            cause: pr.cause,
            effect: pr.effect,
            x: marginX + k * (colW + gapX),
            y: colY,
            w: colW,
            h: colH,
            start: sStart,
            end: Math.min(0.96, sStart + 0.28),
            color: k % 2 === 0 ? '#0F766E' : accent
          });
        });
      } else if (aiLayout === 'myth_vs_fact') {
        const _sents = String(scene.text || '').split(/(?<=[.!?؟])\s+/).map(s => s.trim()).filter(s => s.length > 4);
        const _mfMainLow = String(scene.aiMainIdea || '').toLowerCase().trim();
        const _mfSafeB = (b) => b && String(b).toLowerCase().trim() !== _mfMainLow ? b : '';
        const lTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Myth').slice(0, 26);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Fact').slice(0, 26);
        const lText = WB3_TextEngine.clean(scene.aiCompareLeftText || scene.aiSteps?.[0] || _sents[0] || _mfSafeB(scene.bullets?.[1]) || scene.aiHeadlineText || 'Common misconception').slice(0, 108);
        const rText = WB3_TextEngine.clean(scene.aiCompareRightText || scene.aiSteps?.[1] || _sents[1] || _mfSafeB(scene.bullets?.[2]) || 'Evidence-based reality').slice(0, 108);
        const cardW = W * 0.40;
        const cardH = H * 0.54;
        const cardY = H * 0.26;
        elements.push({
          id: 'ai_myth_left',
          kind: 'myth_fact_card',
          isFact: false,
          badge: lTitle,
          text: lText,
          x: W * 0.07, y: cardY, w: cardW, h: cardH,
          start: 0.05, end: 0.46, color: '#DC2626'
        });
        elements.push({
          id: 'ai_fact_right',
          kind: 'myth_fact_card',
          isFact: true,
          badge: rTitle,
          text: rText,
          x: W * 0.53, y: cardY, w: cardW, h: cardH,
          start: 0.46, end: 0.88, color: '#059669'
        });
      } else if (aiLayout === 'wrong_belief_cross') {
        const hasSvg = !!(scene.aiSvgMarkup && WB3_parseCustomSvg(scene.aiSvgMarkup));
        const belief = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || scene.bullets?.[0] || '').slice(0, 88);
        if (hasSvg) {
          const svgW = Math.min(W * 0.42, 480);
          const svgH = Math.min(H * 0.48, 340);
          const svgX = (W - svgW) / 2;
          const svgY = 128;
          elements.push({
            id: 'ai_wb_svg',
            kind: 'ai_svg',
            svgMarkup: scene.aiSvgMarkup,
            x: svgX, y: svgY, w: svgW, h: svgH,
            start: 0.0, end: 0.48
          });
          elements.push({
            id: 'ai_wb_cross',
            kind: 'red_cross_overlay',
            x: svgX + 36, y: svgY + 18, w: svgW - 72, h: svgH - 36,
            start: 0.46, end: 0.72, color: '#DC2626'
          });
          elements.push({
            id: 'ai_wb_txt',
            kind: 'highlight_question',
            text: belief,
            highlight: '',
            gridBg: false,
            x: W * 0.12, y: svgY + svgH + 26, w: W * 0.76, h: 98,
            start: 0.62, end: 0.94, color: '#DC2626'
          });
        } else {
          elements.push({
            id: 'ai_wb_txt_only',
            kind: 'highlight_question',
            text: belief,
            highlight: '',
            gridBg: false,
            x: W * 0.12, y: H * 0.31, w: W * 0.76, h: H * 0.36,
            start: 0.05, end: 0.56, color: '#DC2626'
          });
          elements.push({
            id: 'ai_wb_cross_only',
            kind: 'red_cross_overlay',
            x: W * 0.24, y: H * 0.27, w: W * 0.52, h: H * 0.44,
            start: 0.52, end: 0.86, color: '#DC2626'
          });
        }
      } else if (aiLayout === 'question_focus') {
        const q = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || scene.text || '').slice(0, 108);
        const hi = WB3_TextEngine.clean(scene.aiMainIdea || '').split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
        elements.push({
          id: 'ai_qf_0',
          kind: 'highlight_question',
          text: q,
          highlight: hi,
          gridBg: false,
          x: W * 0.08, y: H * 0.22, w: W * 0.84, h: H * 0.56,
          start: 0.05, end: 0.82, color: '#E11D48'
        });
      } else if (aiLayout === 'matrix_2x2') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const quads = raw.slice(0, 4);
        while (quads.length < 4) quads.push(`Quadrant ${quads.length + 1}`);
        const mx = W * 0.14, my = H * 0.22, mw = W * 0.72, mh = H * 0.62;
        const cw = mw / 2, ch = mh / 2;
        const qCols = ['#059669', '#D97706', '#0EA5E9', '#64748B'];
        quads.forEach((q, k) => {
          const col = k % 2, row = Math.floor(k / 2);
          elements.push({
            id: `ai_m2x2_${k}`,
            kind: 'matrix_quad',
            stepNum: String(k + 1),
            text: String(q).trim().slice(0, 58),
            x: mx + col * cw + 8,
            y: my + row * ch + 8,
            w: cw - 16,
            h: ch - 16,
            start: 0.05 + k * 0.18,
            end: Math.min(0.96, 0.28 + k * 0.18),
            color: qCols[k]
          });
        });
      } else if (aiLayout === 'funnel_stages') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const stages = raw.slice(0, 4);
        while (stages.length < 3) stages.push(`Stage ${stages.length + 1}`);
        const count = stages.length;
        const topY = H * 0.24, totalH = H * 0.58, gap = 12;
        const tierH = (totalH - gap * (count - 1)) / count;
        const fColors = ['#4F46E5', '#0EA5E9', '#0F766E', '#059669'];
        stages.forEach((st, k) => {
          const wTop = W * (0.72 - k * (0.42 / count));
          const wBot = W * (0.72 - (k + 1) * (0.42 / count));
          elements.push({
            id: `ai_fn_${k}`,
            kind: 'funnel_tier',
            stepNum: String(k + 1),
            text: String(st).trim().slice(0, 42),
            wTop, wBot,
            cx: W / 2,
            x: W / 2 - wTop / 2,
            y: topY + k * (tierH + gap),
            w: wTop,
            h: tierH,
            start: 0.06 + k * (0.74 / count),
            end: Math.min(0.96, 0.28 + k * (0.74 / count)),
            color: fColors[k % fColors.length]
          });
        });
      } else if (aiLayout === 'stat_with_visual') {
        const hasSvg = !!(scene.aiSvgMarkup && WB3_parseCustomSvg(scene.aiSvgMarkup));
        const statVal = String(scene.aiStatValue || '').trim() || (String(scene.text || '').match(/\d+%?|\d+x|\$\d+/i)?.[0] || '1%');
        const desc = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || '').slice(0, 86);
        if (hasSvg) {
          const svgW = Math.min(W * 0.42, 490), svgH = Math.min(H * 0.58, 410);
          elements.push({
            id: 'ai_sv_svg', kind: 'ai_svg', svgMarkup: scene.aiSvgMarkup,
            x: 62, y: Math.max(132, (H - svgH) / 2 + 22), w: svgW, h: svgH,
            start: 0.0, end: 0.56
          });
          elements.push({
            id: 'ai_sv_stat', kind: 'big_stat',
            statValue: statVal.slice(0, 14), text: desc,
            x: 62 + svgW + 34, y: H * 0.26, w: W - (62 + svgW + 34) - 56, h: H * 0.50,
            start: 0.34, end: 0.88, color: accent
          });
        } else {
          elements.push({
            id: 'ai_sv_stat_fb', kind: 'big_stat',
            statValue: statVal.slice(0, 16), text: desc,
            x: W * 0.12, y: H * 0.22, w: W * 0.76, h: H * 0.58,
            start: 0.06, end: 0.85, color: accent
          });
        }
      } else if (aiLayout === 'quote_with_book') {
        const quote = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || scene.text || '').slice(0, 140);
        const author = WB3_TextEngine.clean(scene.aiMainIdea || scene.narrationBeat || '').slice(0, 48);
        elements.push({
          id: 'ai_qb_0',
          kind: 'book_quote',
          text: quote,
          author,
          x: W * 0.10, y: H * 0.22, w: W * 0.80, h: H * 0.58,
          start: 0.05, end: 0.85, color: accent
        });
      } else if (aiLayout === 'scale_balance') {
        const lTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Option A').slice(0, 26);
        const lText = WB3_TextEngine.clean(scene.aiCompareLeftText || '').slice(0, 62);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Option B').slice(0, 26);
        const rText = WB3_TextEngine.clean(scene.aiCompareRightText || '').slice(0, 62);
        elements.push({
          id: 'ai_scale_0',
          kind: 'balance_scale_viz',
          lTitle, lText, rTitle, rText,
          x: W * 0.08, y: H * 0.24, w: W * 0.84, h: H * 0.58,
          start: 0.05, end: 0.88, color: accent
        });
      } else if (aiLayout === 'venn_overlap') {
        const lTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Mindset').slice(0, 24);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Action').slice(0, 24);
        const center = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || 'Results').slice(0, 22);
        elements.push({
          id: 'ai_venn_0',
          kind: 'venn_viz',
          lTitle, rTitle, center,
          x: W * 0.12, y: H * 0.23, w: W * 0.76, h: H * 0.58,
          start: 0.05, end: 0.88, color: accent
        });
      } else if (aiLayout === 'visual_equation') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const terms = raw.slice(0, 3);
        while (terms.length < 3) terms.push(`Item ${terms.length + 1}`);
        elements.push({
          id: 'ai_eq_0',
          kind: 'equation_viz',
          terms: terms.map(t => WB3_TextEngine.clean(t).slice(0, 32)),
          x: W * 0.06, y: H * 0.34, w: W * 0.88, h: H * 0.36,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'bridge_gap') {
        const lTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Now').slice(0, 22);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Goal').slice(0, 22);
        const planks = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 3);
        while (planks.length < 2) planks.push(`Step ${planks.length + 1}`);
        elements.push({
          id: 'ai_bridge_0',
          kind: 'bridge_viz',
          lTitle, rTitle,
          planks: planks.map(t => WB3_TextEngine.clean(t).slice(0, 22)),
          x: W * 0.06, y: H * 0.26, w: W * 0.88, h: H * 0.56,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'domino_effect') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean);
        const tiles = raw.slice(0, 5);
        while (tiles.length < 3) tiles.push(`Step ${tiles.length + 1}`);
        elements.push({
          id: 'ai_dom_0',
          kind: 'domino_viz',
          tiles: tiles.map(t => WB3_TextEngine.clean(t).slice(0, 22)),
          x: W * 0.07, y: H * 0.26, w: W * 0.86, h: H * 0.56,
          start: 0.05, end: 0.92, color: accent
        });
      } else if (aiLayout === 'crossroads_fork') {
        const startLbl = WB3_TextEngine.clean(scene.aiMainIdea || 'Decision').slice(0, 26);
        const lTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Path A').slice(0, 24);
        const lText = WB3_TextEngine.clean(scene.aiCompareLeftText || '').slice(0, 56);
        const rTitle = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Path B').slice(0, 24);
        const rText = WB3_TextEngine.clean(scene.aiCompareRightText || '').slice(0, 56);
        elements.push({
          id: 'ai_fork_0',
          kind: 'crossroads_viz',
          startLbl, lTitle, lText, rTitle, rText,
          x: W * 0.07, y: H * 0.23, w: W * 0.86, h: H * 0.60,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'iceberg_hidden') {
        const tipTitle = WB3_TextEngine.clean(scene.aiCompareLeftTitle || scene.aiMainIdea || 'Visible Result').slice(0, 28);
        const hidden = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 4);
        if (!hidden.length) hidden.push('Daily Habits', 'Consistency', 'Discipline');
        elements.push({
          id: 'ai_ice_0', kind: 'iceberg_viz',
          tipTitle, hidden: hidden.map(s => WB3_TextEngine.clean(s).slice(0, 26)),
          x: W * 0.08, y: H * 0.19, w: W * 0.84, h: H * 0.67,
          start: 0.05, end: 0.90, color: '#0284C7'
        });
      } else if (aiLayout === 'battery_charge') {
        const rawPct = parseInt(String(scene.aiStatValue || '75').replace(/\D+/g, ''), 10);
        const pct = Math.max(5, Math.min(100, Number.isFinite(rawPct) ? rawPct : 75));
        const lbl = WB3_TextEngine.clean(scene.aiHeadlineText || scene.aiMainIdea || 'Energy Level').slice(0, 48);
        const notes = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : []).filter(Boolean).slice(0, 3);
        elements.push({
          id: 'ai_bat_0', kind: 'battery_viz',
          pct, label: lbl, notes: notes.map(s => WB3_TextEngine.clean(s).slice(0, 30)),
          x: W * 0.10, y: H * 0.24, w: W * 0.80, h: H * 0.56,
          start: 0.05, end: 0.90, color: pct >= 70 ? '#10B981' : (pct >= 35 ? '#F59E0B' : '#EF4444')
        });
      } else if (aiLayout === 'habit_tracker_grid') {
        const title = WB3_TextEngine.clean(scene.aiMainIdea || 'Daily Habit Streak').slice(0, 36);
        const cap = WB3_TextEngine.clean(scene.aiHeadlineText || 'Don’t break the chain').slice(0, 56);
        elements.push({
          id: 'ai_ht_0', kind: 'habit_grid_viz',
          title, caption: cap,
          x: W * 0.12, y: H * 0.22, w: W * 0.76, h: H * 0.60,
          start: 0.05, end: 0.92, color: '#059669'
        });
      } else if (aiLayout === 'progress_stairs') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 5);
        while (raw.length < 3) raw.push(`Step ${raw.length + 1}`);
        const goal = WB3_TextEngine.clean(scene.aiMainIdea || 'Goal').slice(0, 24);
        elements.push({
          id: 'ai_st_0', kind: 'stairs_viz',
          steps: raw.map(s => WB3_TextEngine.clean(s).slice(0, 22)), goal,
          x: W * 0.08, y: H * 0.22, w: W * 0.84, h: H * 0.62,
          start: 0.05, end: 0.92, color: accent
        });
      } else if (aiLayout === 'traffic_light') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : (scene.bullets || [])).filter(Boolean).slice(0, 3);
        const rules = [raw[0] || 'Stop distractions', raw[1] || 'Pause & breathe', raw[2] || 'Start small now'];
        elements.push({
          id: 'ai_tl_0', kind: 'traffic_viz',
          rules: rules.map(s => WB3_TextEngine.clean(s).slice(0, 44)),
          x: W * 0.14, y: H * 0.22, w: W * 0.72, h: H * 0.62,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'chat_bubble_dialogue') {
        const _sents = String(scene.text || '').split(/(?<=[.!?؟])\s+/).map(s => s.trim()).filter(Boolean);
        const sp1 = WB3_TextEngine.clean(scene.aiCompareLeftTitle || 'Doubt').slice(0, 24);
        const msg1 = WB3_TextEngine.clean(scene.aiCompareLeftText || _sents[0] || 'Maybe I should wait until tomorrow...').slice(0, 96);
        const sp2 = WB3_TextEngine.clean(scene.aiCompareRightTitle || 'Discipline').slice(0, 24);
        const msg2 = WB3_TextEngine.clean(scene.aiCompareRightText || _sents[1] || 'Start with just 2 minutes right now.').slice(0, 96);
        elements.push({
          id: 'ai_chat_0', kind: 'dialogue_viz',
          sp1, msg1, sp2, msg2,
          x: W * 0.09, y: H * 0.22, w: W * 0.82, h: H * 0.60,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'radar_web') {
        const raw = (scene.aiSteps && scene.aiSteps.length ? scene.aiSteps : ['Focus', 'Health', 'Wealth', 'Skills', 'Mindset']).filter(Boolean).slice(0, 5);
        while (raw.length < 5) raw.push(`Area ${raw.length + 1}`);
        elements.push({
          id: 'ai_rad_0', kind: 'radar_viz',
          axes: raw.map(s => WB3_TextEngine.clean(s).slice(0, 18)),
          x: W * 0.16, y: H * 0.20, w: W * 0.68, h: H * 0.66,
          start: 0.05, end: 0.90, color: accent
        });
      } else if (aiLayout === 'hourglass_timer') {
        const title = WB3_TextEngine.clean(scene.aiMainIdea || 'Time Is Passing').slice(0, 32);
        const val = WB3_TextEngine.clean(scene.aiStatValue || '24h').slice(0, 14);
        const cap = WB3_TextEngine.clean(scene.aiHeadlineText || 'Use today intentionally').slice(0, 64);
        elements.push({
          id: 'ai_hg_0', kind: 'hourglass_viz',
          title, val, caption: cap,
          x: W * 0.10, y: H * 0.22, w: W * 0.80, h: H * 0.60,
          start: 0.05, end: 0.92, color: '#D97706'
        });
      }

      if (elements.length) {
        const plan = {
          isAiGenerated: true,
          sceneType: scene.v3TypeOverride || scene.aiSceneType || aiLayout,
          layoutTemplate: aiLayout,
          mainIdea: String(scene.aiMainIdea || scene.title || '').trim().slice(0, 48),
          viewerMessage: scene.narrationBeat || '',
          elements,
          cameraBeats: []
        };
        plan.quality = LayoutEngineV3.validateScenePlan(plan, W, H);
        return plan;
      }
    }

    // If scene has AI-generated or Repo SVG artwork (and not forced to vector_only), build an AI-first plan!
    if (unifiedStyleMode !== 'vector_only' && scene.aiSvgMarkup && WB3_parseCustomSvg(scene.aiSvgMarkup)) {
      const elements = [];
      const labelsList = (scene.aiTimedLabels || []).slice(0, 2);
      const layoutVariants = ['art_left', 'art_right', 'art_center_bottom', 'art_left'];
      const layoutVariant = layoutVariants[(idx || 0) % layoutVariants.length];

      const hasLabels = labelsList.length > 0;
      const sideGutter = 90;
      const lblBoxW = Math.min(340, W * 0.27);
      let svgW = hasLabels ? Math.min(W * 0.49, 620) : Math.min(W * 0.68, 820);
      let svgH = Math.min(H * 0.62, 430);
      let svgX = hasLabels ? 64 : (W - svgW) / 2;
      let svgY = Math.max(128, (H - svgH) / 2 + 24);
      if (hasLabels && layoutVariant === 'art_right') {
        svgX = W - svgW - 64;
      } else if (layoutVariant === 'art_center_bottom') {
        svgW = Math.min(W * 0.60, 720);
        svgH = hasLabels ? Math.min(H * 0.52, 368) : Math.min(H * 0.64, 448);
        svgX = (W - svgW) / 2;
        svgY = 128;
      }

      elements.push({
        id: 'ai_svg',
        kind: 'ai_svg',
        svgMarkup: scene.aiSvgMarkup,
        x: svgX,
        y: svgY,
        w: svgW,
        h: svgH,
        start: 0.0,
        end: 0.86
      });

      labelsList.forEach((lb, k) => {
        let lx, ly;
        if (layoutVariant === 'art_right') {
          lx = Math.max(lblBoxW / 2 + 40, (svgX - sideGutter) / 2);
          ly = 278 + k * 138;
        } else if (layoutVariant === 'art_center_bottom') {
          lx = labelsList.length === 1 ? W / 2 : (k === 0 ? W * 0.28 : W * 0.72);
          ly = Math.max(svgY + svgH + 74, H - 82);
        } else {
          const rightSpaceStart = svgX + svgW + sideGutter;
          lx = Math.min(W - lblBoxW / 2 - 40, (rightSpaceStart + W) / 2);
          ly = 278 + k * 138;
        }
        elements.push({
          id: `ai_lbl_${k}`,
          kind: lb.style === 'stat' ? 'badge' : 'label',
          label: WB3_limitWords(String(lb.text || ''), 3).slice(0, 32),
          x: lx - lblBoxW / 2,
          y: ly - 32,
          w: lblBoxW,
          h: 64,
          start: Math.max(0.22, Math.min(0.85, 0.56 + k * 0.16)),
          end: Math.max(0.45, Math.min(0.95, 0.76 + k * 0.16)),
          color: /^#[0-9a-f]{6}$/i.test(lb.color || '') ? lb.color : (scene.accent || '#C26D2D')
        });
      });

      const cameraBeats = (scene.aiCameraBeats || []).map(b => ({
        tStart: Number(b.tStart) || 0,
        tEnd: Number(b.tEnd) || 1,
        cx: ((Number(b.cx) || 500) / 1000) * W,
        cy: ((Number(b.cy) || 500) / 1000) * H,
        zoom: Math.max(1.0, Math.min(1.18, Number(b.zoom) || 1.08))
      }));

      const plan = {
        isAiGenerated: true,
        sceneType: scene.v3TypeOverride || scene.aiSceneType || 'illustrated_concept',
        mainIdea: WB3_limitWords(scene.aiMainIdea || scene.bullets?.[0] || 'AI Scene', 4),
        viewerMessage: scene.narrationBeat || '',
        elements,
        cameraBeats
      };
      LayoutEngineV3.resolveCollisions(plan, W, H, true);
      plan.quality = LayoutEngineV3.validateScenePlan(plan, W, H);
      return plan;
    }

    // Offline / Fallback semantic composition
    const text = scene.text || '';
    const sceneType = scene.v3TypeOverride || this.detectSceneType(text, idx, prevType);
    const accent = scene.accent || '#C26D2D';
    const clauses = this.splitClauses(text);
    const mainIllus = IllustrationEngineV3.pickIllustrationForText(text, 'lightbulb_idea');
    const kws = this.extractKeywords(text, 4);
    const mainIdea = WB3_limitWords(scene.bullets?.[0] || this.shortPhrase(clauses[0] || text, 4) || 'Key Concept', 4);
    const viewerMessage = WB3_limitWords(scene.narrationBeat || this.shortPhrase(text, 4), 4);

    const elements = [];
    const safeTop = 104, safeBot = H - 90, usableH = safeBot - safeTop;
    const cx = W / 2, cy = safeTop + usableH / 2;

    const isGrowthStory = /\b(grow|growth|expand|startup|company|customers?|employees?|revenue)\b|نمو|شركة|موظف|عملاء/i.test(text);

    if (isGrowthStory && (sceneType === 'environment_objects' || sceneType === 'people_activity' || sceneType === 'illustrated_concept')) {
      elements.push(
        { id: 'e1', kind: 'illustration', shape: 'small_shop', x: W * 0.08, y: cy - 110, w: 200, h: 200, start: 0.02, end: 0.25, label: 'Start Small' },
        { id: 'a1', kind: 'arrow', x: W * 0.25, y: cy - 10, x2: W * 0.34, y2: cy - 10, start: 0.23, end: 0.31, color: accent },
        { id: 'e2', kind: 'illustration', shape: 'team_group', x: W * 0.35, y: cy - 110, w: 190, h: 190, start: 0.30, end: 0.52, label: 'Team & Customers' },
        { id: 'a2', kind: 'arrow', x: W * 0.52, y: cy - 10, x2: W * 0.62, y2: cy - 40, start: 0.50, end: 0.59, color: accent },
        { id: 'e3', kind: 'illustration', shape: 'growing_company', x: W * 0.64, y: cy - 140, w: 260, h: 250, start: 0.58, end: 0.88, label: kws[0] ? `${kws[0]} Growth` : 'Scale Up' },
        { id: 'b1', kind: 'badge', label: scene.numVal ? `+${scene.numVal}%` : 'Scale ↑', x: W * 0.77, y: cy - 165, w: 130, h: 42, start: 0.84, end: 0.98, color: accent }
      );
    } else if (sceneType === 'flowchart') {
      const steps = clauses.slice(0, 3).map((c, k) => this.shortPhrase(c, 3) || `Step ${k + 1}`);
      while (steps.length < 3) steps.push(kws[steps.length] || `Phase ${steps.length + 1}`);
      const boxW = Math.min(250, W * 0.22), boxH = 110;
      const gap = (W - 140 - boxW * 3) / 2;
      steps.forEach((st, k) => {
        const bx = 70 + k * (boxW + gap);
        const by = cy - boxH / 2 + (k === 1 ? -35 : 20);
        elements.push({ id: `n${k}`, kind: 'node', label: st, x: bx, y: by, w: boxW, h: boxH, start: k * 0.28, end: k * 0.28 + 0.22, color: accent });
        if (k < steps.length - 1) {
          elements.push({ id: `ar${k}`, kind: 'arrow', x: bx + boxW + 10, y: by + boxH / 2, x2: bx + boxW + gap - 10, y2: cy + (k + 1 === 1 ? -35 : 20), start: k * 0.28 + 0.18, end: (k + 1) * 0.28 + 0.04, color: accent });
        }
      });
    } else if (sceneType === 'comparison_before_after') {
      const leftLabel = this.shortPhrase(clauses[0] || 'Before', 4);
      const rightLabel = this.shortPhrase(clauses[1] || 'After', 4);
      elements.push(
        { id: 'div', kind: 'divider', x: cx, y: safeTop + 15, x2: cx, y2: safeBot - 15, start: 0.0, end: 0.15, color: accent },
        { id: 'b_tag', kind: 'badge', label: 'BEFORE', x: W * 0.25 - 65, y: safeTop + 12, w: 130, h: 36, start: 0.08, end: 0.20, color: '#64748B' },
        { id: 'b_ill', kind: 'illustration', shape: IllustrationEngineV3.pickIllustrationForText(leftLabel, 'person_thinking'), label: leftLabel, x: W * 0.25 - 125, y: cy - 125, w: 250, h: 220, start: 0.16, end: 0.52 },
        { id: 'a_tag', kind: 'badge', label: 'AFTER', x: W * 0.75 - 65, y: safeTop + 12, w: 130, h: 36, start: 0.48, end: 0.60, color: accent },
        { id: 'a_ill', kind: 'illustration', shape: IllustrationEngineV3.pickIllustrationForText(rightLabel, 'person_celebrating'), label: rightLabel, x: W * 0.75 - 125, y: cy - 125, w: 250, h: 220, start: 0.56, end: 0.94 }
      );
    } else if (sceneType === 'chart_data') {
      const chartW = Math.min(460, W * 0.44), chartH = Math.min(340, usableH * 0.72);
      elements.push(
        { id: 'ch', kind: 'chart', shape: 'bar_chart', x: 76, y: cy - chartH / 2, w: chartW, h: chartH, start: 0.04, end: 0.58, color: accent },
        { id: 'kpi', kind: 'badge', label: scene.numVal ? `${scene.numVal}%` : '+42% ↑', x: 76 + chartW + 60, y: cy - 120, w: 180, h: 56, start: 0.54, end: 0.72, color: accent },
        { id: 'lbl', kind: 'label', label: mainIdea, x: 76 + chartW + 40, y: cy - 30, w: W - (76 + chartW + 140), h: 120, start: 0.68, end: 0.96 }
      );
    } else if (sceneType === 'mindmap') {
      const hubIllus = mainIllus;
      const branches = [kws[0] || 'Core', kws[1] || 'Factor', kws[2] || 'Impact', kws[3] || 'Result'].slice(0, 3);
      elements.push(
        { id: 'hub', kind: 'illustration', shape: hubIllus, label: mainIdea, x: cx - 120, y: cy - 115, w: 240, h: 230, start: 0.02, end: 0.36 }
      );
      const targets = [
        { x: 95, y: cy - 165 },
        { x: W - 335, y: cy - 165 },
        { x: W - 335, y: cy + 65 }
      ];
      branches.forEach((br, k) => {
        const tg = targets[k];
        elements.push(
          { id: `mb_ar_${k}`, kind: 'arrow', x: k === 0 ? cx - 125 : cx + 125, y: cy, x2: k === 0 ? tg.x + 235 : tg.x - 10, y2: tg.y + 45, start: 0.34 + k * 0.2, end: 0.44 + k * 0.2, color: accent },
          { id: `mb_nd_${k}`, kind: 'node', label: br, x: tg.x, y: tg.y, w: 240, h: 90, start: 0.42 + k * 0.2, end: 0.56 + k * 0.2, color: accent }
        );
      });
    } else if (sceneType === 'timeline_sequence') {
      const steps = [0, 1, 2].map(k => this.shortPhrase(clauses[k] || kws[k] || `Stage ${k + 1}`, 3));
      elements.push({ id: 'tline', kind: 'arrow', x: 110, y: cy + 65, x2: W - 110, y2: cy + 65, start: 0.02, end: 0.22, color: accent });
      steps.forEach((st, k) => {
        const mx = 140 + k * ((W - 480) / 2);
        const shape = IllustrationEngineV3.pickIllustrationForText(st, k === 0 ? 'seed_to_tree' : (k === 1 ? 'gears_system' : 'rocket'));
        elements.push(
          { id: `tm_ill_${k}`, kind: 'illustration', shape, label: st, x: mx, y: cy - 150, w: 190, h: 190, start: 0.20 + k * 0.24, end: 0.42 + k * 0.24 },
          { id: `tm_bd_${k}`, kind: 'badge', label: scene.year && k === 0 ? String(scene.year) : `0${k + 1}`, x: mx + 55, y: cy + 80, w: 80, h: 36, start: 0.36 + k * 0.24, end: 0.46 + k * 0.24, color: accent }
        );
      });
    } else if (sceneType === 'step_by_step') {
      const steps = [0, 1, 2].map(k => this.shortPhrase(clauses[k] || kws[k] || `Step ${k + 1}`, 3));
      steps.forEach((st, k) => {
        const sx = 100 + k * ((W - 440) / 2);
        const sy = cy + 60 - k * 85;
        elements.push(
          { id: `sb_${k}`, kind: 'badge', label: `Step ${k + 1}`, x: sx, y: sy - 42, w: 100, h: 34, start: k * 0.3, end: k * 0.3 + 0.12, color: accent },
          { id: `sn_${k}`, kind: 'node', label: st, x: sx, y: sy, w: 230, h: 88, start: k * 0.3 + 0.08, end: k * 0.3 + 0.26, color: accent }
        );
        if (k < 2) {
          elements.push({ id: `sa_${k}`, kind: 'arrow', x: sx + 235, y: sy + 30, x2: sx + ((W - 440) / 2) - 10, y2: sy - 45, start: k * 0.3 + 0.24, end: (k + 1) * 0.3 + 0.02, color: accent });
        }
      });
    } else if (sceneType === 'visual_metaphor') {
      const leftShape = mainIllus;
      const rightShape = IllustrationEngineV3.pickIllustrationForText(clauses[1] || '', leftShape === 'seed_to_tree' ? 'growing_company' : 'target_goal');
      elements.push(
        { id: 'vm_l', kind: 'illustration', shape: leftShape, label: kws[0] || mainIdea, x: 110, y: cy - 135, w: 280, h: 260, start: 0.02, end: 0.40 },
        { id: 'vm_ar', kind: 'arrow', x: 410, y: cy - 10, x2: W - 430, y2: cy - 10, start: 0.38, end: 0.56, color: accent },
        { id: 'vm_b', kind: 'badge', label: '≈', x: cx - 32, y: cy - 75, w: 64, h: 40, start: 0.44, end: 0.58, color: accent },
        { id: 'vm_r', kind: 'illustration', shape: rightShape, label: this.shortPhrase(clauses[1] || kws[1] || 'Outcome', 4), x: W - 390, y: cy - 135, w: 280, h: 260, start: 0.54, end: 0.96 }
      );
    } else if (sceneType === 'multi_relationship') {
      const labels = [kws[0] || mainIdea, kws[1] || 'System', kws[2] || 'Outcome'];
      const coords = [
        { x: cx - 105, y: safeTop + 18 },
        { x: 120, y: cy + 35 },
        { x: W - 340, y: cy + 35 }
      ];
      coords.forEach((pt, k) => {
        const sh = IllustrationEngineV3.pickIllustrationForText(labels[k], k === 0 ? mainIllus : 'gears_system');
        elements.push({ id: `mr_i${k}`, kind: 'illustration', shape: sh, label: labels[k], x: pt.x, y: pt.y, w: 210, h: 195, start: k * 0.25, end: k * 0.25 + 0.26 });
      });
      elements.push(
        { id: 'mr_a1', kind: 'arrow', x: cx - 115, y: safeTop + 120, x2: 245, y2: cy + 35, start: 0.28, end: 0.42, color: accent },
        { id: 'mr_a2', kind: 'arrow', x: 345, y: cy + 125, x2: W - 355, y2: cy + 125, start: 0.55, end: 0.70, color: accent },
        { id: 'mr_a3', kind: 'arrow', x: W - 235, y: cy + 35, x2: cx + 115, y2: safeTop + 120, start: 0.78, end: 0.95, color: accent }
      );
    } else if (sceneType === 'visual_summary') {
      const pts = [0, 1, 2].map(k => this.shortPhrase(clauses[k] || kws[k] || `Takeaway ${k + 1}`, 4));
      elements.push({ id: 'vs_b', kind: 'badge', label: mainIdea, x: cx - 220, y: safeTop + 16, w: 440, h: 46, start: 0.02, end: 0.22, color: accent });
      pts.forEach((pt, k) => {
        const px = 90 + k * ((W - 390) / 2);
        const sh = IllustrationEngineV3.pickIllustrationForText(pt, k === 0 ? 'target_goal' : (k === 1 ? 'shield_security' : 'rocket'));
        elements.push({ id: `vs_c${k}`, kind: 'illustration', shape: sh, label: pt, x: px, y: cy - 85, w: 220, h: 220, start: 0.22 + k * 0.24, end: 0.46 + k * 0.24 });
      });
    } else if (sceneType === 'people_activity' || sceneType === 'environment_objects') {
      const secShape = sceneType === 'environment_objects' ? 'sun_clouds' : 'lightbulb_idea';
      elements.push(
        { id: 'horizon', kind: 'divider', x: 75, y: cy + 150, x2: W - 75, y2: cy + 150, start: 0.0, end: 0.14, color: '#94A3B8' },
        { id: 'env_main', kind: 'illustration', shape: mainIllus, label: mainIdea, x: 95, y: cy - 135, w: 300, h: 280, start: 0.10, end: 0.48 },
        { id: 'env_ar', kind: 'arrow', x: 415, y: cy - 10, x2: 530, y2: cy - 40, start: 0.46, end: 0.60, color: accent },
        { id: 'env_sec', kind: 'illustration', shape: IllustrationEngineV3.pickIllustrationForText(clauses[1] || '', secShape), label: this.shortPhrase(clauses[1] || kws[1] || '', 4), x: 545, y: cy - 155, w: 210, h: 200, start: 0.56, end: 0.82 },
        { id: 'env_lbl', kind: 'label', label: this.shortPhrase(viewerMessage, 6), x: 545, y: cy + 55, w: W - 610, h: 80, start: 0.78, end: 0.98 }
      );
    } else {
      // illustrated_concept: Compositional dual-element visual scene (main sketch + connecting arrow + supporting prop + concise label)
      let propShape = IllustrationEngineV3.pickIllustrationForText(clauses[1] || kws[1] || '', mainIllus === 'person_thinking' ? 'lightbulb_idea' : 'gears_system');
      if (propShape === mainIllus) propShape = mainIllus === 'planner_notebook' ? 'broken_plan' : (mainIllus === 'ai_brain' ? 'clock_time' : 'target_goal');
      elements.push(
        { id: 'horizon', kind: 'divider', x: 80, y: cy + 145, x2: W - 80, y2: cy + 145, start: 0.0, end: 0.12, color: '#CBD5E1' },
        { id: 'hero', kind: 'illustration', shape: mainIllus, label: kws[0] || mainIdea, x: 95, y: cy - 140, w: 310, h: 280, start: 0.08, end: 0.46 },
        { id: 'link_ar', kind: 'arrow', x: 425, y: cy - 15, x2: 540, y2: cy - 15, start: 0.44, end: 0.58, color: accent },
        { id: 'prop', kind: 'illustration', shape: propShape, label: this.shortPhrase(clauses[1] || kws[1] || '', 4), x: 555, y: cy - 135, w: 220, h: 215, start: 0.55, end: 0.82 },
        { id: 'hl', kind: 'label', label: mainIdea, x: 795, y: cy - 90, w: W - 850, h: 150, start: 0.76, end: 0.98 }
      );
    }

    const cameraBeats = elements
      .filter(e => e.kind !== 'arrow' && e.kind !== 'connector' && e.kind !== 'divider')
      .map(e => ({ tStart: e.start, tEnd: e.end, cx: e.x + (e.w || 160) / 2, cy: e.y + (e.h || 120) / 2, zoom: 1.07 }));

    const plan = { isAiGenerated: false, sceneType, mainIdea, viewerMessage, elements, cameraBeats };
    LayoutEngineV3.resolveCollisions(plan, W, H, false);
    plan.quality = LayoutEngineV3.validateScenePlan(plan, W, H);
    return plan;
  }
};

// ---------- 4. LayoutEngineV3: Collision Avoidance & Quality Gate ----------
const LayoutEngineV3 = {
  boxesOverlap(a, b, pad = 12) {
    return !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
  },

  resolveCollisions(plan, W = 1280, H = 720, keepMainArtworkFixed = false) {
    const items = (plan.elements || []).filter(e => e.w && e.h && !(keepMainArtworkFixed && e.kind === 'ai_svg'));
    const minX = 44, maxX = W - 44, minY = 92, maxY = H - 84;
    items.forEach(it => {
      if (it.w > maxX - minX) it.w = maxX - minX;
      if (it.h > maxY - minY) it.h = maxY - minY;
      it.x = Math.max(minX, Math.min(maxX - it.w, it.x));
      it.y = Math.max(minY, Math.min(maxY - it.h, it.y));
    });
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j];
          if (this.boxesOverlap(a, b, 10)) {
            const dy = (b.y + b.h / 2) - (a.y + a.h / 2);
            if (dy >= 0) b.y = Math.min(maxY - b.h, b.y + 24);
            else a.y = Math.min(maxY - a.h, a.y + 24);
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  },

  validateScenePlan(plan, W = 1280, H = 720) {
    const items = (plan.elements || []).filter(e => e.w && e.h && e.kind !== 'ai_svg');
    let collisions = 0, outOfBounds = 0;
    items.forEach(it => {
      if (it.x < 24 || it.y < 60 || it.x + it.w > W - 24 || it.y + it.h > H - 40) outOfBounds++;
    });
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (this.boxesOverlap(items[i], items[j], 6)) collisions++;
      }
    }
    const score = Math.max(0, 100 - collisions * 22 - outOfBounds * 18);
    return { score, collisions, outOfBounds, ok: collisions === 0 && outOfBounds === 0 };
  }
};

// ---------- 5. HandEngineV3: Path-Tip Tracking & Tangent Rotation ----------
function WB3_drawHandWithAngle(ctx, tip) {
  if (!state.wbShowHand || !el.handPenAsset || !el.handPenAsset.complete) return;
  const handAsset = (typeof getMaskedHand === 'function' ? getMaskedHand() : null) || el.handPenAsset;
  const S = WB.S || 1, now = performance.now();
  const H = WB.hand || (WB.hand = { x: 0, y: 0, angle: 0, lift: 0, t: now, init: false });
  const dt = Math.min(0.1, (now - H.t) / 1000);
  H.t = now;
  const home = { x: el.wbCanvas.width + 70 * S, y: el.wbCanvas.height + 50 * S, angle: 0, drawing: false };
  if (!H.init) { H.x = home.x; H.y = home.y; H.angle = 0; H.init = true; }
  const tg = tip || home;
  const dist = Math.hypot(tg.x - H.x, tg.y - H.y);
  const far = dist > 220 * S;
  const k = 1 - Math.exp(-dt * (tip ? (far ? 14 : 42) : 9));
  H.x += (tg.x - H.x) * k;
  H.y += (tg.y - H.y) * k;

  const targetAng = (tip && tip.drawing && !far) ? Math.max(-0.22, Math.min(0.22, (tip.angle || 0) * 0.25)) : 0;
  H.angle += (targetAng - H.angle) * (1 - Math.exp(-dt * 18));

  const targetLift = (!tip || far || !tip.drawing) ? 1 : 0;
  H.lift += (targetLift - H.lift) * (1 - Math.exp(-dt * 16));

  if (!tip && Math.hypot(H.x - home.x, H.y - home.y) < 30 * S) return;

  const dw = 230 * 0.84 * S, dh = 247 * 0.84 * S;
  const vib = (tip && tip.drawing && !far) ? Math.sin(now / 48) * 0.65 * S : 0;
  const liftOffset = H.lift * 10 * S;

  ctx.save();
  ctx.translate(H.x + vib, H.y - liftOffset + vib * 0.4);
  ctx.rotate(H.angle);
  ctx.scale(1 + H.lift * 0.04, 1 + H.lift * 0.04);
  ctx.drawImage(handAsset, -10 * S, -0.138 * dh - 10 * S, dw, dh);
  ctx.restore();
}

// ---------- 6. RendererV3 ----------


// ---------- 8. GitHubSceneRepo (External SVG Scenes via jsDelivr + GitHub API + catalog.json) ----------
const GitHubSceneRepo = {
  repo: '',
  branch: 'main',
  subpath: '',
  customCatalogUrl: '',
  loadedRepoKey: '',
  items: [],
  svgCache: new Map(),
  localFiles: new Map(),

  _currentKey() {
    return `${this.repo}|${this.branch}|${this.subpath}|${this.customCatalogUrl}`;
  },

  parseRepoInput(rawInput, fallbackBranch = 'main') {
    let val = String(rawInput || '').trim();
    const out = { repo: '', branch: String(fallbackBranch || 'main').trim() || 'main', subpath: '', customCatalogUrl: '' };
    if (!val) return out;

    // Direct catalog.json URL
    if (/^https?:\/\/.+\.json(?:\?.*)?$/i.test(val)) {
      out.customCatalogUrl = val.split('#')[0];
      return out;
    }

    // Normalize GitHub URLs: https://(www.)github.com/owner/repo(.git)(/tree/branch/subpath)
    val = val.split('#')[0].split('?')[0].trim();
    val = val.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '');
    val = val.replace(/^github\.com\//i, '');
    val = val.replace(/^\/+|\/+$/g, '');

    // Handle raw.githubusercontent.com/owner/repo/branch/...
    const rawMatch = val.match(/^https?:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)(?:\/(.*))?$/i);
    if (rawMatch) {
      out.repo = rawMatch[1].replace(/\.git$/i, '');
      out.branch = rawMatch[2];
      return out;
    }

    const parts = val.split('/').filter(Boolean);
    if (parts.length >= 2) {
      const owner = parts[0];
      const repoName = parts[1].replace(/\.git$/i, '');
      out.repo = `${owner}/${repoName}`;
      if ((parts[2] === 'tree' || parts[2] === 'blob') && parts[3]) {
        out.branch = parts[3];
        if (parts.length > 4) out.subpath = parts.slice(4).join('/');
      }
    } else {
      out.repo = val.replace(/\.git$/i, '');
    }
    return out;
  },

  initFromStorage() {
    try {
      this.repo = localStorage.getItem('p2a_gh_repo') || '';
      this.branch = localStorage.getItem('p2a_gh_branch') || 'main';
      this.subpath = localStorage.getItem('p2a_gh_subpath') || '';
      this.customCatalogUrl = localStorage.getItem('p2a_gh_catalog_url') || '';
      // Migrate legacy 4.5MB cache out of localStorage to IndexedDB so autosave has full 5MB!
      const legacy = localStorage.getItem('p2a_gh_catalog_cache');
      if (legacy) {
        try {
          const parsed = JSON.parse(legacy);
          if (Array.isArray(parsed?.items)) {
            this.items = parsed.items;
            if (window.P2A_DB) window.P2A_DB.set('p2a_gh_catalog_cache', { items: parsed.items.slice(0, 25000) });
          }
          localStorage.removeItem('p2a_gh_catalog_cache');
        } catch (migErr) { p2aLogError('GitHubRepo.migrateCache', migErr); }
      } else if (window.P2A_DB) {
        window.P2A_DB.get('p2a_gh_catalog_cache').then((parsed) => {
          if (parsed && Array.isArray(parsed.items) && !this.items.length) {
            this.items = parsed.items;
          }
        }).catch((dbErr) => p2aLogError('GitHubRepo.idbLoad', dbErr));
      }
    } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
  },

  saveSettings(repoInput, branch, customUrl = '') {
    const parsed = this.parseRepoInput(repoInput, branch);
    this.repo = parsed.repo;
    this.branch = parsed.branch || 'main';
    this.subpath = parsed.subpath || '';
    this.customCatalogUrl = String(customUrl || parsed.customCatalogUrl || '').trim();
    try {
      localStorage.setItem('p2a_gh_repo', this.repo);
      localStorage.setItem('p2a_gh_branch', this.branch);
      localStorage.setItem('p2a_gh_subpath', this.subpath);
      localStorage.setItem('p2a_gh_catalog_url', this.customCatalogUrl);
    } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
    return parsed;
  },

  buildAssetUrl(relPath, useRawFallback = false) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    if (/^https?:\/\//i.test(clean)) return clean;
    if (this.customCatalogUrl && !this.repo) {
      const base = this.customCatalogUrl.replace(/\/[^/]+$/, '');
      return `${base}/${clean}`;
    }
    const encodedPath = clean.split('/').map(seg => encodeURIComponent(seg)).join('/');
    if (useRawFallback) {
      return `https://raw.githubusercontent.com/${this.repo}/${encodeURIComponent(this.branch)}/${encodedPath}`;
    }
    return `https://cdn.jsdelivr.net/gh/${this.repo}@${encodeURIComponent(this.branch)}/${encodedPath}`;
  },

  _pathsToItems(svgPaths) {
    let list = svgPaths;
    if (this.subpath) {
      const prefix = this.subpath.replace(/^\/+|\/+$/g, '') + '/';
      const filtered = svgPaths.filter(p => p.startsWith(prefix));
      if (filtered.length) list = filtered;
    }
    return list.map(p => ({
      p,
      t: p.replace(/\.svg$/i, '').replace(/[/_\-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([a-zA-Z])(\d)/g, '$1 $2').replace(/(\d)([a-zA-Z])/g, '$1 $2').toLowerCase()
    }));
  },

  async loadCatalog(force = false) {
    const key = this._currentKey();
    if (!force && this.items.length && this.loadedRepoKey === key) return this.items.length;
    if (!this.repo && !this.customCatalogUrl) {
      throw new Error('أدخل رابط مستودع GitHub أو اسم المستودع (username/repo) أولاً.');
    }
    if (this.repo && /^topics\//i.test(this.repo)) {
      throw new Error('هذا رابط تصنيف (GitHub Topic) وليس مستودعاً مباشراً — افتحه واختر مستودعاً مثل username/repo.');
    }
    if (this.repo && !/^[^/\s]+\/[^/\s]+$/.test(this.repo)) {
      throw new Error('صيغة المستودع غير صحيحة. مثال: balazser/undraw-svg-collection أو رابط GitHub كامل.');
    }

    let data = null, lastErr = null;

    // 1. Try catalog.json only if customCatalogUrl is explicitly provided (avoids noisy 404/timeout on standard GitHub repos)
    const catalogUrls = this.customCatalogUrl ? [this.customCatalogUrl] : [];

    for (const u of catalogUrls) {
      try {
        const res = await fetch(u, { cache: force ? 'reload' : 'default' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json && Array.isArray(json.items) && json.items.length) {
          data = json;
          break;
        }
      } catch (e) { lastErr = e; }
    }

    const branchesToTry = Array.from(new Set([this.branch || 'main', 'main', 'master']));

    // 2. Fallback: jsDelivr Data API (CORS-friendly, NO 60/hr GitHub API rate limit!)
    if ((!data || !Array.isArray(data.items) || !data.items.length) && this.repo) {
      for (const br of branchesToTry) {
        try {
          const jsdUrl = `https://data.jsdelivr.com/v1/package/gh/${this.repo}@${encodeURIComponent(br)}/flat`;
          const res = await fetch(jsdUrl);
          if (!res.ok) { lastErr = new Error(`jsDelivr HTTP ${res.status}`); continue; }
          const jsdData = await res.json();
          if (Array.isArray(jsdData?.files)) {
            const svgPaths = jsdData.files
              .map(f => String(f.name || '').replace(/^\/+/, ''))
              .filter(p => /\.svg$/i.test(p));
            if (svgPaths.length) {
              this.branch = br;
              try { localStorage.setItem('p2a_gh_branch', br); } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
              data = { items: this._pathsToItems(svgPaths) };
              break;
            } else {
              lastErr = new Error('لم يتم العثور على ملفات SVG داخل هذا المستودع');
            }
          }
        } catch (e) { lastErr = e; }
      }
    }

    // 3. Fallback: Direct GitHub REST API (auto-detects default_branch if needed)
    if ((!data || !Array.isArray(data.items) || !data.items.length) && this.repo) {
      try {
        const repoMetaRes = await fetch(`https://api.github.com/repos/${this.repo}`);
        if (repoMetaRes.ok) {
          const meta = await repoMetaRes.json();
          if (meta?.default_branch && !branchesToTry.includes(meta.default_branch)) {
            branchesToTry.unshift(meta.default_branch);
          }
        }
      } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }

      for (const br of branchesToTry) {
        try {
          const treeUrl = `https://api.github.com/repos/${this.repo}/git/trees/${encodeURIComponent(br)}?recursive=1`;
          const res = await fetch(treeUrl);
          if (!res.ok) {
            lastErr = new Error(res.status === 403 ? 'تجاوز حد طلبات GitHub API المؤقت (403)' : `GitHub API HTTP ${res.status}`);
            continue;
          }
          const treeData = await res.json();
          if (Array.isArray(treeData?.tree)) {
            this.branch = br;
            try { localStorage.setItem('p2a_gh_branch', br); } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
            const svgPaths = treeData.tree
              .filter(n => n.type === 'blob' && /\.svg$/i.test(n.path))
              .map(n => n.path);
            if (svgPaths.length) {
              data = { items: this._pathsToItems(svgPaths) };
              break;
            } else {
              lastErr = new Error('المستودع لا يحتوي على ملفات SVG');
            }
          }
        } catch (e) { lastErr = e; }
      }
    }

    if (!data || !Array.isArray(data.items) || !data.items.length) {
      throw new Error(`تعذر قراءة الرسومات من المستودع (${lastErr?.message || 'تأكد أن المستودع Public ويحتوي على ملفات SVG'})`);
    }
    this.items = data.items;
    this.loadedRepoKey = key;
    try {
      if (window.P2A_DB) {
        window.P2A_DB.set('p2a_gh_catalog_cache', { items: this.items.slice(0, 25000) });
      }
      localStorage.removeItem('p2a_gh_catalog_cache');
    } catch (e) { p2aLogError('GitHubRepo.saveCache', e); }
    return this.items.length;
  },

  _arToEnConcepts(text) {
    const map = [
      [/نجاح|فوز|احتفال|إنجاز|انجاز|تحقيق/, 'success celebration trophy win achieve'],
      [/فشل|خطأ|خسارة|عائق|مشكلة/, 'error warning bug problem fail'],
      [/فكرة|إبداع|ابداع|ابتكار|مصباح/, 'idea lightbulb creative brain think'],
      [/فريق|تعاون|شراكة|اجتماع|موظف/, 'team collaboration meeting group people'],
      [/عمل|مكتب|وظيفة|إنتاجية|انتاجية|مهام/, 'work office desk laptop productivity'],
      [/نمو|تطور|زيادة|ارباح|أرباح|تصاعد/, 'growth chart analytics upward arrow'],
      [/مال|استثمار|اقتصاد|ميزانية|بنك|ثروة/, 'money finance investment bank coin'],
      [/وقت|ساعة|جدول|خطة|تخطيط|عادة|عادات/, 'time clock schedule calendar planner'],
      [/تعلم|دراسة|كتاب|بحث|قراءة|علم|طالب/, 'learning education book study reading'],
      [/ذكاء|تقنية|برمجة|كمبيوتر|حاسوب|خوارزمية/, 'technology coding computer ai data'],
      [/توتر|قلق|ضغط|تعب|إرهاق|ارهاق/, 'stress worried tired overwhelmed'],
      [/صحة|طب|طبيب|مستشفى|قلب|علاج/, 'health doctor medical heart care'],
      [/أمان|امان|حماية|درع|خصوصية/, 'security shield protect safe lock'],
      [/هدف|تركيز|رؤية|مستقبل|طريق/, 'target goal focus roadmap journey'],
      [/تواصل|رسالة|بريد|حديث|حوار/, 'communication message chat talk mail'],
      [/منزل|بيت|عائلة|أسرة|اسرة/, 'home house family'],
      [/عالم|دولي|كوكب|سفر|إنترنت|انترنت/, 'world globe network connect travel'],
      [/مقارنة|توازن|خيار|قرار/, 'compare balance choice decision']
    ];
    const extra = [];
    for (const [re, en] of map) {
      if (re.test(text)) extra.push(en);
    }
    return extra.join(' ');
  },

  searchWithScores(query, limit = 6) {
    if (!this.items.length) return [];
    const rawQ = String(query || '').toLowerCase();
    const expanded = `${rawQ} ${this._arToEnConcepts(rawQ)}`;
    const stop = new Set(['the','and','for','with','that','this','from','into','your','have','will','are','was','were','been','they','them','their','what','when','where','which','how','why','who','can','just','not','but','more','about','than','then','also','only','very','each','every','all','one','two','three','in','on','to','of','is','it','as','at','by','or','an','be','if','we','he','she','من','في','على','إلى','الى','عن','مع','هذا','هذه','التي','الذي','كان','أن','ان','ثم','أو','كما','بين','كل','بعد','قبل','حتى','عند']);
    const tokens = expanded
      .replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3 && !stop.has(w));
    if (!tokens.length) return this.items.slice(0, limit).map(item => ({ item, score: 0 }));

    const _badTechWords = ['error', '404', '500', '403', 'bug', 'debug', 'crash', 'wireframe', 'maintenance', 'server-down', 'empty-state', 'glitch'];
    const _userAskedTech = _badTechWords.some(bw => rawQ.includes(bw));
    const scored = [];
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const hay = (it.t || it.p || '').toLowerCase();
      const hayWords = new Set(hay.replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ').split(/\s+/).filter(Boolean));
      let score = 0;
      for (let k = 0; k < tokens.length; k++) {
        const tok = tokens[k];
        if (hayWords.has(tok)) {
          score += (k === 0 ? 4.5 : 3.2);
        } else if (tok.length >= 4 && hay.includes(tok)) {
          score += (k === 0 ? 1.8 : 1.0);
        }
      }
      if (!_userAskedTech && _badTechWords.some(bw => hay.includes(bw))) {
        score -= 4.5;
      }
      if (score > 0) scored.push({ item: it, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit);
  },

  search(query, limit = 6) {
    return this.searchWithScores(query, limit).map(s => s.item);
  },

  async fetchSvg(relPath) {
    if (!relPath) return null;
    if (this.svgCache.has(relPath)) return this.svgCache.get(relPath);
    if (this.localFiles && this.localFiles.has(relPath)) {
      try {
        const text = await this.localFiles.get(relPath).text();
        if (text && /<svg[\s>]/i.test(text)) {
          this.svgCache.set(relPath, text);
          return text;
        }
      } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
      return null;
    }
    const urls = [this.buildAssetUrl(relPath, false), this.buildAssetUrl(relPath, true)];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const text = await res.text();
        if (text && /<svg[\s>]/i.test(text)) {
          this.svgCache.set(relPath, text);
          return text;
        }
      } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
    }
    return null;
  },

  async applyToScene(sc, relPath) {
    const svg = await this.fetchSvg(relPath);
    if (!svg) return false;
    sc.aiSvgMarkup = svg;
    const _svgT = new Set(['hero_visual', 'visual_bullets', 'stat_with_visual', 'wrong_belief_cross']);
    if (!_svgT.has(sc.aiLayoutTemplate)) sc.aiLayoutTemplate = 'hero_visual';
    sc.repoSvgPath = relPath;
    sc.v3Plan = ArtDirectorV3.buildScenePlan(sc, sc.i || 0, state.wbScenes.length || 1, '', WB.W || 1280, WB.H || 720);
    return true;
  },

  loadLocalFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => /\.svg$/i.test(f.name));
    if (!files.length) return Promise.resolve(0);
    this.svgCache.clear();
    if (!this.localFiles) this.localFiles = new Map();
    this.localFiles.clear();
    const items = [];
    for (const f of files) {
      const rel = f.webkitRelativePath || f.name;
      this.localFiles.set(rel, f);
      items.push({
        p: rel,
        t: rel
          .replace(/\.svg$/i, '')
          .replace(/[/\_\-]+/g, ' ')
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/([a-zA-Z])(\d)/g, '$1 $2')
          .replace(/(\d)([a-zA-Z])/g, '$1 $2')
          .toLowerCase()
      });
    }
    this.items = items;
    this.loadedRepoKey = 'local-folder';
    return Promise.resolve(items.length);
  },

  async applyToAllScenes(onProgress) {
    if (this.loadedRepoKey !== 'local-folder' && (!this.items.length || this.loadedRepoKey !== this._currentKey())) {
      await this.loadCatalog(true);
    }
    let ok = 0;
    const usedPaths = new Set();
    for (let i = 0; i < state.wbScenes.length; i++) {
      const sc = state.wbScenes[i];
      if (onProgress) onProgress(i + 1, state.wbScenes.length);
      const q = (sc.aiSearchQueries && sc.aiSearchQueries.join(' ')) || sc.visualPrompt || sc.bullets?.join(' ') || sc.text || '';
      const matches = this.search(q, 10);
      sc.repoMatches = matches;
      if (matches.length) {
        const chosen = matches.find(m => !usedPaths.has(m.p)) || matches[0];
        usedPaths.add(chosen.p);
        if (await this.applyToScene(sc, chosen.p)) ok++;
      }
    }
    return ok;
  }
};
GitHubSceneRepo.initFromStorage();

// ---------- 7. SketchTracerEngine (AI / Uploaded Sketch Image -> Hand-Drawn Vector Strokes) ----------
const SketchTracerEngine = {
  traceImageToStrokes(img, maxW = 240, maxH = 160) {
    const c = document.createElement('canvas');
    const ratio = Math.min(maxW / (img.naturalWidth || img.width || maxW), maxH / (img.naturalHeight || img.height || maxH));
    const w = Math.max(40, Math.round((img.naturalWidth || img.width || maxW) * ratio));
    const h = Math.max(40, Math.round((img.naturalHeight || img.height || maxH) * ratio));
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    // Binarize dark ink pixels
    const ink = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (a > 80 && lum < 175) ink[i] = 1;
    }

    // Extract 8-connected contour chains
    const visited = new Uint8Array(w * h);
    const strokes = [];
    const dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (!ink[idx] || visited[idx]) continue;
        const pts = [];
        let cx = x, cy = y;
        while (pts.length < 450) {
          const ci = cy * w + cx;
          visited[ci] = 1;
          pts.push({ x: cx / w, y: cy / h });
          let found = false;
          for (let d = 0; d < 8; d++) {
            const nx = cx + dirs[d][0], ny = cy + dirs[d][1];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              const ni = ny * w + nx;
              if (ink[ni] && !visited[ni]) { cx = nx; cy = ny; found = true; break; }
            }
          }
          if (!found) break;
        }
        if (pts.length >= 6) {
          // Downsample slightly for smooth fast marker strokes
          const simp = [];
          for (let k = 0; k < pts.length; k += 2) simp.push(pts[k]);
          if (simp[simp.length - 1] !== pts[pts.length - 1]) simp.push(pts[pts.length - 1]);
          strokes.push(simp);
        }
      }
    }
    // Sort longest structural strokes first, cap at 140 strokes for crisp 60fps
    strokes.sort((a, b) => b.length - a.length);
    return strokes.slice(0, 140);
  },

  drawTracedSketch(ctx, sc, box, progress, inkColor) {
    const strokes = sc.tracedStrokes;
    if (!strokes || !strokes.length) return null;
    const total = strokes.length;
    let tip = null;

    if (sc.tracedImage && progress > 0.72) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.82, ((progress - 0.72) / 0.28) * 0.82);
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(sc.tracedImage, box.x, box.y, box.w, box.h);
      ctx.restore();
    }

    strokes.forEach((st, idx) => {
      const s0 = (idx / total) * 0.88;
      const s1 = ((idx + 1.4) / total) * 0.94;
      const lp = Math.max(0, Math.min(1, (progress - s0) / Math.max(0.04, s1 - s0)));
      if (lp <= 0) return;
      const scaled = st.map(pt => ({ x: box.x + pt.x * box.w, y: box.y + pt.y * box.h }));
      ctx.save();
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const tp = WB3_strokePolyWithAngle(ctx, scaled, lp, { sketch: false });
      if (lp > 0 && lp < 1 && tp) tip = tp;
      else if (lp >= 1 && !tip && tp) tip = tp;
      ctx.restore();
    });
    return tip;
  },

  async generateAiSketchForScene(sc) {
    const desc = (sc.visualPrompt || sc.narrationBeat || sc.text || '').slice(0, 200);
    const prompt = encodeURIComponent(`clean black ink hand-drawn whiteboard sketch illustration on pure solid white background, minimalist educational RSA Animate style, no text, no letters, no watermark: ${desc}`);
    const url = `https://image.pollinations.ai/prompt/${prompt}?width=768&height=512&nologo=true&seed=${sc.seed || 42}`;
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(false), 18000);
      img.onload = () => {
        clearTimeout(timer);
        try {
          sc.tracedImage = img;
          sc.tracedStrokes = this.traceImageToStrokes(img);
          resolve(sc.tracedStrokes.length > 0);
        } catch (e) { resolve(false); }
      };
      img.onerror = () => { clearTimeout(timer); resolve(false); };
      img.src = url;
    });
  }
};

function WB3_sanityCheckElement(elItem, W, H) {
  if (!elItem || typeof elItem !== 'object') return;
  if (typeof elItem.x === 'number' && !Number.isFinite(elItem.x)) elItem.x = W * 0.1;
  if (typeof elItem.y === 'number' && !Number.isFinite(elItem.y)) elItem.y = H * 0.2;
  if (typeof elItem.w === 'number' && elItem.w > W - 24) elItem.w = W - 24;
  if (typeof elItem.h === 'number' && elItem.h > H - 24) elItem.h = H - 24;
  if (typeof elItem.x === 'number' && typeof elItem.w === 'number') {
    if (elItem.x < 12) elItem.x = 12;
    if (elItem.x + elItem.w > W - 12) elItem.x = Math.max(12, W - 12 - elItem.w);
  }
}

function WB3_drawPlanElements(ctx, plan, scene, t, W, H, ink, textInk, accent, thS, isPreview = false) {
  let liveTip = null;
  const setTip = (tp) => { if (tp && tp.drawing) liveTip = tp; else if (tp && !liveTip) liveTip = tp; };
  plan.elements.forEach((elItem, idx) => {
    WB3_sanityCheckElement(elItem, W, H);
    const s0 = isPreview ? 0 : Math.max(0, Math.min(0.95, Number(elItem.start) || 0));
    const s1 = isPreview ? 0.01 : Math.max(s0 + 0.05, Math.min(1, Number(elItem.end) || 1));
    const p = isPreview ? 1 : wbClamp((t - s0) / (s1 - s0));
    if (p <= 0) return;
    if (!isPreview && typeof SFX !== 'undefined' && state.wbSfx !== false) {
      const _cueKey = `${scene.i ?? 0}_${elItem.id || idx}`;
      if (elItem.kind === 'big_stat' || elItem.kind === 'hero_quote' || elItem.kind === 'highlight_question' || elItem.kind === 'red_cross_overlay' || elItem.kind === 'book_quote') {
        if (SFX.chime) SFX.chime(_cueKey);
      } else if (['step_card', 'bullet_row', 'compare_card', 'cycle_node', 'timeline_node', 'pyramid_tier', 'wheel_diagram', 'cause_effect_col', 'myth_fact_card', 'matrix_quad', 'funnel_tier', 'balance_scale_viz', 'venn_viz', 'equation_viz', 'bridge_viz', 'domino_viz', 'crossroads_viz', 'iceberg_viz', 'battery_viz', 'habit_grid_viz', 'stairs_viz', 'traffic_viz', 'dialogue_viz', 'radar_viz', 'hourglass_viz'].includes(elItem.kind)) {
        if (SFX.pop) SFX.pop(_cueKey, 0.92 + (idx % 4) * 0.09);
      }
    }

    const itemColor = elItem.color || accent;
    const unifiedStyleMode = (typeof state !== 'undefined' && state.wbUnifiedVisualStyle) ? state.wbUnifiedVisualStyle : 'auto';
    const allowMixedIcon = unifiedStyleMode === 'mixed' ? elItem.iconName : null;
    if (elItem.kind === 'ai_svg') {
      setTip(IllustrationEngineV3.drawAiSvg(ctx, elItem.svgMarkup, { x: elItem.x, y: elItem.y, w: elItem.w, h: elItem.h }, p, ink, itemColor));
    } else if (elItem.kind === 'illustration' || elItem.kind === 'character') {
      const box = { x: elItem.x, y: elItem.y, w: elItem.w, h: elItem.h - (elItem.label ? 46 : 0) };
      if (idx === 0 || elItem.id === 'hero' || elItem.id === 'env_main') {
        if (scene.tracedStrokes && scene.tracedStrokes.length) {
          setTip(SketchTracerEngine.drawTracedSketch(ctx, scene, box, p, ink));
        } else {
          setTip(IllustrationEngineV3.drawProcedural(ctx, elItem.shape || 'lightbulb_idea', box, p, ink, itemColor, (scene.seed || 1) + idx, allowMixedIcon, false));
        }
      } else {
        setTip(IllustrationEngineV3.drawProcedural(ctx, elItem.shape || 'lightbulb_idea', box, p, ink, itemColor, (scene.seed || 1) + idx, allowMixedIcon, false));
      }
      if (elItem.label && p > 0.55) {
        setTip(WB3_drawLabelText(ctx, elItem.label, elItem.x + elItem.w / 2, elItem.y + elItem.h - 18, elItem.w, 36, textInk, isPreview ? 1 : wbClamp((p - 0.55) / 0.45)));
      }
    } else if (elItem.kind === 'chart') {
      setTip(IllustrationEngineV3.drawProcedural(ctx, elItem.shape || 'bar_chart', { x: elItem.x, y: elItem.y, w: elItem.w, h: elItem.h }, p, ink, itemColor, (scene.seed || 1) + idx, null, false));
    } else if (elItem.kind === 'node') {
      const rPts = [
        { x: elItem.x + 8, y: elItem.y + 2 }, { x: elItem.x + elItem.w - 8, y: elItem.y - 1 },
        { x: elItem.x + elItem.w + 1, y: elItem.y + elItem.h - 8 }, { x: elItem.x + 6, y: elItem.y + elItem.h + 1 },
        { x: elItem.x - 1, y: elItem.y + 8 }, { x: elItem.x + 8, y: elItem.y + 2 }
      ];
      ctx.save();
      ctx.fillStyle = thS.dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,252,245,0.85)';
      ctx.globalAlpha = Math.min(1, p * 2);
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 10); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = itemColor; ctx.lineWidth = 3; ctx.lineCap = 'round';
      setTip(WB3_strokePolyWithAngle(ctx, rPts, isPreview ? 1 : wbClamp(p / 0.55)));
      ctx.restore();
      if (elItem.label && p > 0.45) {
        setTip(WB3_drawLabelText(ctx, elItem.label, elItem.x + elItem.w / 2, elItem.y + elItem.h / 2, elItem.w - 16, 36, textInk, isPreview ? 1 : wbClamp((p - 0.45) / 0.55)));
      }
    } else if (elItem.kind === 'badge') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 1.4);
      ctx.fillStyle = itemColor;
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w * p, elItem.h, 12); ctx.fill();
      if (p > 0.35 && elItem.label) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 24px "Patrick Hand", "Cairo", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(elItem.label, elItem.x + elItem.w / 2, elItem.y + elItem.h / 2, elItem.w - 14);
      }
      ctx.restore();
    } else if (elItem.kind === 'cycle_node') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 22);
      ctx.fill();
      ctx.stroke();
      // Small numbered circle badge on top center edge
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.arc(elItem.x + elItem.w / 2, elItem.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 18px "Inter", sans-serif';
      ctx.direction = 'ltr';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.stepNum || '1'), elItem.x + elItem.w / 2, elItem.y);
      const _ct = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '700 24px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, _ct, 'center');
      ctx.fillStyle = textInk;
      const _cl = WB3_TextEngine.wrap(ctx, _ct, elItem.w - 28, ctx.font, 2);
      const _cy0 = elItem.y + elItem.h / 2 + 6 - ((_cl.length - 1) * 28) / 2;
      _cl.forEach((ln, li) => ctx.fillText(ln, elItem.x + elItem.w / 2, _cy0 + li * 28));
      ctx.restore();
    } else if (elItem.kind === 'timeline_node') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Vertical connector stem to axis
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(elItem.cx, elItem.axisY);
      ctx.lineTo(elItem.cx, elItem.above ? (elItem.y + elItem.h) : elItem.y);
      ctx.stroke();
      // Milestone dot on axis
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.arc(elItem.cx, elItem.axisY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.font = '800 18px "Inter", sans-serif';
      ctx.direction = 'ltr';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.stepNum || '1'), elItem.cx, elItem.axisY);
      // Milestone card
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 16);
      ctx.fill();
      ctx.stroke();
      const _tt = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '700 23px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, _tt, 'center');
      ctx.fillStyle = textInk;
      const _tl = WB3_TextEngine.wrap(ctx, _tt, elItem.w - 26, ctx.font, 3);
      const _ty0 = elItem.y + elItem.h / 2 - ((_tl.length - 1) * 28) / 2;
      _tl.forEach((ln, li) => ctx.fillText(ln, elItem.x + elItem.w / 2, _ty0 + li * 28));
      ctx.restore();
    } else if (elItem.kind === 'pyramid_tier') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const inset = elItem.isTop ? elItem.w * 0.24 : 34;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      if (elItem.isTop) {
        ctx.moveTo(elItem.x + elItem.w / 2, elItem.y);
        ctx.lineTo(elItem.x + elItem.w, elItem.y + elItem.h);
        ctx.lineTo(elItem.x, elItem.y + elItem.h);
        ctx.closePath();
      } else {
        ctx.moveTo(elItem.x + inset, elItem.y);
        ctx.lineTo(elItem.x + elItem.w - inset, elItem.y);
        ctx.lineTo(elItem.x + elItem.w, elItem.y + elItem.h);
        ctx.lineTo(elItem.x, elItem.y + elItem.h);
        ctx.closePath();
      }
      ctx.fill();
      const _pt = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = elItem.isTop ? '800 23px "Cairo", "Inter", sans-serif' : '800 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, _pt, 'center');
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      const _pl = WB3_TextEngine.wrap(ctx, _pt, elItem.w - inset * 2 - 20, ctx.font, 2);
      const _py0 = elItem.y + (elItem.isTop ? elItem.h * 0.64 : elItem.h / 2) - ((_pl.length - 1) * 30) / 2;
      _pl.forEach((ln, li) => ctx.fillText(ln, elItem.x + elItem.w / 2, _py0 + li * 30));
      ctx.restore();
    } else if (elItem.kind === 'wheel_diagram') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.25);
      const slices = elItem.slices || [];
      const n = Math.max(4, slices.length);
      const cx = elItem.cx, cy = elItem.cy, r = elItem.r;
      const wedgeColors = ['#CCFBF1', '#FEF3C7', '#E0E7FF', '#FCE7F3', '#DCFCE7', '#FFE4E6'];
      const drawCount = isPreview ? n : Math.ceil(n * wbClamp(p / 0.9));
      ctx.save();
      ctx.globalAlpha = alpha;
      // Subtle outer cream halo ring like editorial sketchbooks
      ctx.beginPath(); ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'; ctx.fill();
      for (let k = 0; k < n; k++) {
        const a0 = -Math.PI / 2 + (k * Math.PI * 2) / n;
        const a1 = -Math.PI / 2 + ((k + 1) * Math.PI * 2) / n;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = k < drawCount ? wedgeColors[k % wedgeColors.length] : 'rgba(241, 245, 249, 0.5)';
        ctx.fill();
        ctx.strokeStyle = '#0F4C5C';
        ctx.lineWidth = 3;
        ctx.stroke();
        if (k < drawCount) {
          const mid = (a0 + a1) / 2;
          const tx = cx + Math.cos(mid) * (r * 0.62);
          const ty = cy + Math.sin(mid) * (r * 0.62);
          const lbl = WB3_TextEngine.clean(slices[k]);
          ctx.font = '800 22px "Cairo", "Inter", sans-serif';
          WB3_TextEngine.applyDirection(ctx, lbl, 'center');
          ctx.fillStyle = '#0F172A';
          ctx.textBaseline = 'middle';
          const lines = WB3_TextEngine.wrap(ctx, lbl, r * 0.58, ctx.font, 2);
          lines.forEach((ln, li) => ctx.fillText(ln, tx, ty + (li - (lines.length - 1) / 2) * 26));
        }
      }
      // Crisp outer rim & center pin
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#0F4C5C'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#0F4C5C'; ctx.fill();
      ctx.restore();
    } else if (elItem.kind === 'cause_effect_col') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const halfH = (elItem.h - 68) / 2;
      const cx = elItem.x + elItem.w / 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      // Top Cause card (soft muted tint)
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, halfH, 18); ctx.fill(); ctx.stroke();
      const ct = WB3_TextEngine.clean(elItem.cause || '');
      ctx.font = '700 26px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, ct, 'center');
      ctx.fillStyle = '#1E293B'; ctx.textBaseline = 'middle';
      const cLines = WB3_TextEngine.wrap(ctx, ct, elItem.w - 30, ctx.font, 2);
      cLines.forEach((ln, li) => ctx.fillText(ln, cx, elItem.y + halfH / 2 + (li - (cLines.length - 1) / 2) * 32));
      // Bold downward arrow between cause & effect
      const ay1 = elItem.y + halfH + 10, ay2 = elItem.y + halfH + 56;
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.moveTo(cx - 10, ay1); ctx.lineTo(cx + 10, ay1);
      ctx.lineTo(cx + 10, ay2 - 18); ctx.lineTo(cx + 22, ay2 - 18);
      ctx.lineTo(cx, ay2);
      ctx.lineTo(cx - 22, ay2 - 18); ctx.lineTo(cx - 10, ay2 - 18);
      ctx.closePath(); ctx.fill();
      // Bottom Effect card (accent tint)
      const ey = elItem.y + halfH + 68;
      ctx.fillStyle = 'rgba(79, 70, 229, 0.08)';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.roundRect(elItem.x, ey, elItem.w, halfH, 18); ctx.fill(); ctx.stroke();
      const et = WB3_TextEngine.clean(elItem.effect || '');
      ctx.font = '800 27px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, et, 'center');
      ctx.fillStyle = itemColor; ctx.textBaseline = 'middle';
      const eLines = WB3_TextEngine.wrap(ctx, et, elItem.w - 30, ctx.font, 2);
      eLines.forEach((ln, li) => ctx.fillText(ln, cx, ey + halfH / 2 + (li - (eLines.length - 1) / 2) * 33));
      ctx.restore();
    } else if (elItem.kind === 'myth_fact_card') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const isFact = !!elItem.isFact;
      const col = isFact ? '#059669' : '#DC2626';
      const bg = isFact ? 'rgba(5, 150, 105, 0.07)' : 'rgba(220, 38, 38, 0.06)';
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = bg; ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 22); ctx.fill(); ctx.stroke();
      // Top pill header with symbol
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(elItem.x + 24, elItem.y + 24, elItem.w - 48, 56, 14); ctx.fill();
      ctx.font = '800 28px "Cairo", "Inter", sans-serif';
      ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle';
      const badgeStr = `${isFact ? '✓' : '✕'}  ${WB3_TextEngine.clean(elItem.badge || '')}`;
      WB3_TextEngine.applyDirection(ctx, elItem.badge || '', 'center');
      ctx.fillText(badgeStr, elItem.x + elItem.w / 2, elItem.y + 52);
      // Body text
      const body = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '700 30px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, body, 'center');
      ctx.fillStyle = textInk; ctx.textBaseline = 'middle';
      const lines = WB3_TextEngine.wrap(ctx, body, elItem.w - 56, ctx.font, 4);
      const topY = elItem.y + 104 + (elItem.h - 128 - (lines.length - 1) * 44) / 2;
      lines.forEach((ln, li) => ctx.fillText(ln, elItem.x + elItem.w / 2, topY + li * 44));
      ctx.restore();
    } else if (elItem.kind === 'red_cross_overlay' || elItem.kind === 'book_quote') {
      // Bold dramatic semi-transparent red X stamp (Sha5bata signature!)
      ctx.save();
      ctx.strokeStyle = itemColor || '#DC2626';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.78;
      const p1 = isPreview ? 1 : wbClamp(p / 0.5);
      const p2 = isPreview ? 1 : wbClamp((p - 0.5) / 0.5);
      if (p1 > 0) {
        ctx.beginPath();
        ctx.moveTo(elItem.x, elItem.y);
        ctx.lineTo(elItem.x + elItem.w * p1, elItem.y + elItem.h * p1);
        ctx.stroke();
      }
      if (p2 > 0) {
        ctx.beginPath();
        ctx.moveTo(elItem.x + elItem.w, elItem.y);
        ctx.lineTo(elItem.x + elItem.w * (1 - p2), elItem.y + elItem.h * p2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (elItem.kind === 'highlight_question') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Optional crisp graph-paper grid backdrop (Sha5bata signature!)
      if (elItem.gridBg) {
        ctx.fillStyle = '#FCFBF7';
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 24); ctx.fill(); ctx.stroke();
        ctx.save();
        ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 24); ctx.clip();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        const step = 36;
        for (let gx = elItem.x; gx <= elItem.x + elItem.w; gx += step) {
          ctx.beginPath(); ctx.moveTo(gx, elItem.y); ctx.lineTo(gx, elItem.y + elItem.h); ctx.stroke();
        }
        for (let gy = elItem.y; gy <= elItem.y + elItem.h; gy += step) {
          ctx.beginPath(); ctx.moveTo(elItem.x, gy); ctx.lineTo(elItem.x + elItem.w, gy); ctx.stroke();
        }
        ctx.restore();
      }
      const qTxt = WB3_TextEngine.clean(elItem.text || '');
      const hiWord = WB3_TextEngine.clean(elItem.highlight || '');
      const ar = WB3_TextEngine.isArabic(qTxt);
      ctx.font = '800 54px "Cairo", "Patrick Hand", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, qTxt, 'center');
      ctx.textBaseline = 'middle';
      const lines = WB3_TextEngine.wrap(ctx, qTxt, elItem.w - 64, ctx.font, 3);
      const lh = 72;
      const startY = elItem.y + elItem.h / 2 - ((lines.length - 1) * lh) / 2;
      // v17: Soft kinetic highlighter sweep behind focal question line
      if (lines.length && p > 0.32) {
        const _hlP = isPreview ? 1 : wbClamp((p - 0.32) / 0.45);
        const _hlW = Math.min(elItem.w - 80, ctx.measureText(lines[0]).width + 36);
        WB3_drawHighlighterSweep(ctx, elItem.x + elItem.w / 2 - _hlW / 2, startY - 28, _hlW, 56, itemColor || '#F59E0B', _hlP);
      }
      lines.forEach((ln, li) => {
        const y = startY + li * lh;
        if (hiWord && ln.toLowerCase().includes(hiWord.toLowerCase())) {
          // Draw inline word-by-word highlight cleanly in accent color
          const words = ln.split(' ');
          const totalW = ctx.measureText(ln).width;
          let curX = ar ? (elItem.x + elItem.w / 2 + totalW / 2) : (elItem.x + elItem.w / 2 - totalW / 2);
          ctx.textAlign = ar ? 'right' : 'left';
          words.forEach((w, wi) => {
            const chunk = w + (wi < words.length - 1 ? ' ' : '');
            const isHi = hiWord.toLowerCase().split(/\s+/).some(hw => hw && w.toLowerCase().includes(hw));
            ctx.fillStyle = isHi ? (itemColor || '#E11D48') : textInk;
            ctx.fillText(chunk, curX, y);
            const cw = ctx.measureText(chunk).width;
            curX += ar ? -cw : cw;
          });
          ctx.textAlign = 'center';
        } else {
          ctx.fillStyle = textInk;
          ctx.fillText(ln, elItem.x + elItem.w / 2, y);
        }
      });
      ctx.restore();
    } else if (elItem.kind === 'matrix_quad') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = itemColor; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 18); ctx.fill(); ctx.stroke();
      // Top corner badge
      ctx.fillStyle = itemColor;
      ctx.beginPath(); ctx.arc(elItem.x + 34, elItem.y + 34, 18, 0, Math.PI * 2); ctx.fill();
      ctx.font = '800 18px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(elItem.stepNum || '1'), elItem.x + 34, elItem.y + 34);
      const txt = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '700 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, txt, 'center'); ctx.fillStyle = textInk;
      const lines = WB3_TextEngine.wrap(ctx, txt, elItem.w - 44, ctx.font, 3);
      lines.forEach((ln, li) => ctx.fillText(ln, elItem.x + elItem.w / 2, elItem.y + elItem.h / 2 + 10 + (li - (lines.length - 1) / 2) * 36));
      ctx.restore();
    } else if (elItem.kind === 'funnel_tier') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.cx, wt = elItem.wTop / 2, wb = elItem.wBot / 2;
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.moveTo(cx - wt, elItem.y); ctx.lineTo(cx + wt, elItem.y);
      ctx.lineTo(cx + wb, elItem.y + elItem.h); ctx.lineTo(cx - wb, elItem.y + elItem.h);
      ctx.closePath(); ctx.fill();
      const txt = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '800 26px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, txt, 'center'); ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, cx, elItem.y + elItem.h / 2, Math.max(120, elItem.wBot - 24));
      ctx.restore();
    } else if (elItem.kind === 'book_quote') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.x + elItem.w / 2;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FCFBF7'; ctx.strokeStyle = itemColor; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 24); ctx.fill(); ctx.stroke();
      // Left accent spine bar
      ctx.fillStyle = itemColor;
      ctx.beginPath(); ctx.roundRect(elItem.x + 18, elItem.y + 32, 10, elItem.h - 64, 5); ctx.fill();
      const q = WB3_TextEngine.clean(elItem.text || '');
      ctx.font = '800 42px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, q, 'center'); ctx.fillStyle = textInk; ctx.textBaseline = 'middle';
      const lines = WB3_TextEngine.wrap(ctx, `“${q}”`, elItem.w - 110, ctx.font, 4);
      const topY = elItem.y + elItem.h * 0.42 - ((lines.length - 1) * 56) / 2;
      lines.forEach((ln, li) => ctx.fillText(ln, cx, topY + li * 56));
      if (elItem.author) {
        const pillW = Math.min(elItem.w * 0.62, Math.max(220, elItem.author.length * 16 + 64));
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(cx - pillW / 2, elItem.y + elItem.h - 86, pillW, 50, 999); ctx.fill();
        ctx.font = '700 24px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, elItem.author, 'center'); ctx.fillStyle = '#FFFFFF';
        ctx.fillText(elItem.author, cx, elItem.y + elItem.h - 61);
      }
      ctx.restore();
    } else if (elItem.kind === 'balance_scale_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.x + elItem.w / 2;
      const baseY = elItem.y + elItem.h - 24;
      const pivotY = elItem.y + 92;
      const beamHalf = elItem.w * 0.36;
      const tilt = (isPreview ? 1 : wbClamp(p / 0.85)) * -10;
      ctx.save(); ctx.globalAlpha = alpha;
      // Stand & triangle fulcrum
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.moveTo(cx - 56, baseY); ctx.lineTo(cx + 56, baseY); ctx.lineTo(cx, pivotY); ctx.closePath(); ctx.fill();
      // Beam
      ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - beamHalf, pivotY - tilt); ctx.lineTo(cx + beamHalf, pivotY + tilt); ctx.stroke();
      ctx.fillStyle = itemColor; ctx.beginPath(); ctx.arc(cx, pivotY, 13, 0, Math.PI * 2); ctx.fill();
      // Left & right pan cards
      const drawPan = (px, py, title, body, col) => {
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 48); ctx.stroke();
        const pw = 290, ph = 180;
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(px - pw / 2, py + 48, pw, ph, 18); ctx.fill(); ctx.stroke();
        ctx.font = '800 26px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, title, 'center'); ctx.fillStyle = col; ctx.textBaseline = 'middle';
        ctx.fillText(title, px, py + 92, pw - 26);
        ctx.font = '600 22px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, body, 'center'); ctx.fillStyle = textInk;
        const lines = WB3_TextEngine.wrap(ctx, body, pw - 32, ctx.font, 3);
        lines.forEach((ln, li) => ctx.fillText(ln, px, py + 150 + (li - (lines.length - 1) / 2) * 28));
      };
      drawPan(cx - beamHalf, pivotY - tilt, elItem.lTitle, elItem.lText, '#64748B');
      drawPan(cx + beamHalf, pivotY + tilt, elItem.rTitle, elItem.rText, itemColor);
      ctx.restore();
    } else if (elItem.kind === 'venn_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.x + elItem.w / 2, cy = elItem.y + elItem.h / 2;
      const r = Math.min(200, elItem.h * 0.45);
      const off = r * 0.62;
      ctx.save(); ctx.globalAlpha = alpha;
      // Circle A
      ctx.fillStyle = 'rgba(79, 70, 229, 0.16)'; ctx.strokeStyle = '#4F46E5'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx - off, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Circle B
      ctx.fillStyle = 'rgba(14, 165, 233, 0.16)'; ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx + off, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.textBaseline = 'middle';
      ctx.font = '800 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.lTitle, 'center'); ctx.fillStyle = '#3730A3';
      ctx.fillText(elItem.lTitle, cx - off - r * 0.34, cy, r * 0.9);
      WB3_TextEngine.applyDirection(ctx, elItem.rTitle, 'center'); ctx.fillStyle = '#0369A1';
      ctx.fillText(elItem.rTitle, cx + off + r * 0.34, cy, r * 0.9);
      ctx.font = '800 26px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.center, 'center'); ctx.fillStyle = '#0F172A';
      const cl = WB3_TextEngine.wrap(ctx, elItem.center, r * 0.68, ctx.font, 2);
      cl.forEach((ln, li) => ctx.fillText(ln, cx, cy + (li - (cl.length - 1) / 2) * 30));
      ctx.restore();
    } else if (elItem.kind === 'equation_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const terms = elItem.terms || ['A', 'B', 'C'];
      const bw = 276, bh = 160, symW = 68;
      const totalW = bw * 3 + symW * 2;
      const startX = elItem.x + (elItem.w - totalW) / 2;
      const cy = elItem.y + elItem.h / 2;
      const cols = ['#4F46E5', '#0EA5E9', '#059669'];
      ctx.save(); ctx.globalAlpha = alpha;
      terms.forEach((tm, k) => {
        const bx = startX + k * (bw + symW);
        ctx.fillStyle = k === 2 ? 'rgba(5, 150, 105, 0.12)' : '#FFFFFF';
        ctx.strokeStyle = cols[k]; ctx.lineWidth = k === 2 ? 4 : 3;
        ctx.beginPath(); ctx.roundRect(bx, cy - bh / 2, bw, bh, 22); ctx.fill(); ctx.stroke();
        ctx.font = '800 28px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, tm, 'center'); ctx.fillStyle = k === 2 ? '#065F46' : textInk;
        ctx.textBaseline = 'middle';
        const ls = WB3_TextEngine.wrap(ctx, tm, bw - 28, ctx.font, 2);
        ls.forEach((ln, li) => ctx.fillText(ln, bx + bw / 2, cy + (li - (ls.length - 1) / 2) * 34));
        if (k < 2) {
          ctx.font = '800 54px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#334155';
          ctx.fillText(k === 0 ? '+' : '=', bx + bw + symW / 2, cy);
        }
      });
      ctx.restore();
    } else if (elItem.kind === 'bridge_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const yTop = elItem.y + 115, cliffH = elItem.h - 115;
      const cliffW = 220;
      const lx = elItem.x, rx = elItem.x + elItem.w - cliffW;
      ctx.save(); ctx.globalAlpha = alpha;
      // Left & Right ledges
      ctx.fillStyle = '#E2E8F0'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(lx, yTop, cliffW, cliffH, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(5, 150, 105, 0.14)'; ctx.strokeStyle = '#059669';
      ctx.beginPath(); ctx.roundRect(rx, yTop, cliffW, cliffH, 14); ctx.fill(); ctx.stroke();
      ctx.textBaseline = 'middle'; ctx.font = '800 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.lTitle, 'center'); ctx.fillStyle = '#1E293B';
      ctx.fillText(elItem.lTitle, lx + cliffW / 2, yTop + 56, cliffW - 24);
      WB3_TextEngine.applyDirection(ctx, elItem.rTitle, 'center'); ctx.fillStyle = '#065F46';
      ctx.fillText(elItem.rTitle, rx + cliffW / 2, yTop + 56, cliffW - 24);
      // Bridge planks across gap
      const planks = elItem.planks || [];
      const gapStart = lx + cliffW + 14, gapW = rx - gapStart - 14;
      const pw = (gapW - (planks.length - 1) * 12) / Math.max(1, planks.length);
      planks.forEach((pl, k) => {
        const px = gapStart + k * (pw + 12);
        const py = yTop - 6 - Math.sin(((k + 0.5) / planks.length) * Math.PI) * 32;
        ctx.fillStyle = itemColor;
        ctx.beginPath(); ctx.roundRect(px, py, pw, 52, 10); ctx.fill();
        ctx.font = '700 21px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, pl, 'center'); ctx.fillStyle = '#FFFFFF';
        ctx.fillText(pl, px + pw / 2, py + 26, pw - 14);
      });
      ctx.restore();
    } else if (elItem.kind === 'domino_viz') {
      const tiles = elItem.tiles || [];
      const n = Math.max(3, tiles.length);
      const spacing = elItem.w / n;
      const tw = 66, th = 196;
      const baseY = elItem.y + elItem.h - 46;
      const fallProg = isPreview ? 1 : wbClamp(p / 0.9);
      ctx.save();
      // Ground line
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(elItem.x, baseY); ctx.lineTo(elItem.x + elItem.w, baseY); ctx.stroke();
      tiles.forEach((tl, k) => {
        const cx = elItem.x + spacing * (k + 0.5);
        const localP = wbClamp((fallProg - k * (0.6 / n)) / 0.35);
        const ang = localP * (k < n - 1 ? 0.34 : 0.16);
        ctx.save();
        ctx.translate(cx, baseY);
        ctx.rotate(ang);
        ctx.fillStyle = k === n - 1 ? '#059669' : (k % 2 === 0 ? itemColor : '#1E293B');
        ctx.beginPath(); ctx.roundRect(-tw / 2, -th, tw, th, 10); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, -th + 24, 7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // Clean label below ground line
        ctx.font = '700 21px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, tl, 'center'); ctx.fillStyle = textInk; ctx.textBaseline = 'middle';
        ctx.fillText(tl, cx, baseY + 26, spacing - 14);
      });
      ctx.restore();
    } else if (elItem.kind === 'crossroads_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.x + elItem.w / 2;
      const startY = elItem.y + elItem.h - 46;
      const forkY = elItem.y + elItem.h * 0.52;
      ctx.save(); ctx.globalAlpha = alpha;
      // Fork paths (curved branches)
      ctx.strokeStyle = '#64748B'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, startY); ctx.lineTo(cx, forkY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, forkY); ctx.quadraticCurveTo(cx - 120, forkY - 40, elItem.x + 210, elItem.y + 150); ctx.stroke();
      ctx.strokeStyle = '#059669';
      ctx.beginPath(); ctx.moveTo(cx, forkY); ctx.quadraticCurveTo(cx + 120, forkY - 40, elItem.x + elItem.w - 210, elItem.y + 150); ctx.stroke();
      // Start pill
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.roundRect(cx - 140, startY - 30, 280, 56, 999); ctx.fill();
      ctx.font = '800 24px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.startLbl, 'center'); ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle';
      ctx.fillText(elItem.startLbl, cx, startY - 2, 250);
      // Outcome A & B cards
      const drawEnd = (ex, title, body, col) => {
        const ew = 310, eh = 150;
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(ex - ew / 2, elItem.y + 12, ew, eh, 18); ctx.fill(); ctx.stroke();
        ctx.font = '800 25px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, title, 'center'); ctx.fillStyle = col;
        ctx.fillText(title, ex, elItem.y + 52, ew - 24);
        ctx.font = '600 22px "Cairo", "Inter", sans-serif';
        WB3_TextEngine.applyDirection(ctx, body, 'center'); ctx.fillStyle = textInk;
        const ls = WB3_TextEngine.wrap(ctx, body, ew - 32, ctx.font, 2);
        ls.forEach((ln, li) => ctx.fillText(ln, ex, elItem.y + 106 + (li - (ls.length - 1) / 2) * 28));
      };
      drawEnd(elItem.x + 170, elItem.lTitle, elItem.lText, '#64748B');
      drawEnd(elItem.x + elItem.w - 170, elItem.rTitle, elItem.rText, '#059669');
      ctx.restore();
    } else if (elItem.kind === 'iceberg_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cx = elItem.x + elItem.w / 2;
      const waterY = elItem.y + elItem.h * 0.40;
      ctx.save(); ctx.globalAlpha = alpha;
      // Sky tint & deep ocean below
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)'; ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, elItem.w, waterY - elItem.y, [20,20,0,0]); ctx.fill();
      ctx.fillStyle = 'rgba(12, 74, 110, 0.14)'; ctx.beginPath(); ctx.roundRect(elItem.x, waterY, elItem.w, elItem.y + elItem.h - waterY, [0,0,20,20]); ctx.fill();
      // Iceberg peak above
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0369A1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, elItem.y + 20); ctx.lineTo(cx + 150, waterY); ctx.lineTo(cx - 150, waterY); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Huge base below
      ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.strokeStyle = '#0C4A6E';
      ctx.beginPath(); ctx.moveTo(cx - 150, waterY); ctx.lineTo(cx + 150, waterY); ctx.lineTo(cx + 265, elItem.y + elItem.h - 24); ctx.lineTo(cx - 265, elItem.y + elItem.h - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Waterline
      ctx.strokeStyle = '#0284C7'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(elItem.x, waterY); ctx.lineTo(elItem.x + elItem.w, waterY); ctx.stroke(); ctx.setLineDash([]);
      // Tip label (cleanly above waterline with white pill backdrop — zero overlap!)
      ctx.font = '800 24px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.tipTitle, 'center');
      const _tipTw = Math.min(340, Math.max(120, ctx.measureText(elItem.tipTitle).width + 32));
      const _tipY = Math.max(elItem.y + 48, waterY - 62);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.roundRect(cx - _tipTw / 2, _tipY - 22, _tipTw, 44, 999); ctx.fill();
      ctx.strokeStyle = 'rgba(2,132,199,0.28)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0C4A6E'; ctx.textBaseline = 'middle'; ctx.fillText(elItem.tipTitle, cx, _tipY, 310);
      // Hidden base labels
      const hList = elItem.hidden || [];
      hList.forEach((hl, k) => {
        ctx.font = '700 24px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, hl, 'center');
        ctx.fillStyle = '#0F172A';
        ctx.fillText(`• ${hl}`, cx, waterY + 56 + k * 48, 420);
      });
      ctx.restore();
    } else if (elItem.kind === 'battery_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const fillP = (isPreview ? 1 : wbClamp(p / 0.85)) * (elItem.pct / 100);
      const bw = 460, bh = 160;
      const bx = elItem.x + (elItem.w - bw) / 2 - 14, by = elItem.y + 72;
      ctx.save(); ctx.globalAlpha = alpha;
      // Label above
      ctx.font = '800 32px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.label, 'center');
      ctx.fillStyle = textInk; ctx.textBaseline = 'middle'; ctx.fillText(elItem.label, elItem.x + elItem.w / 2, elItem.y + 26, elItem.w - 40);
      // Outer shell + terminal cap
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 24); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.roundRect(bx + bw + 4, by + bh * 0.3, 24, bh * 0.4, 8); ctx.fill();
      // Animated fill bar
      const innerW = Math.max(12, (bw - 24) * fillP);
      ctx.fillStyle = itemColor; ctx.beginPath(); ctx.roundRect(bx + 12, by + 12, innerW, bh - 24, 14); ctx.fill();
      // Big percent readout
      ctx.font = '800 56px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center'; ctx.fillText(`${elItem.pct}%`, bx + bw / 2, by + bh / 2);
      // Notes below
      const notes = elItem.notes || [];
      if (notes.length) {
        const sp = elItem.w / notes.length;
        notes.forEach((nt, k) => {
          ctx.font = '700 22px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, nt, 'center');
          ctx.fillStyle = '#334155'; ctx.fillText(nt, elItem.x + sp * (k + 0.5), by + bh + 64, sp - 20);
        });
      }
      ctx.restore();
    } else if (elItem.kind === 'habit_grid_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.32);
      const cols = 7, rows = 2, cell = 94, gap = 14;
      const gridW = cols * cell + (cols - 1) * gap;
      const gx = elItem.x + (elItem.w - gridW) / 2, gy = elItem.y + 84;
      const stamped = isPreview ? 14 : Math.floor(14 * wbClamp(p / 0.92));
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = '800 32px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.title, 'center');
      ctx.fillStyle = textInk; ctx.textBaseline = 'middle'; ctx.fillText(elItem.title, elItem.x + elItem.w / 2, elItem.y + 30, elItem.w - 40);
      for (let i = 0; i < 14; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const cx = gx + c * (cell + gap), cy = gy + r * (cell + gap);
        const done = i < stamped;
        ctx.fillStyle = done ? '#ECFDF5' : '#F8FAFC';
        ctx.strokeStyle = done ? '#059669' : '#CBD5E1';
        ctx.lineWidth = done ? 3.5 : 2;
        ctx.beginPath(); ctx.roundRect(cx, cy, cell, cell, 16); ctx.fill(); ctx.stroke();
        ctx.font = '700 16px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#64748B';
        ctx.textAlign = 'center'; ctx.fillText(`D${i + 1}`, cx + cell / 2, cy + 24);
        if (done) {
          ctx.font = '800 36px "Inter", sans-serif'; ctx.fillStyle = '#059669';
          ctx.fillText('✓', cx + cell / 2, cy + 60);
        }
      }
      ctx.font = '700 24px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.caption, 'center');
      ctx.fillStyle = '#059669'; ctx.fillText(elItem.caption, elItem.x + elItem.w / 2, gy + rows * (cell + gap) + 34, elItem.w - 40);
      ctx.restore();
    } else if (elItem.kind === 'stairs_viz') {
      const steps = elItem.steps || [];
      const n = Math.max(3, steps.length);
      const sw = elItem.w / (n + 0.35);
      const baseY = elItem.y + elItem.h - 24;
      const stepH = (elItem.h - 90) / n;
      const showN = isPreview ? n : Math.ceil(n * wbClamp(p / 0.85));
      ctx.save();
      steps.forEach((st, k) => {
        if (k >= showN) return;
        const sx = elItem.x + k * sw;
        const sy = baseY - (k + 1) * stepH;
        const h = (k + 1) * stepH;
        ctx.fillStyle = k === n - 1 ? '#059669' : (k % 2 === 0 ? itemColor : '#334155');
        ctx.beginPath(); ctx.roundRect(sx + 4, sy, sw - 8, h, [12,12,0,0]); ctx.fill();
        ctx.font = '800 22px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, st, 'center');
        ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle';
        ctx.fillText(st, sx + sw / 2, sy + 30, sw - 20);
        if (k === n - 1) {
          // Goal flag on peak step
          const fx = sx + sw / 2, fy = sy - 6;
          ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 52); ctx.stroke();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.moveTo(fx, fy - 52); ctx.lineTo(fx + 54, fy - 36); ctx.lineTo(fx, fy - 20); ctx.closePath(); ctx.fill();
          ctx.font = '800 22px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.goal, 'center');
          ctx.fillStyle = '#0F172A'; ctx.fillText(elItem.goal, fx + 40, fy - 70, 220);
        }
      });
      ctx.restore();
    } else if (elItem.kind === 'traffic_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const cols = ['#EF4444', '#F59E0B', '#10B981'];
      const tags = ['STOP', 'PAUSE', 'GO'];
      const rules = elItem.rules || [];
      const rowH = (elItem.h - 32) / 3;
      ctx.save(); ctx.globalAlpha = alpha;
      // Housing bar
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.roundRect(elItem.x, elItem.y, 136, elItem.h, 30); ctx.fill();
      rules.forEach((rl, k) => {
        const cy = elItem.y + rowH * (k + 0.5) + 16;
        ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.arc(elItem.x + 68, cy, 40, 0, Math.PI * 2); ctx.fill();
        ctx.font = '800 15px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tags[k], elItem.x + 68, cy);
        // Rule card beside lamp
        const rx = elItem.x + 168, rw = elItem.w - 168;
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = cols[k]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(rx, cy - 42, rw, 84, 18); ctx.fill(); ctx.stroke();
        ctx.font = '700 28px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, rl, 'center');
        ctx.fillStyle = textInk; ctx.fillText(rl, rx + rw / 2, cy, rw - 36);
      });
      ctx.restore();
    } else if (elItem.kind === 'dialogue_viz') {
      const a1 = isPreview ? 1 : wbClamp(p / 0.45);
      const a2 = isPreview ? 1 : wbClamp((p - 0.38) / 0.45);
      const drawBubble = (bx, by, bw, bh, sp, msg, bg, stroke, alpha) => {
        if (alpha <= 0) return;
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.fillStyle = bg; ctx.strokeStyle = stroke; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 26); ctx.fill(); ctx.stroke();
        ctx.font = '800 22px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, sp, 'start');
        ctx.fillStyle = stroke; ctx.textBaseline = 'middle';
        ctx.fillText(sp, WB3_TextEngine.isArabic(sp) ? bx + bw - 30 : bx + 30, by + 34);
        ctx.font = '700 28px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, msg, 'center');
        ctx.fillStyle = textInk;
        const ls = WB3_TextEngine.wrap(ctx, msg, bw - 56, ctx.font, 3);
        ls.forEach((ln, li) => ctx.fillText(ln, bx + bw / 2, by + bh * 0.60 + (li - (ls.length - 1) / 2) * 36));
        ctx.restore();
      };
      drawBubble(elItem.x, elItem.y + 10, elItem.w * 0.72, elItem.h * 0.42, elItem.sp1, elItem.msg1, '#FEF2F2', '#DC2626', a1);
      drawBubble(elItem.x + elItem.w * 0.28, elItem.y + elItem.h * 0.54, elItem.w * 0.72, elItem.h * 0.42, elItem.sp2, elItem.msg2, '#ECFDF5', '#059669', a2);
    } else if (elItem.kind === 'radar_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const axes = elItem.axes || [];
      const n = 5;
      const cx = elItem.x + elItem.w / 2, cy = elItem.y + elItem.h / 2 + 10;
      const r = Math.min(185, elItem.h * 0.40);
      const vals = [0.85, 0.72, 0.88, 0.66, 0.80];
      const grow = isPreview ? 1 : wbClamp(p / 0.85);
      ctx.save(); ctx.globalAlpha = alpha;
      // Grid rings
      [0.33, 0.66, 1].forEach(sc => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
          const px = cx + Math.cos(a) * r * sc, py = cy + Math.sin(a) * r * sc;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1.8; ctx.stroke();
      });
      // Data polygon
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const vr = r * vals[i] * grow;
        const px = cx + Math.cos(a) * vr, py = cy + Math.sin(a) * vr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = 'rgba(79, 70, 229, 0.22)'; ctx.fill();
      ctx.strokeStyle = itemColor; ctx.lineWidth = 3.5; ctx.stroke();
      // Axis labels
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const lx = cx + Math.cos(a) * (r + 44), ly = cy + Math.sin(a) * (r + 34);
        ctx.font = '800 23px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, axes[i], 'center');
        ctx.fillStyle = textInk; ctx.textBaseline = 'middle'; ctx.fillText(axes[i] || '', lx, ly);
      }
      ctx.restore();
    } else if (elItem.kind === 'hourglass_viz') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const sand = isPreview ? 0.72 : wbClamp(p / 0.9);
      const hx = elItem.x + 170, hy = elItem.y + elItem.h / 2;
      const hw = 100, hh = 150;
      ctx.save(); ctx.globalAlpha = alpha;
      // Frame bars
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.roundRect(hx - hw - 16, hy - hh - 16, (hw + 16) * 2, 18, 8); ctx.fill();
      ctx.beginPath(); ctx.roundRect(hx - hw - 16, hy + hh - 2, (hw + 16) * 2, 18, 8); ctx.fill();
      // Glass triangles
      ctx.fillStyle = '#FFFBEB'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(hx - hw, hy - hh); ctx.lineTo(hx + hw, hy - hh); ctx.lineTo(hx, hy); ctx.lineTo(hx + hw, hy + hh); ctx.lineTo(hx - hw, hy + hh); ctx.lineTo(hx, hy); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Sand bottom growing
      const bh = hh * sand;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.moveTo(hx - hw * 0.85, hy + hh - 3); ctx.lineTo(hx + hw * 0.85, hy + hh - 3); ctx.lineTo(hx, hy + hh - bh); ctx.closePath(); ctx.fill();
      // Right side text readout
      const tx = elItem.x + 360, tw = elItem.w - 360;
      ctx.font = '800 32px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.title, 'start');
      ctx.fillStyle = '#0F172A'; ctx.textBaseline = 'middle';
      ctx.fillText(elItem.title, WB3_TextEngine.isArabic(elItem.title) ? tx + tw : tx, hy - 70);
      ctx.font = '800 84px "Inter", sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#D97706';
      ctx.textAlign = 'left'; ctx.fillText(elItem.val, tx, hy + 10);
      ctx.font = '700 26px "Cairo", "Inter", sans-serif'; WB3_TextEngine.applyDirection(ctx, elItem.caption, 'start');
      ctx.fillStyle = '#475569';
      ctx.fillText(elItem.caption, WB3_TextEngine.isArabic(elItem.caption) ? tx + tw : tx, hy + 90, tw);
      ctx.restore();
    } else if (elItem.kind === 'label') {
      setTip(WB3_drawLabelText(ctx, elItem.label, elItem.x + elItem.w / 2, elItem.y + elItem.h / 2, elItem.w, 44, textInk, p));
    } else if (elItem.kind === 'arrow') {
      const dx = elItem.x2 - elItem.x;
      const dy = elItem.y2 - elItem.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Smooth perpendicular curve control point (works for horizontal, vertical & diagonal arrows)
      const curveMag = Math.min(24, dist * 0.14);
      const nx = -dy / dist;
      const ny = dx / dist;
      // Prefer curving gracefully upward for horizontal arrows
      const curveSign = (Math.abs(dx) >= Math.abs(dy) && ny > 0) ? -1 : 1;
      const cx = (elItem.x + elItem.x2) / 2 + nx * curveMag * curveSign;
      const cy = (elItem.y + elItem.y2) / 2 + ny * curveMag * curveSign;
      const segs = 20;
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const mu = 1 - u;
        pts.push({
          x: mu * mu * elItem.x + 2 * mu * u * cx + u * u * elItem.x2,
          y: mu * mu * elItem.y + 2 * mu * u * cy + u * u * elItem.y2
        });
      }
      ctx.save();
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      setTip(WB3_strokePolyWithAngle(ctx, pts, isPreview ? 1 : wbClamp(p / 0.84)));
      if (p > 0.74) {
        // Exact tangent angle at end of quadratic Bezier curve
        const ang = Math.atan2(elItem.y2 - cy, elItem.x2 - cx);
        const headLen = Math.max(11, Math.min(16, dist * 0.22));
        const spread = 0.44;
        const head = [
          { x: elItem.x2 - headLen * Math.cos(ang - spread), y: elItem.y2 - headLen * Math.sin(ang - spread) },
          { x: elItem.x2, y: elItem.y2 },
          { x: elItem.x2 - headLen * Math.cos(ang + spread), y: elItem.y2 - headLen * Math.sin(ang + spread) }
        ];
        setTip(WB3_strokePolyWithAngle(ctx, head, isPreview ? 1 : wbClamp((p - 0.74) / 0.26)));
      }
      ctx.restore();
    } else if (elItem.kind === 'hero_quote') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      const wrapLines = (txt, maxW, font) => {
        ctx.font = font;
        const words = String(txt || '').split(/\s+/).filter(Boolean);
        const lines = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
          else cur = test;
        }
        if (cur) lines.push(cur);
        return lines;
      };
      ctx.save();
      ctx.globalAlpha = alpha;
      // Decorative oversized quote mark
      ctx.font = 'bold 120px Georgia, serif';
      ctx.fillStyle = itemColor;
      ctx.globalAlpha = alpha * 0.16;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('“', elItem.x + elItem.w / 2, elItem.y + 42);
      ctx.globalAlpha = alpha;
      const font = `800 54px "Cairo", "Inter", sans-serif`;
      const lines = wrapLines(elItem.text, elItem.w - 40, font).slice(0, 4);
      const lh = 72;
      const totalH = lines.length * lh;
      const startY = elItem.y + elItem.h / 2 - totalH / 2 + lh * 0.5 + 14;
      ctx.font = font;
      WB3_TextEngine.applyDirection(ctx, elItem.text, 'center');
      ctx.fillStyle = textInk;
      const revealCount = isPreview ? lines.length : Math.ceil(lines.length * wbClamp((p - 0.1) / 0.7));
      lines.slice(0, Math.max(1, revealCount)).forEach((ln, li) => {
        ctx.fillText(ln, elItem.x + elItem.w / 2, startY + li * lh);
      });
      // Animated accent bar underneath
      const barW = Math.min(220, elItem.w * 0.24) * (isPreview ? 1 : wbClamp((p - 0.35) / 0.45));
      if (barW > 4) {
        ctx.strokeStyle = itemColor;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const by = startY + (lines.length - 0.4) * lh + 26;
        ctx.moveTo(elItem.x + elItem.w / 2 - barW / 2, by);
        ctx.lineTo(elItem.x + elItem.w / 2 + barW / 2, by);
        ctx.stroke();
      }
      ctx.restore();
    } else if (elItem.kind === 'big_stat') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.32);
      const cx = elItem.x + elItem.w / 2;
      const cy = elItem.y + elItem.h * 0.42;
      ctx.save();
      ctx.globalAlpha = alpha;
      // Soft halo card behind stat
      ctx.fillStyle = 'rgba(79, 70, 229, 0.06)';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(elItem.x + 28, elItem.y + 12, elItem.w - 56, elItem.h - 24, 28);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.35;
      ctx.stroke();
      ctx.globalAlpha = alpha;
      // Giant KPI number
      ctx.font = '800 132px "Inter", "Cairo", sans-serif';
      ctx.fillStyle = itemColor;
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.statValue || ''), cx, cy);
      // Explanation line below
      const descFont = '700 34px "Cairo", "Inter", sans-serif';
      ctx.font = descFont;
      WB3_TextEngine.applyDirection(ctx, elItem.text, 'center');
      ctx.fillStyle = textInk;
      const words = String(elItem.text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > elItem.w - 130 && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      lines.slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, cx, cy + 110 + li * 46);
      });
      ctx.restore();
    } else if (elItem.kind === 'compare_card') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.38);
      const isAccent = elItem.tone === 'accent';
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isAccent ? 'rgba(79, 70, 229, 0.07)' : 'rgba(100, 116, 139, 0.07)';
      ctx.strokeStyle = isAccent ? itemColor : '#94A3B8';
      ctx.lineWidth = isAccent ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 22);
      ctx.fill();
      ctx.stroke();
      // Top pill header
      ctx.fillStyle = isAccent ? itemColor : '#475569';
      ctx.beginPath();
      ctx.roundRect(elItem.x + 24, elItem.y + 24, elItem.w - 48, 52, 14);
      ctx.fill();
      ctx.font = '800 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.badge || '', 'center');
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.badge || ''), elItem.x + elItem.w / 2, elItem.y + 50);
      // Body text wrapped cleanly
      ctx.font = '600 30px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.text || '', 'center');
      ctx.fillStyle = textInk;
      const words = String(elItem.text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > elItem.w - 56 && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      const lh = 44;
      const bodyTop = elItem.y + 104 + (elItem.h - 128 - lines.length * lh) / 2 + lh / 2;
      lines.slice(0, 4).forEach((ln, li) => {
        ctx.fillText(ln, elItem.x + elItem.w / 2, bodyTop + li * lh);
      });
      ctx.restore();
    } else if (elItem.kind === 'step_card') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.36);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 20);
      ctx.fill();
      ctx.stroke();
      // Step number circle
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.arc(elItem.x + elItem.w / 2, elItem.y + 48, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 26px "Inter", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.stepNum || '1'), elItem.x + elItem.w / 2, elItem.y + 48);
      // Step label wrapped
      ctx.font = '700 26px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, elItem.text || '', 'center');
      ctx.fillStyle = textInk;
      const words = String(elItem.text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > elItem.w - 32 && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      const lh = 36;
      const topY = elItem.y + 92 + (elItem.h - 108 - lines.length * lh) / 2 + lh / 2;
      lines.slice(0, 4).forEach((ln, li) => {
        ctx.fillText(ln, elItem.x + elItem.w / 2, topY + li * lh);
      });
      ctx.restore();
    } else if (elItem.kind === 'bullet_row') {
      const alpha = isPreview ? 1 : wbClamp(p / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = itemColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(elItem.x, elItem.y, elItem.w, elItem.h, 16);
      ctx.fill();
      ctx.stroke();
      const _bClean = WB3_TextEngine.clean(elItem.text || '');
      const _bAr = WB3_TextEngine.isArabic(_bClean);
      const badgeX = _bAr ? (elItem.x + elItem.w - 48) : (elItem.x + 48);
      ctx.fillStyle = itemColor;
      ctx.beginPath();
      ctx.arc(badgeX, elItem.y + elItem.h / 2, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '800 24px "Inter", sans-serif';
      ctx.direction = 'ltr';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elItem.stepNum || '1'), badgeX, elItem.y + elItem.h / 2);
      ctx.font = '700 28px "Cairo", "Inter", sans-serif';
      WB3_TextEngine.applyDirection(ctx, _bClean, 'start');
      ctx.fillStyle = textInk;
      const _bLines = WB3_TextEngine.wrap(ctx, _bClean, elItem.w - 118, ctx.font, 2);
      const _bTextX = _bAr ? (elItem.x + elItem.w - 88) : (elItem.x + 88);
      const _bLh = 34;
      const _bStartY = elItem.y + elItem.h / 2 - ((_bLines.length - 1) * _bLh) / 2;
      _bLines.forEach((ln, li) => ctx.fillText(ln, _bTextX, _bStartY + li * _bLh));
      ctx.restore();
    } else if (elItem.kind === 'connector' || elItem.kind === 'divider') {
      ctx.save();
      if (elItem.kind === 'divider') {
        ctx.strokeStyle = itemColor;
        ctx.globalAlpha = 0.26;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        WB3_drawWobbleLine(ctx, elItem.x, elItem.y, elItem.x2, elItem.y2, p);
      } else {
        ctx.strokeStyle = itemColor;
        ctx.lineWidth = 2.6;
        setTip(WB3_strokePolyWithAngle(ctx, [{ x: elItem.x, y: elItem.y }, { x: elItem.x2, y: elItem.y2 }], p));
      }
      ctx.restore();
    }
  });
  return liveTip;
}

function WB3_renderScenePlan(ctx, scene, t, opts = {}) {
  const plan = scene.v3Plan;
  if (!plan || !Array.isArray(plan.elements) || !plan.elements.length) return false;
  const board = WB.boards[scene.board];
  const S = WB.S || 1;
  const W = WB.W || 1280, H = WB.H || 720;
  const thS = getBoardTheme();
  const isCine = board?.visualStyle === 'cinematic';
  const ink = (thS.dark || isCine) ? '#F8FAFC' : (state.wbMarkerColor || '#2C221E');
  const textInk = (thS.dark || isCine) ? '#F8FAFC' : thS.ink;
  const accent = scene.accent || '#C26D2D';

  if (typeof ctx.reset === 'function') {
    ctx.reset();
  } else {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  drawWhiteboardBackground(ctx, W, H, board);

  const unified = state.wbUnifiedBoard === true && board && Array.isArray(board.scenes) && board.scenes.length > 1;
  // True Multi-Scene Board Accumulation (2x2 or 1x2 quadrants on ONE board)
  // Camera zooms into the active quadrant while drawing, then pulls back to show the full board!
  const zoneFor = (order, count) => {
    const cols = 2;
    const rows = count <= 2 ? 1 : 2;
    const col = order % cols;
    const row = Math.floor(order / cols);
    const padX = 14, topY = 92, botY = 10;
    const cellW = (W - padX * 2) / cols;
    const cellH = (H - topY - botY) / rows;
    const scale = Math.min((cellW - 4) / W, (cellH - 4) / H);
    // Center the lone 3rd scene horizontally on row 2 instead of leaving an empty corner
    const x = (count === 3 && order === 2)
      ? padX + (W - padX * 2 - cellW) / 2
      : padX + col * cellW;
    return { x, y: topY + row * cellH, w: cellW, h: cellH, scale };
  };

  ctx.save();
  ctx.scale(S, S);

  let liveTip = null;
  let _activeCamZoom = 1;
  if (unified) {
    const zCur = zoneFor(scene.order, board.scenes.length);
    let camZoom = 1;
    let fx = W * 0.5, fy = H * 0.5;
    if (state.wbCam !== false && opts.hand && t < 0.98) {
      // Smooth zoom-in during drawing (0.04..0.86), smooth pull-back to full board (0.86..0.98)
      const zoomIn = wbClamp(t / 0.08);
      const zoomOut = t > 0.86 ? wbClamp((0.98 - t) / 0.12) : 1;
      const env = Math.min(zoomIn, zoomOut);
      const targetZoom = Math.min(1.65, 0.90 / Math.max(0.35, zCur.scale));
      camZoom = 1 + (targetZoom - 1) * env;
      _activeCamZoom = camZoom;
      fx = Math.max(W * 0.24, Math.min(W * 0.76, zCur.x + zCur.w / 2));
      fy = Math.max(H * 0.26, Math.min(H * 0.76, zCur.y + zCur.h / 2));
    }

    ctx.save();
    // Clip board content cleanly below the top board title & underline (y=108)
    ctx.beginPath();
    ctx.rect(0, 108, W, H - 108);
    ctx.clip();
    if (camZoom > 1.01) {
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-fx, -fy);
    }

    // Draw ALL previous scenes on this board so the board fills up progressively!
    for (let k = 0; k < scene.order; k++) {
      const prevSc = state.wbScenes[board.scenes[k]];
      if (!prevSc || !prevSc.v3Plan) continue;
      const z = zoneFor(k, board.scenes.length);
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.translate(z.x + (z.w - W * z.scale) / 2, z.y + (z.h - H * z.scale) / 2);
      ctx.scale(z.scale, z.scale);
      WB3_drawPlanElements(ctx, prevSc.v3Plan, prevSc, 1, W, H, ink, textInk, prevSc.accent || accent, thS, true);
      ctx.restore();

      // Clean hairline gap dividers only — zero diagonal lines or orphan '--' stubs!
    }

    // v17: Zero mechanical divider lines between board zones — pure clean breathing whitespace!

    ctx.save();
    ctx.translate(zCur.x + (zCur.w - W * zCur.scale) / 2, zCur.y + (zCur.h - H * zCur.scale) / 2);
    ctx.scale(zCur.scale, zCur.scale);
    liveTip = WB3_drawPlanElements(ctx, plan, scene, t, W, H, ink, textInk, accent, thS, false);
    ctx.restore();
    ctx.restore();
  } else {
    if (state.wbCam !== false && opts.hand && t > 0.02 && t < 0.96) {
      if (plan.cameraBeats && plan.cameraBeats.length) {
        const activeBeat = plan.cameraBeats.find(b => t >= b.tStart && t <= b.tEnd) || plan.cameraBeats[plan.cameraBeats.length - 1];
        if (activeBeat) {
          const env = WB3_easeInOut(Math.sin(Math.PI * wbClamp(t)));
          const z = 1 + (activeBeat.zoom - 1) * env;
          const fx = Math.max(W * 0.22, Math.min(W * 0.78, activeBeat.cx));
          const fy = Math.max(H * 0.22, Math.min(H * 0.78, activeBeat.cy));
          ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
        }
      } else {
        // Gentle Focus-Follow Camera: ease-in zoom -> smooth pan -> pull-back to 1.0
        const env = WB3_easeInOut(Math.sin(Math.PI * wbClamp(t)));
        const z = 1 + 0.08 * env;
        const fx = W * (0.46 + 0.08 * WB3_easeInOut(wbClamp(t)));
        const fy = H * 0.50;
        ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
      }
    }
    liveTip = WB3_drawPlanElements(ctx, plan, scene, t, W, H, ink, textInk, accent, thS, false);
  }

  // Dynamic header: show active scene's concise title when zoomed in, shared board title when zoomed out
  if (board && board.title && (unified || scene.order === 0)) {
    const _useSceneTitle = unified && _activeCamZoom > 1.12 && scene.aiMainIdea && String(scene.aiMainIdea).trim().length > 2;
    const _hdrBoard = _useSceneTitle ? { ...board, title: String(scene.aiMainIdea).trim().slice(0, 42) } : board;
    drawBoardTitle(ctx, _hdrBoard, unified && scene.order > 0 ? 1 : wbClamp(t / 0.18));
  }

  ctx.restore();
  if (state.wbShowSubs) { ctx.save(); ctx.scale(S, S); drawSubtitleBar(ctx, scene, t); ctx.restore(); }
  const live = (opts.hand && t < 0.985 && liveTip && liveTip.drawing) ? liveTip : null;
  const _dsCfg = (typeof WB3_DESIGN_STYLES !== 'undefined' && WB3_DESIGN_STYLES[state.wbDesignPreset]) || null;
  const _isPureCardLayout = plan && ['typography_quote', 'big_stat', 'key_points', 'cycle_loop', 'timeline_flow', 'pyramid_levels', 'wheel_segments', 'cause_effect_pairs', 'myth_vs_fact', 'question_focus', 'matrix_2x2', 'funnel_stages', 'quote_with_book', 'scale_balance', 'venn_overlap', 'visual_equation', 'bridge_gap', 'domino_effect', 'crossroads_fork', 'iceberg_hidden', 'battery_charge', 'habit_tracker_grid', 'progress_stairs', 'traffic_light', 'chat_bubble_dialogue', 'radar_web', 'hourglass_timer'].includes(plan.layoutTemplate);
  const _showHandNow = opts.hand && state.wbShowHand !== false && (!_dsCfg || _dsCfg.hand !== false) && !_isPureCardLayout;
  if (_showHandNow) WB3_drawHandWithAngle(ctx, live);
  if (typeof SFX !== 'undefined' && SFX.pen) SFX.pen(live);
  return true;
}

function WB3_drawLabelText(ctx, text, cx, cy, maxW, baseSize, color, p) {
  if (!text || p <= 0) return null;
  text = WB3_TextEngine.clean(text);
  const arabic = WB3_TextEngine.isArabic(text);
  const family = arabic ? '"Cairo", "Noto Naskh Arabic", sans-serif' : '"Patrick Hand", "Inter", sans-serif';
  let size = baseSize;
  ctx.save();
  ctx.font = `bold ${size}px ${family}`;
  while (ctx.measureText(text).width > Math.max(80, maxW - 16) && size > 22) {
    size -= 1;
    ctx.font = `bold ${size}px ${family}`;
  }
  const w = Math.min(maxW, ctx.measureText(text).width);
  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.beginPath();
  if (arabic) {
    ctx.rect(cx + w / 2 - (w + 12) * p, cy - size, (w + 12) * p, size * 2);
  } else {
    ctx.rect(cx - w / 2 - 6, cy - size, (w + 12) * p, size * 2);
  }
  ctx.clip();
  ctx.fillText(text, cx, cy, maxW);
  ctx.restore();
  const tipLocalX = arabic ? (cx + w / 2 - w * p) : (cx - w / 2 + w * p);
  const dp = ctx.getTransform().transformPoint({ x: tipLocalX, y: cy + size * 0.15 });
  return { x: dp.x, y: dp.y, angle: 0, drawing: p < 0.995 };
}


      // ==================== V3.0 FULL AI INTEGRATION LAYER ====================
      state.wbV3Mode = true;
      state.wbAspectRatio = '16:9';
      state.wbUnifiedVisualStyle = 'auto';
      state.wbConciseText = true;

      function WB3_applyAspectRatio(ratio) {
        const cfg = WB3_ASPECT_RATIOS[ratio] || WB3_ASPECT_RATIOS['16:9'];
        state.wbAspectRatio = ratio;
        WB.W = cfg.w;
        WB.H = cfg.h;
        WB.bgCacheKey = null;
        WB.boards.forEach(b => { b._cacheKey = null; });
        if (el.wbCanvas) {
          el.wbCanvas.width = Math.round(cfg.w * (WB.S || 1));
          el.wbCanvas.height = Math.round(cfg.h * (WB.S || 1));
          el.wbCanvas.style.aspectRatio = ratio.replace(':', ' / ');
        }
        if (state.wbScenes.length) {
          WB3_rebuildAllPlans();
          previewSceneInstant(state.wbCurrentSceneIdx || 0);
        }
      }

      function WB3_rebuildAllPlans() {
        let prevT = '';
        state.wbScenes.forEach((sc, idx) => {
          sc.v3Plan = ArtDirectorV3.buildScenePlan(sc, idx, state.wbScenes.length, prevT, WB.W || 1280, WB.H || 720);
          prevT = sc.v3Plan.sceneType;
        });
        WB3_updateInspector();
      }

      function WB3_updateInspector() {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        const typeSel = document.getElementById('wb3-scene-type-select');
        const ideaEl = document.getElementById('wb3-main-idea');
        const msgEl = document.getElementById('wb3-viewer-msg');
        const qcBadge = document.getElementById('wb3-qc-badge');
        if (!sc || !sc.v3Plan) {
          if (ideaEl) ideaEl.textContent = 'أنشئ المشاهد أو شغّل المخرج الذكي لعرض الخطة.';
          if (msgEl) msgEl.textContent = '—';
          return;
        }
        if (typeSel) typeSel.value = sc.v3Plan.sceneType;
        if (ideaEl) ideaEl.textContent = sc.v3Plan.mainIdea || '—';
        if (msgEl) msgEl.textContent = sc.v3Plan.viewerMessage || '—';
        if (qcBadge && sc.v3Plan.quality) {
          const q = sc.v3Plan.quality;
          const aiTag = sc.v3Plan.isAiGenerated ? 'AI SVG · ' : '';
          qcBadge.textContent = q.ok ? `${aiTag}جودة التكوين: ${q.score}% (بدون تداخل)` : `${aiTag}تنبيه: ${q.collisions} تداخل`;
          qcBadge.className = q.ok
            ? 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800'
            : 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800';
        }
        if (typeof window._wb3RenderRepoAlts === 'function') {
          const matches = sc.repoMatches?.length ? sc.repoMatches : (GitHubSceneRepo.items.length ? GitHubSceneRepo.search(sc.bullets?.join(' ') || sc.text || '', 6) : []);
          window._wb3RenderRepoAlts(matches);
        }
      }

      // Override runGeminiSceneDirector with Full AI Storyboard + Custom SVG Generator
      runGeminiSceneDirector = async function() {
        refreshDocumentState();
        const rawText = (state.rawText || el.textInput?.value || '').trim();
        if (!rawText) { showToast('أدخل نصاً أو استورد ملف PDF أولاً.', 'warning'); return; }
        const provEl = document.getElementById('wb-ai-provider');
        const provider = (provEl?.value || AIDirectorV3.activeProvider || 'gemini');
        AIDirectorV3.activeProvider = provider;
        const isOpenAI = provider === 'openai';
        const keyStorageName = isOpenAI ? 'p2a_openai_key' : 'p2a_gemini_key';

        const keyEl = document.getElementById('wb-gemini-key');
        const modelEl = document.getElementById('wb-gemini-model');
        const btn = document.getElementById('wb-btn-gemini-director');
        const status = document.getElementById('wb-gemini-status');
        const apiKey = (keyEl?.value || '').trim();
        if (!apiKey) {
          showToast(`أدخل مفتاح ${isOpenAI ? 'OpenAI / ChatGPT' : 'Gemini'} API أولاً لتشغيل المخرج الذكي.`, 'warning');
          return;
        }
        const saveChk = document.getElementById('wb3-save-api-key');
        try {
          sessionStorage.setItem(keyStorageName, apiKey);
          if (saveChk && saveChk.checked) {
            localStorage.setItem(keyStorageName, apiKey);
          } else {
            localStorage.removeItem(keyStorageName);
          }
          localStorage.setItem('p2a_ai_provider', provider);
        } catch (e) { p2aLogError('APIKey.save', e); }

        const customModelEl = document.getElementById('wb-gemini-custom-model');
        const model = (customModelEl?.value || '').trim() || modelEl?.value || (isOpenAI ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite');
        if (btn) { btn.disabled = true; btn.textContent = 'جاري الإخراج الكامل بالذكاء الاصطناعي...'; }
        if (status) status.textContent = 'يقوم الذكاء الاصطناعي بتحليل النص وتقسيم المشاهد ورسم SVG مخصص لكل مشهد...';

        try {
          await Promise.all([loadIconPack(), ensureFonts()]);
          const aiRes = await AIDirectorV3.generateFullStoryboard(rawText, apiKey, model, (msg) => {
            if (status) status.textContent = msg;
          });

          state.wbDocGenre = dataGenreSafe(aiRes.genre, 'educational');
          const scenes = aiRes.scenes.map((as, idx) => {
            const rng = wbRng(wbHash(as.narrationText) + idx);
            const shortIdea = WB3_limitWords(as.mainIdea || '', 4);
            const shortLabels = (as.labels || []).slice(0, 2).map(l => WB3_limitWords(l, 3)).filter(Boolean);
            return {
              i: idx,
              title: shortIdea,
              heading: shortIdea,
              text: as.narrationText,
              bullets: [shortIdea, ...shortLabels].filter(Boolean),
              role: as.sceneType,
              genre: state.wbDocGenre,
              aiSvgMarkup: as.svgMarkup || '',
              repoSvgPath: as.repoSvgPath || '',
              repoMatches: as.repoMatches || [],
              aiSearchQueries: as.searchQueries || [],
              aiTimedLabels: as.timedLabels || [],
              aiCameraBeats: as.cameraBeats || [],
              aiSceneType: as.sceneType,
              aiLayoutTemplate: as.layoutTemplate || 'hero_visual',
              aiHeadlineText: as.headlineText || '',
              aiStatValue: as.statValue || '',
              aiCompareLeftTitle: as.compareLeftTitle || '',
              aiCompareLeftText: as.compareLeftText || '',
              aiCompareRightTitle: as.compareRightTitle || '',
              aiCompareRightText: as.compareRightText || '',
              aiSteps: Array.isArray(as.steps) ? as.steps.filter(Boolean).slice(0, 6) : [],
              aiMainIdea: as.mainIdea,
              narrationBeat: as.viewerMessage,
              visualPrompt: as.visualComposition,
              whiteboardActions: [],
              board: 0,
              order: 0,
              seed: wbHash(as.narrationText) + idx * 31,
              accent: ACCENTS[idx % ACCENTS.length],
              flip: rng() < 0.5,
              deco: 0
            };
          });

          planBoards(scenes, state.wbDocGenre);
          state.wbScenes = scenes;
          state.wbCurrentSceneIdx = 0;
          WB3_rebuildAllPlans();
          renderScenesList();
          syncSceneEditorInputs();
          previewSceneInstant(0);

          if (status) status.textContent = GitHubSceneRepo.items.length > 0
            ? `اكتمل الربط الدلالي: ${scenes.length} مشهداً متطابقاً مع مكتبة SVG الموحدة (${GitHubSceneRepo.items.length} رسمة).`
            : `اكتمل الإخراج الكامل بالذكاء الاصطناعي: ${scenes.length} مشهداً برسومات SVG مخصصة.`;
          showToast(`تم توليد ${scenes.length} مشهداً احترافياً بالذكاء الاصطناعي!`, 'success');
        } catch (err) {
          if (status) status.textContent = `تعذر الإخراج الذكي: ${err.message}`;
          showToast(`خطأ في Gemini API: ${err.message}`, 'error');
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = AIDirectorV3.activeProvider === 'openai' ? 'إخراج كامل عبر ChatGPT (OpenAI)' : 'إخراج كامل عبر Gemini (AI Director)'; }
        }
      };

      const _v46_buildScenes = buildWhiteboardScenesFromText;
      buildWhiteboardScenesFromText = async function() {
        await _v46_buildScenes();
        WB3_rebuildAllPlans();
        previewSceneInstant(state.wbCurrentSceneIdx || 0);
      };

      const _v46_renderFrame = renderWhiteboardFrame;
      renderWhiteboardFrame = function(scene, t, opts = {}) {
        const board = scene ? WB.boards[scene.board] : null;
        if (board && (board.visualStyle === 'storytelling' || resolveStudioMode() === 'story' || scene.aiImg)) {
          return _v46_renderFrame(scene, t, opts);
        }
        if (scene && Array.isArray(scene.whiteboardActions) && scene.whiteboardActions.length && !scene.aiSvgMarkup) {
          return _v46_renderFrame(scene, t, opts);
        }
        if (state.wbV3Mode !== false && scene && scene.v3Plan) {
          const ctx = el.wbCanvas.getContext('2d');
          if (WB3_renderScenePlan(ctx, scene, t, opts)) return;
        }
        return _v46_renderFrame(scene, t, opts);
      };

      drawHandNear = WB3_drawHandWithAngle;
      if (window.P2A_HOOKS) {
        window.P2A_HOOKS.runSceneDirector = runGeminiSceneDirector;
        window.P2A_HOOKS.renderFrame = renderWhiteboardFrame;
        window.P2A_HOOKS.drawHand = WB3_drawHandWithAngle;
      }

      const _v46_syncEditor = syncSceneEditorInputs;
      syncSceneEditorInputs = function() {
        _v46_syncEditor();
        WB3_updateInspector();
      };

      (function initWb3Ui() {
        try {
          // Upgrade Gemini panel to Full AI Director
          const gPanel = document.getElementById('wb-gemini-panel');
          const gModel = document.getElementById('wb-gemini-model');
          const gBtn = document.getElementById('wb-btn-gemini-director');
          const gKey = document.getElementById('wb-gemini-key');
          const GEMINI_OPTS = '<option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (افتراضي)</option><option value="gemini-3.5-flash">Gemini 3.5 Flash</option><option value="gemini-3.5-pro">Gemini 3.5 Pro</option>';
          const OPENAI_OPTS = '<option value="gpt-4o-mini">GPT-4o mini (سريع واقتصادي)</option><option value="gpt-4o">GPT-4o (الأعلى جودة)</option><option value="gpt-4.1-mini">GPT-4.1 mini</option><option value="gpt-4.1">GPT-4.1</option>';
          const syncProviderUI = (prov) => {
            AIDirectorV3.activeProvider = prov;
            const isOAI = prov === 'openai';
            if (gModel) {
              gModel.innerHTML = isOAI ? OPENAI_OPTS : GEMINI_OPTS;
              gModel.value = isOAI ? 'gpt-4o-mini' : (state.wbGeminiModel || 'gemini-3.5-flash-lite');
            }
            if (gKey) {
              gKey.placeholder = isOAI ? 'OpenAI API Key (sk-...)' : 'Gemini API Key (AIza...)';
              try { const _k = isOAI ? 'p2a_openai_key' : 'p2a_gemini_key'; gKey.value = sessionStorage.getItem(_k) || localStorage.getItem(_k) || ''; } catch (e) { p2aLogError('APIKey.load', e); }
            }
            if (gBtn) {
              gBtn.textContent = isOAI ? 'إخراج كامل عبر ChatGPT (OpenAI)' : 'إخراج كامل عبر Gemini (AI Director)';
            }
          };
          if (gModel) {
            if (!document.getElementById('wb-ai-provider')) {
              const pSel = document.createElement('select');
              pSel.id = 'wb-ai-provider';
              pSel.className = 'rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-900';
              pSel.innerHTML = '<option value="gemini">Google Gemini</option><option value="openai">ChatGPT / OpenAI</option>';
              let savedProv = 'gemini';
              try { savedProv = localStorage.getItem('p2a_ai_provider') || 'gemini'; } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
              pSel.value = savedProv;
              pSel.addEventListener('change', () => {
                try { localStorage.setItem('p2a_ai_provider', pSel.value); } catch (e) { if (window.p2aLogError) p2aLogError('05-ai-director', e); }
                syncProviderUI(pSel.value);
              });
              gModel.before(pSel);
            }
            if (!document.getElementById('wb-gemini-custom-model')) {
              const cm = document.createElement('input');
              cm.id = 'wb-gemini-custom-model';
              cm.type = 'text';
              cm.placeholder = 'أو اكتب اسم نموذج مخصص...';
              cm.className = 'rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs w-44 font-en';
              cm.dir = 'ltr';
              gModel.after(cm);
            }
            const activeProv = document.getElementById('wb-ai-provider')?.value || 'gemini';
            syncProviderUI(activeProv);
          }
          if (gBtn) {
            gBtn.textContent = 'إخراج كامل بالذكاء الاصطناعي (AI Director)';
            gBtn.className = 'rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm';
          }
          if (gKey) {
            /* key loaded by syncProviderUI */
            const saveWrap = document.createElement('label');
            saveWrap.className = 'flex items-center gap-1.5 text-[11px] text-indigo-900 font-bold';
            saveWrap.innerHTML = '<input id="wb3-save-api-key" type="checkbox" checked class="accent-indigo-600" /><span>حفظ المفتاح محلياً</span>';
            gPanel?.appendChild(saveWrap);
          }

          const markerSel = el.wbMarkerColor;
          if (markerSel && markerSel.parentElement) {
            const arSel = document.createElement('select');
            arSel.id = 'wb3-aspect-ratio';
            arSel.className = markerSel.className;
            arSel.innerHTML = Object.entries(WB3_ASPECT_RATIOS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
            arSel.value = '16:9';
            arSel.addEventListener('change', (e) => WB3_applyAspectRatio(e.target.value));
            markerSel.after(arSel);

            const unifiedLab = document.createElement('label');
            unifiedLab.className = el.wbOptHand.closest('label').className;
            unifiedLab.innerHTML = '<input id="wb-unified-toggle" type="checkbox" class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>لوحة مجمّعة (اختياري)</span>';
            unifiedLab.querySelector('input').addEventListener('change', (e) => {
              state.wbUnifiedBoard = e.target.checked;
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            });
            arSel.after(unifiedLab);

            const v3Lab = document.createElement('label');
            v3Lab.className = el.wbOptHand.closest('label').className;
            v3Lab.innerHTML = '<input id="wb3-mode-toggle" type="checkbox" checked class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>محرك v3.0 الدلالي</span>';
            v3Lab.querySelector('input').addEventListener('change', (e) => {
              state.wbV3Mode = e.target.checked;
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            });
            arSel.after(v3Lab);

            const conciseLab = document.createElement('label');
            conciseLab.className = el.wbOptHand.closest('label').className;
            conciseLab.innerHTML = '<input id="wb3-concise-text-toggle" type="checkbox" checked class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>نص اللوح مختصر (2-4 كلمات)</span>';
            conciseLab.querySelector('input').addEventListener('change', (e) => {
              state.wbConciseText = e.target.checked;
              WB3_rebuildAllPlans();
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            });
            v3Lab.after(conciseLab);

            const styleSel = document.createElement('select');
            styleSel.id = 'wb3-visual-style-select';
            styleSel.className = markerSel.className;
            styleSel.innerHTML = '<option value="auto">أسلوب موحد: مكتبة SVG / سكتش متجانس</option><option value="vector_only">أسلوب موحد: سكتش متجهي نظيف فقط</option><option value="mixed">أسلوب حر (مختلط)</option>';
            styleSel.value = state.wbUnifiedVisualStyle || 'auto';
            styleSel.addEventListener('change', (e) => {
              state.wbUnifiedVisualStyle = e.target.value;
              WB3_rebuildAllPlans();
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            });
            conciseLab.after(styleSel);
          }

          // Live Audio Sync Readiness Badge near Export button
          const expBtn = document.getElementById('wb-btn-export-video');
          if (expBtn && !document.getElementById('wb3-audio-sync-badge')) {
            const syncBadge = document.createElement('div');
            syncBadge.id = 'wb3-audio-sync-badge';
            syncBadge.className = 'w-full mt-2 px-3 py-1.5 rounded-lg border text-[11px] font-bold flex flex-wrap items-center justify-between gap-2';
            expBtn.parentElement.parentElement.after(syncBadge);
            window.WB3_updateAudioSyncBadge = function() {
              const b = document.getElementById('wb3-audio-sync-badge');
              if (!b) return;
              if (state.wbNarrationBuffer) {
                const dur = state.wbNarrationBuffer.duration || state.wbNarrationDuration || 0;
                b.className = 'w-full mt-2 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2';
                b.innerHTML = `<span>✓ الصوت جاهز للمزامنة والتصدير (ملف مرفوع: ${dur.toFixed(1)} ثانية)</span><span class="text-[10px] font-normal text-emerald-700">سيُقسَّم زمن المشاهد تلقائياً على طول التسجيل.</span>`;
              } else if (state.engine === 'ai' && !state.kokoroFailed) {
                b.className = 'w-full mt-2 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2';
                b.innerHTML = '<span>✓ الصوت جاهز للمزامنة والتصدير (محرك Kokoro AI)</span><span class="text-[10px] font-normal text-emerald-700">سيتم توليد الصوت ودمجه داخل ملف الفيديو.</span>';
              } else if (state.wbCaptureTabAudio) {
                b.className = 'w-full mt-2 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-900 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2';
                b.innerHTML = '<span>● تسجيل صوت التبويب مفعّل للتصدير</span><span class="text-[10px] font-normal text-sky-700">تأكد من السماح بمشاركة الصوت عند بدء التصدير.</span>';
              } else {
                b.className = 'w-full mt-2 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2';
                b.innerHTML = '<span>⚠ صوت المتصفح الفوري لا يُسجَّل داخل الفيديو المصدَّر</span><span class="text-[10px] font-normal text-amber-800">للحصول على فيديو ناطق متزامن: فعّل صوت Kokoro AI أو ارفع ملف MP3 / WAV.</span>';
              }
            };
            window.WB3_updateAudioSyncBadge();
            setInterval(window.WB3_updateAudioSyncBadge, 2500);
          }

          const host = el.wbSceneTitleInput?.closest('section, div.rounded-2xl');
          if (host && !document.getElementById('wb3-inspector-panel')) {
            const panel = document.createElement('div');
            panel.id = 'wb3-inspector-panel';
            panel.className = 'mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2';
            panel.innerHTML = `
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-emerald-950">مخرج v3.0 الدلالي (AI + 12 نوع مشهد)</span>
                <span id="wb3-qc-badge" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">جاهز</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label class="block text-[10px] text-emerald-900 font-bold mb-1">نوع المشهد البصري</label>
                  <select id="wb3-scene-type-select" class="w-full rounded-lg border border-emerald-300 bg-white px-2 py-1.5 text-xs">
                    ${WB3_SCENE_TYPES.map(t => `<option value="${t}">${WB3_SCENE_TYPE_LABELS[t] || t}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-[10px] text-emerald-900 font-bold mb-1">الفكرة الرئيسية</label>
                  <div id="wb3-main-idea" class="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs text-[#2C221E] truncate">—</div>
                </div>
              </div>
              <div class="text-[11px] text-emerald-900">
                <span class="font-bold">رسالة المشهد:</span> <span id="wb3-viewer-msg">—</span>
              </div>
              <div class="flex flex-wrap gap-2 pt-1">
                <button id="wb3-btn-ai-sketch" type="button" class="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-[11px] font-bold text-white">توليد رسومات سكتش بالذكاء الاصطناعي (Sketch → Vector)</button>
                <label class="cursor-pointer rounded-lg border border-emerald-400 bg-white hover:bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-900">
                  رفع رسمة سكتش لهذا المشهد
                  <input id="wb3-upload-sketch" type="file" accept="image/*" class="hidden" />
                </label>
              </div>
              <div id="wb3-repo-card" class="mt-3 rounded-xl border border-sky-200 bg-sky-50/90 p-3 space-y-2 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-extrabold text-sky-950">مكتبة مشاهد GitHub SVG (20,000+ رسمة عبر catalog.json)</span>
                  <span id="wb3-repo-status" class="text-[10px] font-bold text-sky-800">${GitHubSceneRepo.items.length ? `محمّل: ${GitHubSceneRepo.items.length} رسمة` : 'غير متصل'}</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <input id="wb3-gh-repo" type="text" dir="ltr" placeholder="رابط GitHub أو owner/repo" value="${GitHubSceneRepo.repo || 'balazser/undraw-svg-collection'}" class="flex-1 min-w-[170px] rounded-lg border border-sky-300 bg-white px-2 py-1 text-[11px] font-en" />
                  <input id="wb3-gh-branch" type="text" dir="ltr" placeholder="main" value="${GitHubSceneRepo.branch || 'main'}" class="w-20 rounded-lg border border-sky-300 bg-white px-2 py-1 text-[11px] font-en" />
                  <button id="wb3-btn-load-repo" type="button" class="rounded-lg bg-sky-700 hover:bg-sky-800 px-2.5 py-1 text-[11px] font-bold text-white">تحميل الفهرس</button>
                  <button id="wb3-btn-apply-repo" type="button" class="rounded-lg bg-indigo-700 hover:bg-indigo-800 px-2.5 py-1 text-[11px] font-bold text-white">جلب رسومات كل المشاهد</button>
                  <label class="cursor-pointer rounded-lg border border-sky-400 bg-white hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900">
                    استيراد مجلد SVG محلي
                    <input id="wb3-local-svg-folder" type="file" webkitdirectory directory multiple accept=".svg" class="hidden" />
                  </label>
                </div>
                <div class="flex flex-wrap gap-1 items-center text-[10px]">
                  <span class="text-sky-900 font-bold">مستودعات جاهزة:</span>
                  <button type="button" data-gh-preset="balazser/undraw-svg-collection" class="wb3-gh-preset px-2 py-0.5 rounded bg-white border border-sky-200 hover:bg-sky-100 font-en">unDraw</button>
                  <button type="button" data-gh-preset="Calinou/humaaans" class="wb3-gh-preset px-2 py-0.5 rounded bg-white border border-sky-200 hover:bg-sky-100 font-en">Humaaans</button>
                  <button type="button" data-gh-preset="Hantuhan/peepstudio" class="wb3-gh-preset px-2 py-0.5 rounded bg-white border border-sky-200 hover:bg-sky-100 font-en">Open Peeps</button>
                  <button type="button" data-gh-preset="NK2552003/Iconoodle" class="wb3-gh-preset px-2 py-0.5 rounded bg-white border border-sky-200 hover:bg-sky-100 font-en">Iconoodle</button>
                </div>
                <div class="flex flex-wrap gap-1.5 items-center">
                  <input id="wb3-repo-search" type="text" dir="ltr" placeholder="بحث يدوي في المستودع لهذا المشهد (مثال: stressed desk)..." class="flex-1 min-w-[180px] rounded-lg border border-sky-200 bg-white px-2 py-1 text-[11px] font-en" />
                  <button id="wb3-btn-repo-search" type="button" class="rounded-lg border border-sky-300 bg-white hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900">بحث</button>
                </div>
                <div id="wb3-repo-alts" class="flex flex-wrap gap-1.5"></div>
              </div>
            `;
            host.appendChild(panel);
            const _repoCard = panel.querySelector('#wb3-repo-card');
            const _aiPanel = document.getElementById('wb-gemini-panel');
            if (_repoCard && _aiPanel && _aiPanel.parentElement) {
              _aiPanel.after(_repoCard);
            }
            panel.querySelector('#wb3-scene-type-select').addEventListener('change', (e) => {
              const sc = state.wbScenes[state.wbCurrentSceneIdx];
              if (!sc) return;
              sc.v3TypeOverride = e.target.value;
              sc.v3Plan = ArtDirectorV3.buildScenePlan(sc, state.wbCurrentSceneIdx, state.wbScenes.length, '', WB.W || 1280, WB.H || 720);
              WB3_updateInspector();
              previewSceneInstant(state.wbCurrentSceneIdx);
            });
            panel.querySelector('#wb3-btn-ai-sketch')?.addEventListener('click', async () => {
              if (!state.wbScenes.length) { showToast('أنشئ المشاهد أولاً.', 'warning'); return; }
              const btn = panel.querySelector('#wb3-btn-ai-sketch');
              btn.disabled = true;
              let ok = 0;
              for (let i = 0; i < state.wbScenes.length; i++) {
                btn.textContent = `جاري تحويل المشهد ${i + 1}/${state.wbScenes.length} إلى سكتش...`;
                if (await SketchTracerEngine.generateAiSketchForScene(state.wbScenes[i])) ok++;
              }
              btn.disabled = false;
              btn.textContent = 'توليد رسومات سكتش بالذكاء الاصطناعي (Sketch → Vector)';
              previewSceneInstant(state.wbCurrentSceneIdx || 0);
              showToast(ok > 0 ? `تم تحويل ${ok} مشهداً إلى رسومات يدوية مترابطة!` : 'تعذر الاتصال بخدمة الصور؛ يمكنك رفع رسمة سكتش يدوياً.', ok > 0 ? 'success' : 'warning');
            });
            panel.querySelector('#wb3-upload-sketch')?.addEventListener('change', (e) => {
              const file = e.target.files?.[0];
              const sc = state.wbScenes[state.wbCurrentSceneIdx];
              if (!file || !sc) return;
              const img = new Image();
              img.onload = () => {
                sc.tracedImage = img;
                sc.tracedStrokes = SketchTracerEngine.traceImageToStrokes(img);
                previewSceneInstant(state.wbCurrentSceneIdx);
                showToast(`تم استخراج ${sc.tracedStrokes.length} مسار رسم يدوي من الصورة!`, 'success');
              };
              img.src = URL.createObjectURL(file);
            });

            const renderRepoAlts = (matches) => {
              const box = document.querySelector('#wb3-repo-alts');
              if (!box) return;
              box.innerHTML = '';
              const sc = state.wbScenes[state.wbCurrentSceneIdx];
              (matches || []).slice(0, 6).forEach((m) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                const active = sc && sc.repoSvgPath === m.p;
                btn.className = `px-2 py-1 rounded border text-[10px] font-en truncate max-w-[170px] ${active ? 'bg-sky-700 text-white border-sky-700' : 'bg-white text-sky-900 border-sky-200 hover:bg-sky-100'}`;
                btn.title = m.p;
                btn.textContent = m.p.split('/').pop().replace(/\.svg$/i, '');
                btn.addEventListener('click', async () => {
                  if (!sc) return;
                  const ok = await GitHubSceneRepo.applyToScene(sc, m.p);
                  if (ok) {
                    const svgTemplates = new Set(['hero_visual', 'visual_bullets', 'stat_with_visual', 'wrong_belief_cross']);
                    if (!svgTemplates.has(sc.aiLayoutTemplate)) sc.aiLayoutTemplate = 'hero_visual';
                    if (typeof ArtDirectorV3 !== 'undefined') {
                      sc.v3Plan = ArtDirectorV3.buildScenePlan(sc, state.wbCurrentSceneIdx, state.wbScenes[state.wbCurrentSceneIdx - 1]?.v3Plan?.sceneType);
                    }
                    previewSceneInstant(state.wbCurrentSceneIdx);
                    renderRepoAlts(matches);
                    showToast(`تم تطبيق: ${m.p}`, 'success');
                  }
                });
                box.appendChild(btn);
              });
            };
            window._wb3RenderRepoAlts = renderRepoAlts;

            document.querySelector('#wb3-btn-load-repo')?.addEventListener('click', async () => {
              const rInput = document.querySelector('#wb3-gh-repo');
              const bInput = document.querySelector('#wb3-gh-branch');
              const r = rInput?.value;
              const b = bInput?.value || 'main';
              const st = document.querySelector('#wb3-repo-status');
              const parsed = GitHubSceneRepo.saveSettings(r, b);
              if (rInput && parsed.repo) rInput.value = parsed.repo;
              if (bInput && parsed.branch) bInput.value = parsed.branch;
              if (st) st.textContent = 'جاري تحميل فهرس الرسومات...';
              try {
                const count = await GitHubSceneRepo.loadCatalog(true);
                if (bInput && GitHubSceneRepo.branch) bInput.value = GitHubSceneRepo.branch;
                if (st) st.textContent = `محمّل: ${count} رسمة`;
                showToast(`تم تحميل فهرس المستودع (${count} رسمة SVG)!`, 'success');
              } catch (err) {
                if (st) st.textContent = 'فشل تحميل الرسوم';
                showToast(err.message, 'error');
              }
            });

            document.querySelector('#wb3-btn-apply-repo')?.addEventListener('click', async () => {
              if (!state.wbScenes.length) { showToast('أنشئ المشاهد أولاً.', 'warning'); return; }
              const r = document.querySelector('#wb3-gh-repo')?.value;
              const b = document.querySelector('#wb3-gh-branch')?.value || 'main';
              if (r) GitHubSceneRepo.saveSettings(r, b);
              const btn = document.querySelector('#wb3-btn-apply-repo');
              btn.disabled = true;
              try {
                const ok = await GitHubSceneRepo.applyToAllScenes((cur, tot) => {
                  btn.textContent = `جاري الجلب ${cur}/${tot}...`;
                });
                const st = document.querySelector('#wb3-repo-status');
                if (st && GitHubSceneRepo.items.length) st.textContent = `محمّل: ${GitHubSceneRepo.items.length} رسمة`;
                previewSceneInstant(state.wbCurrentSceneIdx || 0);
                WB3_updateInspector();
                showToast(`تم جلب ورسم ${ok} مشهداً من المستودع!`, 'success');
              } catch (err) {
                showToast(err.message, 'error');
              } finally {
                btn.disabled = false;
                btn.textContent = 'جلب رسومات كل المشاهد';
              }
            });

            document.querySelectorAll('.wb3-gh-preset').forEach((pBtn) => {
              pBtn.addEventListener('click', () => {
                const rInput = document.querySelector('#wb3-gh-repo');
                const bInput = document.querySelector('#wb3-gh-branch');
                if (rInput) rInput.value = pBtn.getAttribute('data-gh-preset') || '';
                if (bInput) bInput.value = 'main';
                document.querySelector('#wb3-btn-load-repo')?.click();
              });
            });

            document.querySelector('#wb3-local-svg-folder')?.addEventListener('change', async (e) => {
              const files = e.target.files;
              if (!files || !files.length) return;
              const st = document.querySelector('#wb3-repo-status');
              if (st) st.textContent = 'جاري قراءة ملفات SVG المحلية...';
              const count = await GitHubSceneRepo.loadLocalFiles(files);
              if (count > 0) {
                if (st) st.textContent = `مجلد محلي: ${count} رسمة`;
                showToast(`تم استيراد ${count} رسمة SVG من جهازك بنجاح!`, 'success');
              } else {
                if (st) st.textContent = 'لم يتم العثور على SVG';
                showToast('المجلد المختار لا يحتوي على ملفات .svg صالحة.', 'warning');
              }
            });

            document.querySelector('#wb3-btn-repo-search')?.addEventListener('click', () => {
              const q = document.querySelector('#wb3-repo-search')?.value || '';
              const matches = GitHubSceneRepo.search(q, 6);
              const sc = state.wbScenes[state.wbCurrentSceneIdx];
              if (sc) sc.repoMatches = matches;
              renderRepoAlts(matches);
              if (!matches.length) showToast('لا توجد نتائج مطابقة في الفهرس.', 'info');
            });
          }
        } catch (err) {
          console.warn('WB3 UI init:', err);
        }
      })();


// Auto-select view from URL query (?mode=audio or ?mode=whiteboard)
try {
  const _p2aMode = new URLSearchParams(window.location.search).get('mode');
  if (_p2aMode === 'audio' && typeof switchMainView === 'function') {
    switchMainView('audio');
  } else if (_p2aMode === 'whiteboard' && typeof switchMainView === 'function') {
    switchMainView('whiteboard');
  }
} catch (_) { if (window.p2aLogError) p2aLogError('05-ai-director', _); }
