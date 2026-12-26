      // ==================== WHITEBOARD VIDEO STUDIO (SHA5BATA-STYLE SYNCED ENGINE) ====================
      // =====================================================================
      //  WHITEBOARD ENGINE v2
      //  - لوحات (Boards) تضم عدة مشاهد بترتيب عشوائي، ولا يُمسح شيء بين المشاهد
      //  - عند امتلاء اللوحة تُفتح لوحة جديدة بانتقال انزلاقي
      //  - أيقونات محلية (Lucide + Tabler من GitHub) تُرسم بخط القلم مع تلوين خفيف
      // =====================================================================
      const WB = {
        W: 1280, H: 720, ICONS: null, TOK: null, packReady: null, fontsReady: null,
        svgBox: null, geom: new Map(), used: new Set(), handPos: null, token: 0, boards: []
      };
      state.wbShowSubs = false;
      state.wbIconStyle = 'doodle';
      const ACCENTS = ['#F59E0B', '#14B8A6', '#EC4899', '#3B82F6', '#22C55E', '#EF4444', '#8B5CF6'];
      const CONCEPTS = [
        [/cycl|bicycle|bike|peloton|tour de france/i, 'bicycle bicycle-road'],
        [/transformer|encoder|decoder/i, 'transformer-block neural-network brain'],
        [/attention|focus|concentrat/i, 'magnet-focus eye focus target'],
        [/neural|deep learning|machine learning|\bmodel/i, 'neural-network brain cpu'],
        [/compound|exponential|37 times|percent better/i, 'compound-growth stairs-progress trending'],
        [/olympic|paralympic|medal|podium|champion|won /i, 'olympic-podium 1st-place-medal trophy'],
        [/habit|routine|repeat|daily|consisten|system/i, 'habit-loop compound-growth stairs-progress checklist-board'],
        [/paper|research|study|abstract|citation/i, 'research-paper book'],
        [/funnel|filter|pipeline|workflow|process/i, 'workflow-pipeline data-funnel'],
        [/atomic|atom|physics|nucleus/i, 'atomic-orbit'],
        [/audio|voice|sound|speech|podcast/i, 'audio-waveform microphone'],
        [/layer|encoder|decoder|architecture|stack/i, 'layers stack'],
        [/sequence|token|translat|language|sentence/i, 'language message text'],
        [/parallel|fast|speed|quick|accelerat|efficien|faster/i, 'rocket bolt gauge'],
        [/train|learn|study|educat|school|student/i, 'school book bulb'],
        [/result|score|accura|perform|benchmark|improv|growth|increase|better/i, 'chart increasing trending'],
        [/data|dataset|database|information/i, 'database'],
        [/\btime\b|hour|minute|\bday|year|schedule|week|month/i, 'clock calendar'],
        [/habit|routine|repeat|daily|consisten|system/i, 'repeat refresh calendar'],
        [/goal|target|aim|objective|conclu/i, 'target flag'],
        [/idea|insight|propos|innovat|creativ|concept/i, 'bulb lightbulb sparkles'],
        [/win|trophy|champion|victory|medal|award|olympic|success/i, 'trophy medal'],
        [/bicycle|cycling|\bbike/i, 'bike bicycle'],
        [/money|cost|price|invest|bank|saving|wealth|dollar|econom/i, 'coin cash wallet'],
        [/people|team|coach|group|human|person|communit|social/i, 'users group'],
        [/health|exercise|gym|sport|body|muscle|fitness|heart/i, 'heart barbell run'],
        [/food|\beat|diet|nutrition|meal/i, 'apple salad'],
        [/sleep|rest\b|fatigue|tired/i, 'moon bed'],
        [/secur|safe|protect|privacy|risk/i, 'shield lock'],
        [/computer|software|code|program|algorithm|comput/i, 'code cpu terminal'],
        [/audio|listen|sound|voice|speech|podcast|music/i, 'headphones microphone'],
        [/\bread|\bbook|reading/i, 'book reading'],
        [/think|mind|memory|cognit|brain|thought/i, 'brain bulb'],
        [/compar|versus|differen|worse/i, 'scale arrows'],
        [/problem|challeng|issue|limit|bottleneck|error|fail/i, 'alert triangle puzzle'],
        [/solution|solv|\bfix|method|approach|technique/i, 'tool wrench puzzle'],
        [/world|global|countr|international/i, 'globe world'],
        [/energy|power|electric|battery/i, 'bolt battery'],
        [/plant|nature|environment|climate|tree|green/i, 'leaf tree'],
        [/medical|doctor|patient|disease|clinical|drug/i, 'stethoscope pill'],
        [/change|transform|shift|evolv/i, 'refresh arrows'],
        [/small|tiny|marginal|compound|percent|1%/i, 'trending percent'],
        [/step|process|workflow|pipeline|stage/i, 'route list check'],
        [/path|journey|direction|navigat|road/i, 'route compass map'],
        [/start|begin|launch|introduc/i, 'rocket flag'],
        [/secret|hidden|discover|explor|\bfind/i, 'search compass'],
        [/connect|link|relation/i, 'link network'],
        [/measur|metric|count|number|calculat/i, 'ruler calculator']
      ];
      const GENERIC_ICONS = ['light-bulb', 'bulb', 'sparkles', 'puzzle-piece', 'compass', 'rocket', 'open-book', 'direct-hit', 'key', 'star'];
      const LAYOUTS = {
        1: [[[0, 0, 1, 1]]],
        2: [[[0, 0, .5, 1], [.5, 0, .5, 1]]],
        3: [
          [[0, 0, .33, 1], [.335, 0, .33, 1], [.67, 0, .33, 1]],
          [[0, 0, .5, 1], [.5, 0, .5, .5], [.5, .5, .5, .5]],
          [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, 1, .5]]
        ],
        4: [
          [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]],
          [[0, 0, .25, 1], [.25, 0, .25, 1], [.5, 0, .25, 1], [.75, 0, .25, 1]],
          [[0, 0, .4, 1], [.4, 0, .3, .5], [.7, 0, .3, .5], [.4, .5, .6, .5]]
        ],
        5: [
          [[0, 0, .33, .5], [.33, 0, .34, .5], [.67, 0, .33, .5], [.08, .5, .42, .5], [.5, .5, .42, .5]],
          [[0, 0, .5, .5], [.5, 0, .25, .5], [.75, 0, .25, .5], [0, .5, .34, .5], [.34, .5, .66, .5]]
        ]
      };

      const wbClamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
      const wbSleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const wbEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const wbHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
      const wbRng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const wbTitleCase = (s) => s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
      const wbStem = (w) => {
        w = String(w).toLowerCase();
        if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
        if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
        if (w.length > 4 && /es$/.test(w)) return w.slice(0, -2);
        if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
        return w;
      };

      // ---------- Icon pack (offline) ----------
      function wbBuiltinIcons() {
        const out = [];
        Object.entries(BUILTIN_SVGS).forEach(([name, svg]) => {
          const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
          const ds = [];
          doc.querySelectorAll('path').forEach((p) => ds.push(p.getAttribute('d')));
          doc.querySelectorAll('circle').forEach((c) => {
            const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'), r = +c.getAttribute('r');
            ds.push(`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`);
          });
          out.push({ key: name, name, kind: 'l', tags: [name], ds });
        });
        return out;
      }

      async function wbUnpack(id) {
        let b64 = '';
        const inlineEl = document.getElementById(id);
        if (inlineEl && inlineEl.textContent.trim()) {
          b64 = inlineEl.textContent.trim();
        } else {
          const resp = await fetch(`./assets/packs/${id}.b64`);
          if (!resp.ok) throw new Error(`Failed to load ${id}: ${resp.status}`);
          b64 = (await resp.text()).trim();
        }
        const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
        return JSON.parse(await new Response(stream).text());
      }

      function loadIconPack() {
        if (WB.packReady) return WB.packReady;
        WB.packReady = (async () => {
          let icons = [];
          try {
            const arr = await wbUnpack('wb-icon-pack');
            icons = arr.map(([name, tags, ds]) => ({ key: name, name, kind: 'l', tags: tags ? tags.toLowerCase().split(' ') : [], ds }));
          } catch (e) { icons = wbBuiltinIcons(); }
          try {
            const arr2 = await wbUnpack('wb-doodle-pack');
            arr2.forEach(([name, tags, fills, lines]) => icons.push({ key: 'd:' + name, name, kind: 'd', tags: tags.toLowerCase().split(' '), fills, lines, ds: lines.map((l) => l[0]) }));
          } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          WB.ICONS = icons;
          WB.TOK = icons.map((ic) => ({
            n: new Set(ic.name.split('-').map(wbStem)),
            nCount: ic.name.split('-').length,
            t: new Set(ic.tags.flatMap((x) => x.split(/[-\s]/)).map(wbStem).filter((x) => x.length > 1))
          }));
          WB.byName = new Map(icons.map((ic) => [ic.key, ic]));
        })();
        return WB.packReady;
      }

      function searchIcons(qw, limit = 8, style) {
        style = style || state.wbIconStyle || 'mixed';
        const N = WB.ICONS.length;
        const scores = new Float32Array(N);
        qw.forEach(([word, wt]) => {
          const q = wbStem(word);
          if (q.length < 2) return;
          for (let i = 0; i < N; i++) {
            const tk = WB.TOK[i];
            let s = 0;
            if (tk.n.has(q)) s += 10;
            else if (q.length >= 4) {
              for (const x of tk.n) { if (x.length >= 4 && (x.startsWith(q) || q.startsWith(x))) { s += 4; break; } }
            }
            if (tk.t.has(q)) s += 4;
            if (WB.ICONS[i].name === word.toLowerCase()) s += 4;
            if (s) scores[i] += s * wt;
          }
        });
        const idx = [];
        for (let i = 0; i < N; i++) {
          if (scores[i] <= 0) continue;
          const ic = WB.ICONS[i];
          if (style === 'line' && ic.kind === 'd') continue;
          let sc = scores[i] / (1 + 0.3 * (WB.TOK[i].nCount - 1));
          if (style === 'doodle' && ic.kind === 'l') sc *= 0.6;
          scores[i] = sc;
          idx.push(i);
        }
        idx.sort((a, b) => scores[b] - scores[a]);
        return idx.slice(0, limit).map((i) => ({ ...WB.ICONS[i], _matchScore: scores[i] }));
      }

      function iconThumbSvg(ic, px, color) {
        if (ic.kind === 'd') {
          return `<svg viewBox="0 0 72 72" width="${px}" height="${px}">${ic.fills.map(([d, f, st, w]) => `<path d="${d}" fill="${f || 'none'}"${st ? ` stroke="${st}" stroke-width="${w}"` : ''}/>`).join('')}<g fill="none" stroke="#2C221E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic.lines.map(([d]) => `<path d="${d}"/>`).join('')}</g></svg>`;
        }
        return `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${color || '#2C221E'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ic.ds.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
      }

      // ==================== v41 ULTIMATE ENGINE ====================
      // 1. Pre-sampled SVG Geometry Cache (zero DOM getPointAtLength per frame)
      function getGeom(ic) {
        if (!ic) return null;
        let g = WB.geom.get(ic.key);
        if (g) return g;
        const NS = 'http://www.w3.org/2000/svg';
        if (!WB.svgBox) {
          WB.svgBox = document.createElement('div');
          WB.svgBox.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:24px;height:24px;visibility:hidden;pointer-events:none;';
          document.body.appendChild(WB.svgBox);
        }
        const isD = ic.kind === 'd';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', isD ? '0 0 72 72' : '0 0 24 24');
        WB.svgBox.appendChild(svg);
        g = { paths: [], lens: [], samples: [], widths: [], closed: [], total: 0, vb: isD ? 72 : 24, fills: [] };
        const lines = isD ? ic.lines : ic.ds.map((d) => [d, 0]);
        lines.forEach(([d, w]) => {
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('d', d);
          svg.appendChild(p);
          let len = 0;
          try { len = p.getTotalLength(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          if (!(len > 0.05)) return;
          const a = p.getPointAtLength(0), b = p.getPointAtLength(len);
          const steps = Math.min(44, Math.max(10, Math.ceil(len * (isD ? 0.6 : 1.5))));
          const pts = new Array(steps + 1);
          for (let s = 0; s <= steps; s++) {
            const pt = p.getPointAtLength((len * s) / steps);
            pts[s] = { x: pt.x, y: pt.y };
          }
          g.paths.push(new Path2D(d));
          g.lens.push(len);
          g.samples.push(pts);
          g.widths.push(w);
          g.closed.push(/[zZ]/.test(d) || Math.hypot(a.x - b.x, a.y - b.y) < 0.05);
          g.total += len;
        });
        if (isD) g.fills = ic.fills.map(([d, fill, stroke, sw]) => ({ p: new Path2D(d), fill, stroke, sw }));
        WB.geom.set(ic.key, g);
        return g;
      }

      function ensureFonts() {
        if (!WB.fontsReady) {
          const loads = ['700 60px "Caveat"', '400 36px "Patrick Hand"', '600 24px "Inter"'].map((f) => document.fonts.load(f, 'Abc').catch(() => {}));
          WB.fontsReady = Promise.race([Promise.all(loads), wbSleep(2500)]);
        }
        return WB.fontsReady;
      }

      // 2. Intelligent Storyboard Engine
      const StoryboardEngine = {
        detectGenre(fullText) {
          const t = fullText.toLowerCase();
          if (/\b(cell|organ|heart|brain|blood|muscle|oxygen|anatomy|immune|neuron|dna|body|lung)\b/i.test(t)) return 'medical';
          if (/\b(money|invest|compound|market|inflation|bank|economy|stock|return|profit|wealth|budget|asset)\b/i.test(t)) return 'economic';
          if (/\b(century|empire|war|ancient|dynasty|revolution|king|timeline|era|treaty|discovered in \d{3,4})\b/i.test(t)) return 'historical';
          if (/\b(neural|transformer|algorithm|model|architecture|system|server|cloud|network|protocol|quantum|experiment)\b/i.test(t)) return 'scientific';
          if (isStoryText(fullText)) return 'story';
          return 'educational';
        },

        classifyRole(text, idx, total) {
          const t = text.toLowerCase();
          if (idx === 0 && total >= 3) return 'hook_intro';
          if (idx === total - 1 && total >= 3 && /\b(therefore|thus|conclusion|finally|summary|ultimately|focus on|remember)\b/i.test(t)) return 'conclusion_takeaway';
          if (/\d[\d.,]*\s?(%|percent|x|times|billion|million|thousand)|\b(growth|increase|doubled|tripled|rate|ratio)\b/i.test(t)) return 'statistic_kpi';
          if (/\b(versus|vs\.?|unlike|however|instead|rather than|compared to|whereas|on the other hand|but)\b/i.test(t)) return 'comparison_vs';
          if (/\b(in \d{3,4}|century|era|year|decade|before|afterward|meanwhile|eventually|first|then|next|finally)\b/i.test(t)) return 'timeline_event';
          if (/\b(architecture|layer|network|pipeline|server|database|cloud|engine|module|component|system|hardware)\b/i.test(t)) return 'system_architecture';
          if (/\b(step|process|workflow|method|how to|starts with|leads to|causes|produces|converts)\b/i.test(t)) return 'process_step';
          if (/["“”«»]|\b(whispered|walked|smiled|forest|castle|moon|lantern|owl|eyes|heart)\b/i.test(t)) return 'story_action';
          return 'concept_explain';
        },

        analyzeSceneText(text) {
          const words = text.replace(/[^\p{L}\p{N}%\-' ]/gu, ' ').split(/\s+/).filter(Boolean);
          const arStop = new Set(['من','في','على','إلى','عن','مع','هذا','هذه','التي','الذي','كان','كانت','أن','إن','ثم','أو','كما','بين','كل','بعد','قبل','حتى','عند','لها','له','بها']);
          const isContent = (w) => w.length >= 3 && !STOP_WORDS.has(w.toLowerCase()) && !arStop.has(w);
          let best = -1, bestScore = -1;
          words.forEach((w, i) => {
            if (!isContent(w)) return;
            let s = Math.min(w.length, 11);
            if (/^[A-Z]/.test(w) && i > 0) s += 3;
            if (/\d/.test(w)) s += 3;
            s -= i * 0.05;
            if (s > bestScore) { bestScore = s; best = i; }
          });
          let key = '';
          if (best >= 0) {
            const parts = [words[best]];
            if (best > 0 && isContent(words[best - 1])) parts.unshift(words[best - 1]);
            if (best + 1 < words.length && isContent(words[best + 1]) && parts.length < 3) parts.push(words[best + 1]);
            key = wbTitleCase(parts.join(' ')).slice(0, 34);
          } else key = wbTitleCase(words.slice(0, 3).join(' ')) || 'Key Concept';

          const m = text.match(/(\d[\d.,]*\s?(?:%|percent|x|times|hours?|days?|years?|minutes?|seconds?|BLEU|points?|medals?|billion|million)?)(\s+[A-Za-z]+){0,1}/i);
          let detail = '';
          if (m) detail = m[0].trim().replace(/[.,;:!?]+$/, '').trim();
          const kl = key.toLowerCase(), dl = detail.toLowerCase();
          if (!detail || (detail.length < 2 && !/%/.test(detail)) || kl.includes(dl)) detail = '';
          if (!detail) {
            const cw = words.filter((w) => isContent(w) && !kl.includes(w.toLowerCase())).slice(0, 4);
            if (cw.length >= 2) detail = cw.join(' ');
          }

          const qw = [];
          key.toLowerCase().split(/\s+/).forEach((w) => qw.push([w, 2.2]));
          const seen = new Set(key.toLowerCase().split(/\s+/));
          words.filter(isContent).slice(0, 12).forEach((w) => {
            const lw = w.toLowerCase();
            if (!seen.has(lw)) { seen.add(lw); qw.push([lw, 0.7]); }
          });
          CONCEPTS.forEach(([re, extra]) => { if (re.test(text)) extra.split(' ').forEach((w) => qw.push([w, 1.8])); });
          const numMatch = text.match(/(\d[\d.,]*)/);
          const numVal = numMatch ? parseFloat(numMatch[1].replace(/,/g, '')) : null;
          const yearMatch = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
          return { key, detail, qw, numVal, year: yearMatch ? yearMatch[1] : null };
        },

        segmentSentences(sents) {
          const rawChunks = [];
          let heading = '';
          sents.forEach((s) => {
            if (s.length < 48 && !/[.!?؟]$/.test(s) && sents.length > 1) { heading = s.replace(/[:]+$/, ''); return; }
            splitLongSentence(s).forEach((part) => {
              const wc = part.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
              if (wc >= 2) rawChunks.push({ text: part.replace(/\s+([.,;:!?،؛؟])/g, '$1'), heading });
            });
          });
          const merged = [];
          for (let i = 0; i < rawChunks.length; i++) {
            const cur = rawChunks[i];
            const wc = cur.text.split(/\s+/).length;
            if (wc < 7 && i + 1 < rawChunks.length && (rawChunks[i + 1].text.split(/\s+/).length + wc) <= 28) {
              merged.push({ text: cur.text + ' ' + rawChunks[i + 1].text, heading: cur.heading || rawChunks[i + 1].heading });
              i++;
            } else {
              merged.push(cur);
            }
          }
          return merged;
        }
      };

      // 3. Visual Style Engine
      const VISUAL_STYLES = ['whiteboard', 'educational', 'cinematic', 'storytelling', 'infographic', 'isometric'];
      const BOARD_TRANSITIONS = ['slideLeft', 'zoomThrough', 'wipeReveal', 'flipBook', 'crossFadePan'];

      const VisualStyleEngine = {
        pickBoardStyle(board, boardIdx, genre, prevStyle) {
          const mode = state.wbStudioMode || 'auto';
          if (mode === 'story') return 'storytelling';
          if (mode === 'whiteboard' && (!state.wbVisualStyle || state.wbVisualStyle === 'auto')) return 'whiteboard';
          if (state.wbVisualStyle && state.wbVisualStyle !== 'auto') return state.wbVisualStyle;

          const roles = board.scenes.map((si) => state.wbScenes[si]?.role || 'concept_explain');
          const has = (r) => roles.includes(r);
          const candidates = [];
          if (genre === 'story' || has('story_action')) candidates.push('storytelling');
          if (has('statistic_kpi') || has('comparison_vs') || has('timeline_event') || genre === 'economic') candidates.push('infographic');
          if (has('system_architecture') || genre === 'scientific') candidates.push('isometric');
          if (has('hook_intro') || has('conclusion_takeaway')) candidates.push('cinematic');
          if (genre === 'medical' || genre === 'educational' || has('process_step')) candidates.push('educational', 'whiteboard');
          if (!candidates.length) candidates.push('whiteboard', 'educational', 'infographic', 'cinematic');

          const varied = candidates.filter((s) => s !== prevStyle);
          if (varied.length) return varied[boardIdx % varied.length];
          return candidates[0];
        }
      };

      // 4. Scene Design Engine
      const SceneDesignEngine = {
        pickLayoutTemplate(board, boardIdx, prevTpl) {
          if (state.wbTemplateMode && state.wbTemplateMode !== 'auto') return state.wbTemplateMode;
          const style = board.visualStyle || 'whiteboard';
          const n = board.scenes.length;
          const roles = board.scenes.map((si) => state.wbScenes[si]?.role || '');
          if (style === 'storytelling') return 'full_bleed_story';
          if (style === 'cinematic') return n === 1 ? 'hero_center' : 'asymmetric_bento';
          if (style === 'isometric') return n >= 2 ? 'connected_flow' : 'hero_center';
          if (roles.includes('comparison_vs') && n >= 2) return 'split_versus';
          if (roles.includes('timeline_event') && n >= 2) return 'timeline_ribbon';
          if (roles.includes('statistic_kpi')) return 'chart_kpi';
          if (n >= 3 && prevTpl !== 'radial_mindmap') return 'radial_mindmap';
          const pool = ['hero_center', 'rtl_sequence', 'pinboard', 'quote_spotlight', 'asymmetric_bento'].filter((t) => t !== prevTpl);
          return pool[(boardIdx + board.seed) % pool.length];
        }
      };


      function splitLongSentence(s) {
        const words = s.split(/\s+/);
        if (words.length <= 26) return [s];
        const re = /[,;:]\s+|\s+(?=(?:which|while|and|but|that|where|because|so)\s)/g;
        let m, best = null, bestD = 1e9;
        const mid = s.length / 2;
        while ((m = re.exec(s))) {
          const pos = m.index + m[0].length;
          const l = s.slice(0, pos).trim().split(/\s+/).length, r = s.slice(pos).trim().split(/\s+/).length;
          if (l < 8 || r < 8) continue;
          const d = Math.abs(pos - mid);
          if (d < bestD) { bestD = d; best = pos; }
        }
        if (best == null) return [s];
        return [s.slice(0, best).trim().replace(/[,;:]$/, '') + '.', s.slice(best).trim().replace(/^[a-z]/, (c) => c.toUpperCase())];
      }

      function iconAllowed(x, text) {
        const neg = /decreas|declin|drop|falls?\b|reduc|worse|loss|failure|failed/i.test(text);
        const money = /money|cost|price|\$|dollar|invest|bank|econom|pay|salary|wealth|euro|yen|financ|profit/i.test(text);
        if (!neg && /decreas|declin|down|negative|fail|sad|cry/.test(x.name)) return false;
        if (!money && /yen|euro|pound|dollar|rupee|currency|banknote|money|coin|credit|bank/.test(x.name)) return false;
        if (x.name === 'calendar' && !/\b(calendar|schedule|month|week|year|date|appointment)\b/i.test(text)) return false;
        return true;
      }

      function pickIcon(scene) {
        const enriched = (scene.visualKeywords || []).flatMap((w) => String(w).toLowerCase().split(/[^a-z0-9-]+/)).filter((w) => w.length > 2).map((w) => [w, 3.2]);
        const base = [...(scene.qw || []), ...enriched];
        const top = searchIcons(base, 24).filter((x) => iconAllowed(x, scene.text)).slice(0, 12);
        // Reject weak lexical coincidences instead of assigning a confidently wrong drawing.
        let ic = top.find((x) => x._matchScore >= 5 && !WB.used.has(x.key)) || top.find((x) => x._matchScore >= 5);
        if (!ic) ic = top.find((x) => !WB.used.has(x.key) && x._matchScore >= 2.5) || top.find((x) => x._matchScore >= 2.5);
        if (!ic) {
          const gk = GENERIC_ICONS.map((n) => (state.wbIconStyle === 'line' ? n : 'd:' + n)).concat(GENERIC_ICONS).find((k) => WB.byName.has(k) && !WB.used.has(k));
          ic = WB.byName.get(gk) || WB.ICONS[0];
        }
        WB.used.add(ic.key);
        scene.iconName = ic.key;
        scene.alts = top.map((x) => x.key);
        scene.icon2 = null;
        const idx = WB.ICONS.findIndex((x) => x.key === ic.key);
        const own = new Set(idx >= 0 ? [...WB.TOK[idx].n, ...WB.TOK[idx].t] : []);
        const qw2 = scene.qw.filter(([w]) => !own.has(wbStem(w)));
        if (qw2.length) {
          const t2 = searchIcons(qw2, 10).filter((x) => iconAllowed(x, scene.text) && x.key !== ic.key && x.name !== ic.name && !WB.used.has(x.key));
          if (t2[0]) { scene.icon2 = t2[0].key; WB.used.add(t2[0].key); }
        }
        scene.pair = !!scene.icon2 && wbRng(scene.seed + 5)() < 0.6;
      }

      function computeBoardSlots(board) {
        const rng = wbRng(board.seed);
        const n = board.scenes.length;
        const tplName = board.template || 'asymmetric_bento';
        const R = { x: 48, y: 126, w: 1184, h: state.wbShowSubs ? 470 : 546 };
        let slots = [];

        if (state.wbReferenceLook) {
          const count=Math.min(n,4), left=56, right=56, top=112, bottom=34, gx=26, gy=24;
          const cw=(WB.W-left-right-gx)/2, ch=(WB.H-top-bottom-gy)/2;
          const pos=[[left,top],[left+cw+gx,top],[left,top+ch+gy],[left+cw+gx,top+ch+gy]];
          slots=Array.from({length:count},(_,i)=>({x:pos[i][0],y:pos[i][1],w:cw,h:ch,rot:0,jx:0,jy:0,cardStyle:'reference'}));
          board.slots=slots; return;
        }

        // Freeform composition: distribute floating illustrations across the whole canvas,
        // never constrain them to cards, and avoid the old RTL/right-edge template for English.
        if (state.wbFreeform !== false) {
          const top = state.wbShowSubs ? 138 : 132;
          const usableH = state.wbShowSubs ? 455 : 510;
          const make = (x, y, w, h) => ({ x, y, w, h, rot: 0, jx: 0, jy: 0, cardStyle: 'freeform' });
          if (n <= 1) {
            slots = [make(70, top, 1140, usableH)];
          } else if (n === 2) {
            const gap = 54, margin = 58, w = (WB.W - margin * 2 - gap) / 2;
            slots = [make(margin, top, w, usableH), make(margin + w + gap, top, w, usableH)];
          } else if (n === 3) {
            const gap = 28, margin = 42, w = (WB.W - margin * 2 - gap * 2) / 3;
            slots = [0, 1, 2].map((k) => make(margin + k * (w + gap), top + (k === 1 ? 0 : 18), w, usableH - (k === 1 ? 0 : 36)));
          } else {
            const gapX = 48, gapY = 34, margin = 56, w = (WB.W - margin * 2 - gapX) / 2, h = (usableH - gapY) / 2;
            slots = [make(margin, top, w, h), make(margin + w + gapX, top, w, h), make(margin, top + h + gapY, w, h), make(margin + w + gapX, top + h + gapY, w, h)];
          }
          board.slots = slots;
          return;
        }

        if (tplName === 'radial_mindmap' && n >= 3) {
          const cx = R.x + R.w * 0.5, cy = R.y + R.h * 0.5;
          slots.push({ x: cx - 195, y: cy - 135, w: 390, h: 270, rot: 0, jx: 0, jy: 0, cardStyle: 'hub' });
          const satPositions = n === 3
            ? [[0.03, 0.14], [0.68, 0.14]]
            : n === 4
              ? [[0.03, 0.05], [0.68, 0.05], [0.35, 0.62]]
              : [[0.02, 0.04], [0.69, 0.04], [0.02, 0.54], [0.69, 0.54]];
          for (let k = 1; k < n; k++) {
            const [fx, fy] = satPositions[k - 1] || [0.05 + (k % 2) * 0.65, 0.08 + Math.floor(k / 2) * 0.48];
            slots.push({ x: R.x + fx * R.w, y: R.y + fy * R.h, w: R.w * 0.29, h: R.h * 0.42, rot: (rng() - 0.5) * 0.04, jx: 0, jy: 0, cardStyle: 'node' });
          }
        } else if (tplName === 'timeline_ribbon' || tplName === 'connected_flow') {
          const cw = R.w / n;
          for (let k = 0; k < n; k++) {
            const zig = n >= 3 ? (k % 2 === 0 ? 0.04 : 0.22) : 0.10;
            slots.push({
              x: R.x + k * cw + 10, y: R.y + R.h * zig, w: cw - 20, h: R.h * (n >= 3 ? 0.72 : 0.80),
              rot: 0, jx: 0, jy: 0, cardStyle: tplName === 'timeline_ribbon' ? 'step' : 'iso'
            });
          }
        } else if (tplName === 'rtl_sequence') {
          const cw = R.w / n;
          for (let k = 0; k < n; k++) {
            const rx = R.x + (n - 1 - k) * cw + 10;
            slots.push({ x: rx, y: R.y + 18, w: cw - 20, h: R.h - 36, rot: 0, jx: 0, jy: 0, cardStyle: 'step' });
          }
        } else if (tplName === 'split_versus') {
          const rows = Math.ceil(n / 2);
          for (let k = 0; k < n; k++) {
            const c = k % 2, r = Math.floor(k / 2);
            slots.push({
              x: R.x + c * (R.w * 0.52) + 12, y: R.y + r * (R.h / rows) + 10,
              w: R.w * 0.46 - 24, h: (R.h / rows) - 20,
              rot: 0, jx: 0, jy: 0, cardStyle: c === 0 ? 'vsLeft' : 'vsRight'
            });
          }
        } else if (tplName === 'hero_center' || tplName === 'full_bleed_story') {
          if (n === 1 || tplName === 'full_bleed_story') {
            for (let k = 0; k < n; k++) {
              slots.push({ x: R.x + 20, y: R.y + 10, w: R.w - 40, h: R.h - 20, rot: 0, jx: 0, jy: 0, cardStyle: 'hero' });
            }
          } else {
            slots.push({ x: R.x + 10, y: R.y + 10, w: R.w * 0.54 - 20, h: R.h - 20, rot: 0, jx: 0, jy: 0, cardStyle: 'hero' });
            const sh = R.h / (n - 1);
            for (let k = 1; k < n; k++) {
              slots.push({ x: R.x + R.w * 0.55 + 10, y: R.y + (k - 1) * sh + 8, w: R.w * 0.45 - 20, h: sh - 16, rot: 0, jx: 0, jy: 0, cardStyle: 'bento' });
            }
          }
        } else if (tplName === 'pinboard') {
          const cols = n <= 2 ? n : (n === 4 ? 2 : 3);
          const rows = Math.ceil(n / cols);
          const cw = R.w / cols, rh = R.h / rows;
          for (let k = 0; k < n; k++) {
            const c = k % cols, r = Math.floor(k / cols);
            slots.push({
              x: R.x + c * cw + 16, y: R.y + r * rh + 14, w: cw - 32, h: rh - 28,
              rot: (rng() - 0.5) * 0.065, jx: (rng() - 0.5) * 10, jy: (rng() - 0.5) * 8, cardStyle: 'sticky'
            });
          }
        } else if (tplName === 'chart_kpi') {
          if (n === 1) {
            slots.push({ x: R.x + 20, y: R.y + 12, w: R.w - 40, h: R.h - 24, rot: 0, jx: 0, jy: 0, cardStyle: 'chart' });
          } else {
            slots.push({ x: R.x + 12, y: R.y + 12, w: R.w * 0.50 - 20, h: R.h - 24, rot: 0, jx: 0, jy: 0, cardStyle: 'chart' });
            const sh = R.h / (n - 1);
            for (let k = 1; k < n; k++) {
              slots.push({ x: R.x + R.w * 0.51 + 10, y: R.y + (k - 1) * sh + 8, w: R.w * 0.49 - 20, h: sh - 16, rot: 0, jx: 0, jy: 0, cardStyle: 'bento' });
            }
          }
        } else if (tplName === 'quote_spotlight') {
          if (n === 1) {
            slots.push({ x: R.x + 36, y: R.y + 16, w: R.w - 72, h: R.h - 32, rot: 0, jx: 0, jy: 0, cardStyle: 'quote' });
          } else {
            slots.push({ x: R.x + 12, y: R.y + 10, w: R.w - 24, h: R.h * 0.46 - 16, rot: 0, jx: 0, jy: 0, cardStyle: 'quote' });
            const cw = R.w / (n - 1);
            for (let k = 1; k < n; k++) {
              slots.push({ x: R.x + (k - 1) * cw + 12, y: R.y + R.h * 0.48 + 8, w: cw - 24, h: R.h * 0.52 - 18, rot: 0, jx: 0, jy: 0, cardStyle: 'bento' });
            }
          }
        } else {
          const sets = LAYOUTS[n] || LAYOUTS[5];
          const tpl = sets[Math.floor(rng() * sets.length)];
          slots = tpl.map(([fx, fy, fw, fh]) => {
            const pad = 12;
            return {
              x: R.x + fx * R.w + pad, y: R.y + fy * R.h + pad, w: fw * R.w - 2 * pad, h: fh * R.h - 2 * pad,
              rot: (rng() - 0.5) * 0.03, jx: (rng() - 0.5) * 10, jy: (rng() - 0.5) * 8, cardStyle: 'bento'
            };
          }).sort((a, b) => {
            const rowA = Math.round(a.y / 180), rowB = Math.round(b.y / 180);
            return rowA !== rowB ? rowA - rowB : a.x - b.x;
          });
        }
        board.slots = slots;
      }

      function planBoards(scenes, genre) {
        WB.boards = [];
        const rng = wbRng(wbHash(scenes.map((s) => s.text).join('').slice(0, 400)) + 7);
        let pos = 0, prevTpl = '', prevStyle = '';
        while (pos < scenes.length) {
          const remaining = scenes.length - pos;
          let n;
          if (remaining <= 4) n = remaining;
          else if (remaining === 5) n = 3;
          else n = 4;
          const board = { id: WB.boards.length, seed: Math.floor(rng() * 1e9), scenes: [], slots: [], title: '', template: 'asymmetric_bento', visualStyle: 'whiteboard', transition: 'slideLeft', genre };
          for (let k = 0; k < n; k++) { scenes[pos + k].board = board.id; scenes[pos + k].order = k; board.scenes.push(pos + k); }
          const first = scenes[pos], second = scenes[pos + 1];
          board.title = first.heading || (second ? `${first.bullets[0]} & ${second.bullets[0]}` : first.bullets[0]);
          if (board.title.length > 56) board.title = board.title.slice(0, 54) + '…';
          board.scenes.forEach((si) => { scenes[si].title = board.title; });
          board.visualStyle = state.wbReferenceLook ? 'whiteboard' : VisualStyleEngine.pickBoardStyle(board, WB.boards.length, genre, prevStyle);
          prevStyle = board.visualStyle;
          board.template = SceneDesignEngine.pickLayoutTemplate(board, WB.boards.length, prevTpl);
          prevTpl = board.template;
          board.transition = BOARD_TRANSITIONS[WB.boards.length % BOARD_TRANSITIONS.length];
          WB.boards.push(board);
          computeBoardSlots(board);
          pos += n;
        }
      }

      function setBoardTitle(scene, value) {
        const board = WB.boards[scene.board];
        if (!board) { scene.title = value; return; }
        board.title = value;
        board.scenes.forEach((si) => { if (state.wbScenes[si]) state.wbScenes[si].title = value; });
      }

      async function buildWhiteboardScenesFromText() {
        refreshDocumentState();
        const sents = (state.sentences || [])
          .map(s => String(s || '').replace(/\[\s*\d{1,2}:\d{2}\s*[–—-]\s*\d{1,2}:\d{2}\s*\]/g, ' ').replace(/\[\s*Visual\s*Note\s*:[^\]]+\]/gi, ' ').replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        if (sents.length === 0) { showToast('أدخل نصاً إنجليزياً أولاً لتوليد المشاهد', 'warning'); return; }
        await Promise.all([loadIconPack(), ensureFonts()]);
        WB.used.clear();
        const fullText = state.rawText || sents.join(' ');
        const genre = StoryboardEngine.detectGenre(fullText);
        state.wbDocGenre = genre;
        const chunks = StoryboardEngine.segmentSentences(sents);
        const charContinuity = { coat: '#C26D2D', hair: '#2C221E', skin: '#FCD5B5', companionCoat: '#2563EB' };

        const scenes = chunks.map((c, i) => {
          const a = StoryboardEngine.analyzeSceneText(c.text);
          const role = StoryboardEngine.classifyRole(c.text, i, chunks.length);
          const rng = wbRng(wbHash(c.text) + i);
          const sc = {
            i, title: '', heading: c.heading, text: c.text, bullets: [a.key, a.detail].filter(Boolean),
            numVal: a.numVal, year: a.year, role, genre, charContinuity,
            qw: a.qw, iconName: null, icon2: null, pair: false, alts: [], board: 0, order: 0, seed: wbHash(c.text) + i * 31,
            accent: ACCENTS[(i * 3 + Math.floor(rng() * 7)) % ACCENTS.length], flip: rng() < 0.5, deco: Math.floor(rng() * 3)
          };
          pickIcon(sc);
          return sc;
        });
        planBoards(scenes, genre);
        scenes.forEach((sc) => { getGeom(WB.byName.get(sc.iconName)); if (sc.icon2) getGeom(WB.byName.get(sc.icon2)); });
        state.wbScenes = scenes;
        state.wbCurrentSceneIdx = 0;
        renderScenesList();
        syncSceneEditorInputs();
        previewSceneInstant(0);
        showToast(`تم بناء ${scenes.length} مشهداً ذكياً على ${WB.boards.length} لوحات (${genre})`, 'success');
      }

      // ==================== GEMINI SCENE DIRECTOR (v41) ====================
      // Gemini is optional: without a key, the complete local storyboard engine remains available.
      function extractGeminiJson(payload) {
        const parts = payload?.candidates?.[0]?.content?.parts || [];
        const raw = parts.filter((p) => !p.thought).map((p) => p.text || '').join('\n').trim();
        if (typeof AIDirectorV3 !== 'undefined' && AIDirectorV3.parseGeminiJson) {
          return AIDirectorV3.parseGeminiJson(raw);
        }
        if (!raw) throw new Error('لم يُرجع Gemini نصاً منظماً.');
        try { return JSON.parse(raw); } catch (e) {
          const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
          return JSON.parse(cleaned);
        }
      }

      async function callGeminiStoryboard(batch, batchStart, total) {
        const keyEl = document.getElementById('wb-gemini-key');
        const modelEl = document.getElementById('wb-gemini-model');
        const apiKey = (keyEl?.value || '').trim();
        if (!apiKey) throw new Error('أدخل مفتاح Gemini API أولاً. يمكنك إنشاؤه من Google AI Studio.');
        const model = modelEl?.value || 'gemini-3.5-flash-lite';
        const context = (state.rawText || '').slice(0, 9000);
        const sceneInput = batch.map((sc, j) => ({ index: batchStart + j, text: sc.text, localTitle: sc.bullets?.[0] || '', localGenre: sc.genre || '' }));
        const brief = [document.getElementById('wb-art-audience')?.value, document.getElementById('wb-art-style')?.value, document.getElementById('wb-art-density')?.value].filter(Boolean).join('; ');
        const prompt = `You are a senior professional educational video art director, visual storyteller and storyboard editor. Follow this art-direction brief: ${brief || 'clear educational visual storytelling'}. Analyze the document context and each supplied scene. Do not merely repeat words. Choose one concrete, visually drawable subject that accurately represents the meaning. Never invent an object or claim not supported by the sentence. Keep recurring people/objects visually consistent. Use distinct compositions and visual metaphors only when faithful. Avoid generic lightbulbs, puzzle pieces, random icons, UI cards, frames, and boxed panels.\n\nDOCUMENT CONTEXT:\n${context}\n\nSCENES (indices must be preserved):\n${JSON.stringify(sceneInput)}\n\nReturn JSON only, matching the response schema. sceneType must be one of: concept, process, comparison, statistic, timeline, story, architecture, anatomy, conclusion. layout must be one of: hero_center, radial_mindmap, timeline_ribbon, split_versus, chart_kpi, full_bleed_story, connected_flow, asymmetric_bento. visualKeywords must be 3-7 short concrete English search terms likely to match SVG illustration names/tags (e.g. bicycle, cyclist, medal, forest, lantern, owl). keyVisual should be a concise 2-5 word visual label. secondaryVisual may be empty. narrationBeat should describe what the viewer should see happen, in one short sentence. visualPrompt should be a concise art-direction note for a hand-drawn freeform illustration, not a text prompt to generate an image. confidence is 0..1. Set mergeWithNext=true only when the current chunk and the immediately following chunk form one coherent visual moment and can be explained in one scene; otherwise false. Use this to fix over-fragmented local segmentation, but do not merge unrelated ideas.

WHITEBOARD ACTION PLAN (required): return 2-4 ordered actions for each scene, not a generic icon+paragraph. Each scene must be one coherent teaching composition: one large SVG hero illustration is drawn on the left; the right side contains only the minimum labels and diagram marks needed to explain it. Do not repeat the hero illustration as text. Each action must be one of: text, arrow, circle, underline, line. Coordinates x,y,x2,y2 are normalized 0..1000 over a 1280x720 board. Reserve the LEFT third of the board (x=70..340) for the main hand-drawn SVG illustration. Place action labels and diagram steps only in the RIGHT two-thirds (x=430..940, y=150..860). Keep all text short (1-4 words), use at most one label per vertical band, and never place text over the illustration. Leave generous whitespace. start/end are normalized fractions 0..1 and must be sequential, non-overlapping where possible. For text, put the exact short label in text and use x,y as its center. For arrow/line, use x,y as start and x2,y2 as end. For circle, use x,y as center and x2,y2 as opposite radius point. For underline, use x,y and x2,y2 as endpoints. Use only concise labels supported by the narration (1-4 words each). Choose a meaningful visual sequence: label, relationship arrow, outcome or comparison. Leave whitespace. Never place two text labels at nearly the same y-coordinate; separate labels vertically by at least 110 normalized units. Use black or dark ink with one restrained accent color. Do not create a text wall. If a scene is a story/process, sequence actions to match the spoken progression.`;
        const schema = {
          type: 'OBJECT',
          properties: {
            genre: { type: 'STRING' },
            scenes: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
              index: { type: 'INTEGER' }, keyVisual: { type: 'STRING' }, secondaryVisual: { type: 'STRING' },
              visualKeywords: { type: 'ARRAY', items: { type: 'STRING' } }, sceneType: { type: 'STRING' },
              layout: { type: 'STRING' }, narrationBeat: { type: 'STRING' }, visualPrompt: { type: 'STRING' }, whiteboardActions: { type: 'ARRAY', items: { type: 'OBJECT', properties: { kind: { type: 'STRING' }, text: { type: 'STRING' }, x: { type: 'NUMBER' }, y: { type: 'NUMBER' }, x2: { type: 'NUMBER' }, y2: { type: 'NUMBER' }, start: { type: 'NUMBER' }, end: { type: 'NUMBER' }, color: { type: 'STRING' } }, required: ['kind','text','x','y','x2','y2','start','end','color'] } }, confidence: { type: 'NUMBER' }, mergeWithNext: { type: 'BOOLEAN' }
            }, required: ['index','keyVisual','visualKeywords','sceneType','layout','narrationBeat','visualPrompt','whiteboardActions','confidence','mergeWithNext'] } }
          }, required: ['genre','scenes']
        };
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 5200, responseMimeType: 'application/json', responseSchema: schema }
          })
        });
        if (!response.ok) {
          let msg = `Gemini API error (${response.status})`;
          try { const d = await response.json(); msg = d.error?.message || msg; } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          throw new Error(msg);
        }
        return extractGeminiJson(await response.json());
      }

      // Legacy v41 runGeminiSceneDirector removed; assigned by AIDirectorV3 in js/05-ai-director.js
      let runGeminiSceneDirector = async function () {
        showToast('محرك المخرج الذكي (AIDirectorV3) لم يُحمّل بعد.', 'error');
      };

      function dataGenreSafe(value, fallback) {
        const allowed = ['medical','economic','historical','scientific','story','educational'];
        const v = String(value || '').toLowerCase();
        if (allowed.includes(v)) return v;
        if (/medical|anatomy|health/.test(v)) return 'medical';
        if (/economic|finance|business/.test(v)) return 'economic';
        if (/histor|timeline/.test(v)) return 'historical';
        if (/science|technology|technical/.test(v)) return 'scientific';
        if (/story|fiction|narrative/.test(v)) return 'story';
        return fallback || 'educational';
      }

      async function prepareScenePolylines(idx) {
        const sc = state.wbScenes[idx];
        if (!sc) return;
        await Promise.all([loadIconPack(), ensureFonts()]);
        getGeom(WB.byName.get(sc.iconName));
        if (sc.icon2) getGeom(WB.byName.get(sc.icon2));
      }

      function moveScene(idx, delta) {
        const target = idx + delta;
        if (target < 0 || target >= state.wbScenes.length) return;
        stopWhiteboardPlayback();
        const arr = state.wbScenes;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        arr.forEach((s, i) => { s.i = i; });
        planBoards(arr, state.wbDocGenre || 'educational');
        state.wbCurrentSceneIdx = target;
        renderScenesList(); syncSceneEditorInputs();
        previewSceneInstant(target);
      }

      const BOARD_TEMPLATES_LIST = ['hero_center', 'radial_mindmap', 'timeline_ribbon', 'split_versus', 'chart_kpi', 'pinboard', 'quote_spotlight', 'asymmetric_bento'];

      function redesignSingleScene(idx) {
        const sc = state.wbScenes[idx];
        if (!sc) return;
        stopWhiteboardPlayback();
        sc.seed = (sc.seed + 7919) >>> 0;
        sc.flip = !sc.flip;
        sc.deco = (sc.deco + 1) % 3;
        sc.accent = ACCENTS[(ACCENTS.indexOf(sc.accent) + 2) % ACCENTS.length];
        if (sc.alts && sc.alts.length > 1) {
          const curIdx = sc.alts.indexOf(sc.iconName);
          sc.iconName = sc.alts[(curIdx + 1) % sc.alts.length];
        }
        const brd = WB.boards[sc.board];
        if (brd) {
          const pool = BOARD_TEMPLATES_LIST.filter((t) => t !== brd.template);
          brd.template = pool[sc.seed % pool.length];
          brd._cacheKey = null;
          computeBoardSlots(brd);
        }
        renderScenesList(); syncSceneEditorInputs();
        animateSceneWithExactProgress(idx, Math.round(2400 / (state.wbDrawSpeed || 1.5)), { standalone: true });
        showToast(`تمت إعادة تصميم المشهد ${idx + 1}`, 'success');
      }

      function renderScenesList() {
        el.wbScenesList.innerHTML = '';
        el.wbTotalScenesLabel.textContent = `${state.wbScenes.length} مشاهد · ${WB.boards.length} لوحات`;
        const styleLabels = { whiteboard: 'سبورة', educational: 'توضيحي', cinematic: 'سينمائي', storytelling: 'قصصي', infographic: 'إنفوجرافيك', isometric: 'إيزومتري' };
        let lastBoard = -1;
        state.wbScenes.forEach((sc, idx) => {
          if (sc.board !== lastBoard) {
            lastBoard = sc.board;
            const brd = WB.boards[sc.board];
            const h = document.createElement('div');
            h.className = 'text-[11px] font-bold text-[#9A3412] font-en pt-1.5 flex items-center justify-between gap-1';
            h.dir = 'ltr';
            const stTag = brd ? (styleLabels[brd.visualStyle] || brd.visualStyle) : '';
            h.innerHTML = `<span class="truncate">Board ${sc.board + 1} — ${wbEsc(brd ? brd.title : '')}</span><span class="shrink-0 px-1.5 py-0.5 rounded bg-amber-100 text-[10px] text-amber-900">${wbEsc(stTag)}</span>`;
            el.wbScenesList.appendChild(h);
          }
          const active = idx === state.wbCurrentSceneIdx;
          const ic = WB.byName && WB.byName.get(sc.iconName);
          const row = document.createElement('div');
          row.className = `w-full p-2 rounded-xl border transition flex items-start gap-2 ${active ? 'border-[#C26D2D] bg-amber-50/90 ring-1 ring-[#C26D2D]' : 'border-[#E8DDD0] hover:border-[#C26D2D] bg-[#FFFEFB]'}`;

          const mainBtn = document.createElement('button');
          mainBtn.type = 'button';
          mainBtn.className = 'flex-1 min-w-0 flex items-start gap-2 text-right';
          mainBtn.innerHTML = `
            <span class="w-6 h-6 rounded-lg ${active ? 'bg-[#C26D2D] text-white' : 'bg-[#F3EBE1] text-[#5C4B3E]'} text-xs font-bold flex items-center justify-center shrink-0 font-en">${idx + 1}</span>
            <div class="flex-1 min-w-0">
              <p dir="ltr" class="font-en text-xs font-bold text-[#2C221E] truncate text-left">${wbEsc(sc.bullets[0] || sc.title)}</p>
              <p dir="ltr" class="font-en text-[11px] text-[#786557] line-clamp-2 text-left mt-0.5">${wbEsc(sc.text)}</p>
            </div>
            <span class="shrink-0 w-8 h-8 rounded-lg bg-[#FAF6F0] border border-[#E8DDD0] flex items-center justify-center">${ic ? iconThumbSvg(ic, 22, sc.accent) : ''}</span>`;
          mainBtn.addEventListener('click', () => {
            stopWhiteboardPlayback();
            state.wbCurrentSceneIdx = idx;
            renderScenesList(); syncSceneEditorInputs();
            animateSceneWithExactProgress(idx, Math.round(2800 / (state.wbDrawSpeed || 1.5)), { standalone: true });
          });

          const acts = document.createElement('div');
          acts.className = 'flex flex-col gap-0.5 shrink-0';
          const mkMini = (txt, title, fn) => {
            const b = document.createElement('button');
            b.type = 'button'; b.title = title;
            b.className = 'w-5 h-5 rounded bg-[#F3EBE1] hover:bg-amber-200 text-[#4A382B] text-[10px] font-bold flex items-center justify-center';
            b.textContent = txt; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
            return b;
          };
          acts.appendChild(mkMini('▲', 'تحريك للأعلى', () => moveScene(idx, -1)));
          acts.appendChild(mkMini('↻', 'إعادة تصميم هذا المشهد', () => redesignSingleScene(idx)));
          acts.appendChild(mkMini('▼', 'تحريك للأسفل', () => moveScene(idx, 1)));

          row.appendChild(mainBtn);
          row.appendChild(acts);
          el.wbScenesList.appendChild(row);
        });
      }

      function syncSceneEditorInputs() {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        if (!sc) return;
        el.wbSceneTitleInput.value = sc.title;
        el.wbSceneBulletsInput.value = (sc.bullets || []).join(' | ');
        el.wbSceneTextInput.value = sc.text;
        el.wbSceneBadge.textContent = `Board ${sc.board + 1}/${WB.boards.length} · Scene ${state.wbCurrentSceneIdx + 1}/${state.wbScenes.length}`;
      }

      // ---------- Drawing helpers ----------
      function devPt(ctx, x, y) { const p = ctx.getTransform().transformPoint({ x, y }); return { x: p.x, y: p.y }; }

      const BOARD_THEMES = {
        warm:      { bg: '#FFFEFA', dot: '#EDE4D6', border: '#E5D9CA', badgeBg: '#FEF3C7', badgeTxt: '#9A3412', title: '#B45309', ink: '#2C221E', dark: false, card: 'rgba(255,253,249,0.88)', cardBorder: '#E8DDD0' },
        white:     { bg: '#FFFFFF', dot: '#E2E8F0', border: '#CBD5E1', badgeBg: '#EFF6FF', badgeTxt: '#1D4ED8', title: '#1E3A8A', ink: '#0F172A', dark: false, card: 'rgba(248,250,252,0.90)', cardBorder: '#CBD5E1' },
        chalk:     { bg: '#1B2A22', dot: '#283E32', border: '#5C4033', badgeBg: 'rgba(253,224,71,0.18)', badgeTxt: '#FDE047', title: '#FDE047', ink: '#F8FAFC', dark: true,  card: 'rgba(255,255,255,0.07)', cardBorder: 'rgba(255,255,255,0.18)' },
        blueprint: { bg: '#0F223D', dot: '#1D3B66', border: '#38BDF8', badgeBg: 'rgba(56,189,248,0.18)', badgeTxt: '#7DD3FC', title: '#38BDF8', ink: '#F1F5F9', dark: true,  card: 'rgba(56,189,248,0.09)', cardBorder: 'rgba(56,189,248,0.32)' },
        kraft:     { bg: '#F2E5CF', dot: '#DFCDB2', border: '#C7AE8B', badgeBg: '#78350F', badgeTxt: '#FEF3C7', title: '#7C2D12', ink: '#291D15', dark: false, card: 'rgba(255,250,242,0.72)', cardBorder: '#D4BE9E' }
      };
      function getBoardTheme() { return BOARD_THEMES[state.wbBoardTheme || 'warm'] || BOARD_THEMES.warm; }

      function drawWhiteboardBackground(ctx, w, h, board) {
        const S = WB.S || 1;
        const vStyle = (board && board.visualStyle) || 'whiteboard';
        const themeKey = `${state.wbBoardTheme || 'warm'}|${vStyle}|${w}|${h}|${S}|${state.wbFreeform !== false}`;
        if (!WB.bgCache || WB.bgCacheKey !== themeKey) {
          const bc = WB.bgCache || (WB.bgCache = document.createElement('canvas'));
          bc.width = Math.round(w * S); bc.height = Math.round(h * S);
          const bctx = bc.getContext('2d');
          bctx.setTransform(S, 0, 0, S, 0, 0);
          const th = getBoardTheme();
          if (state.wbReferenceLook) {
            // Warm paper stock: subtle fibers and soft vignette, never a digital dot-grid.
            bctx.fillStyle = '#F3EBDD'; bctx.fillRect(0, 0, w, h);
            const vg = bctx.createRadialGradient(w*0.5, h*0.46, Math.min(w,h)*0.18, w*0.5, h*0.46, Math.max(w,h)*0.78);
            vg.addColorStop(0, 'rgba(255,255,255,0.22)'); vg.addColorStop(1, 'rgba(108,83,53,0.075)');
            bctx.fillStyle = vg; bctx.fillRect(0,0,w,h);
            // deterministic fine paper grain
            let seed=731; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
            bctx.fillStyle='rgba(91,72,48,0.075)';
            for(let i=0;i<1150;i++){const x=rand()*w,y=rand()*h,r=0.25+rand()*0.55;bctx.fillRect(x,y,r,r);}
          } else if (vStyle === 'cinematic') {
            const cg = bctx.createLinearGradient(0, 0, w, h);
            cg.addColorStop(0, '#0F172A'); cg.addColorStop(0.55, '#1E1B4B'); cg.addColorStop(1, '#090D16');
            bctx.fillStyle = cg; bctx.fillRect(0, 0, w, h);
            bctx.fillStyle = 'rgba(245,158,11,0.06)';
            bctx.beginPath(); bctx.arc(w * 0.85, h * 0.2, 260, 0, Math.PI * 2); bctx.fill();
          } else {
            bctx.fillStyle = th.bg;
            bctx.fillRect(0, 0, w, h);
            bctx.fillStyle = th.dot;
            if (state.wbBoardTheme === 'blueprint' || vStyle === 'isometric') {
              bctx.strokeStyle = th.dark ? th.dot : 'rgba(180,140,100,0.16)';
              bctx.lineWidth = 1;
              for (let x = 40; x < w; x += 40) { bctx.beginPath(); bctx.moveTo(x, 16); bctx.lineTo(x, h - 16); bctx.stroke(); }
              for (let y = 40; y < h; y += 40) { bctx.beginPath(); bctx.moveTo(16, y); bctx.lineTo(w - 16, y); bctx.stroke(); }
            } else {
              for (let x = 40; x < w; x += 40) for (let y = 40; y < h; y += 40) { bctx.beginPath(); bctx.arc(x, y, 1.3, 0, Math.PI * 2); bctx.fill(); }
            }
          }
          if (state.wbFreeform !== false && vStyle !== 'cinematic' && !state.wbReferenceLook) {
            bctx.fillStyle = '#FFFFFF';
            bctx.fillRect(0, 0, w, h);
          } else if (!state.wbReferenceLook) {
            bctx.strokeStyle = vStyle === 'cinematic' ? 'rgba(245,158,11,0.35)' : th.border;
            bctx.lineWidth = 6; bctx.strokeRect(12, 12, w - 24, h - 24);
          }
          WB.bgCacheKey = themeKey;
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(WB.bgCache, 0, 0);
        ctx.restore();
      }

      function strokePolyProgress(ctx, pts, p) {
        if (p <= 0 || !pts || !pts.length) return null;
        let cl = pts._cl;
        if (!cl || cl.length !== pts.length) { cl = pts._cl = [0]; for (let i = 1; i < pts.length; i++) cl.push(cl[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); }
        const tot = cl[cl.length - 1] || 1, tg = Math.min(1, p) * tot;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        let last = pts[0];
        for (let i = 1; i < pts.length; i++) {
          if (cl[i] <= tg) { ctx.lineTo(pts[i].x, pts[i].y); last = pts[i]; }
          else { const f = (tg - cl[i - 1]) / ((cl[i] - cl[i - 1]) || 1); last = { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f }; ctx.lineTo(last.x, last.y); break; }
        }
        ctx.stroke();
        return devPt(ctx, last.x, last.y);
      }

      function wobbleEllipse(cx, cy, rx, ry, seed) {
        const rng = wbRng(seed);
        const start = rng() * 6.28, N = 48, pts = [];
        for (let i = 0; i <= N; i++) {
          const a = start + (i / N) * Math.PI * 2 * 1.1;
          const k = 1 + (i / N) * 0.05 + Math.sin(a * 3 + start) * 0.012;
          pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
        }
        return pts;
      }

      function squigglePts(x1, x2, y, seed) {
        const rng = wbRng(seed);
        const N = 24, pts = [];
        for (let i = 0; i <= N; i++) pts.push({ x: x1 + ((x2 - x1) * i) / N, y: y + Math.sin(i * 0.95) * 3.4 + (rng() - 0.5) * 1.2 });
        return pts;
      }

      function writeText(ctx, str, cx, baseline, font, size, color, p) {
        str = String(str || '').replace(/\s+([.,!?;:»”’)\]])/g, '$1').replace(/([«“‘(\[])\s+/g, '$1').trim();
        const _wtAr = /[\u0600-\u06FF]/.test(str);
        ctx.font = font;
        ctx.direction = _wtAr ? 'rtl' : 'ltr';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const w = ctx.measureText(str).width;
        const left = cx - w / 2;
        if (p <= 0) return null;
        ctx.save();
        if (p < 1) { ctx.beginPath(); ctx.rect(left - 8, baseline - size * 1.2, (w + 16) * p, size * 1.7); ctx.clip(); }
        ctx.fillStyle = color;
        ctx.fillText(str, cx, baseline);
        ctx.restore();
        return p < 1 ? devPt(ctx, left + w * p, baseline - size * 0.28) : null;
      }

      function fitLines(ctx, phrase, maxW, maxSize, family) {
        const tryFit = (lines, size) => { ctx.font = `${size}px ${family}`; return lines.every((l) => ctx.measureText(l).width <= maxW); };
        for (let s = maxSize; s >= 28; s -= 2) if (tryFit([phrase], s)) return { lines: [phrase], size: s };
        const ws = phrase.split(' ');
        if (ws.length > 1) {
          const m = Math.ceil(ws.length / 2);
          const two = [ws.slice(0, m).join(' '), ws.slice(m).join(' ')];
          for (let s = maxSize; s >= 22; s -= 2) if (tryFit(two, s)) return { lines: two, size: s };
          return { lines: two, size: 22 };
        }
        return { lines: [phrase], size: 22 };
      }

      function samplePtAt(pts, local) {
        if (!pts || !pts.length) return { x: 0, y: 0 };
        const idx = local * (pts.length - 1);
        const i0 = Math.floor(idx), i1 = Math.min(pts.length - 1, i0 + 1), f = idx - i0;
        return { x: pts[i0].x + (pts[i1].x - pts[i0].x) * f, y: pts[i0].y + (pts[i1].y - pts[i0].y) * f };
      }

      function drawIconStrokes(ctx, ic, box, p, wash, ink, accent) {
        const g = getGeom(ic);
        if (!g || !g.paths.length) return null;
        const isD = ic.kind === 'd';
        const k = box.s / g.vb;
        const lw = Math.max(4.0, box.s * 0.033) / k;
        let tip = null;

        if (p > 0.08 && state.wbFreeform === false) {
          ctx.save();
          ctx.globalAlpha = 0.12 * Math.min(1, p * 1.4);
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(box.x + box.s * 0.5, box.y + box.s * 0.52, box.s * 0.48, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(box.x, box.y);
        ctx.scale(k, k);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (wash > 0) {
          if (isD) {
            ctx.globalAlpha = wash;
            g.fills.forEach((f) => {
              if (f.fill) { ctx.fillStyle = f.fill; ctx.fill(f.p); }
              if (f.stroke) { ctx.strokeStyle = f.stroke; ctx.lineWidth = lw * ((f.sw || 2) / 2); ctx.stroke(f.p); }
            });
            ctx.globalAlpha = 1;
          } else {
            ctx.globalAlpha = 0.28 * wash;
            ctx.fillStyle = accent;
            g.paths.forEach((path, i) => { if (g.closed[i]) ctx.fill(path); });
            ctx.globalAlpha = 1;
          }
        }
        const target = p * g.total;
        let acc = 0;
        for (let i = 0; i < g.paths.length; i++) {
          const L = g.lens[i];
          const local = wbClamp((target - acc) / L);
          acc += L;
          if (local <= 0) continue;
          const wf = isD ? (g.widths[i] || 2) / 2 : 1;
          ctx.setLineDash([L + 0.5, L + 0.5]);
          ctx.lineDashOffset = (L + 0.5) * (1 - local);
          if (!isD) {
            ctx.save();
            ctx.translate(0.18, 0.14);
            ctx.globalAlpha = 0.28;
            ctx.strokeStyle = accent;
            ctx.lineWidth = lw * 0.72;
            ctx.stroke(g.paths[i]);
            ctx.restore();
          }
          ctx.strokeStyle = ink;
          ctx.lineWidth = lw * wf;
          ctx.stroke(g.paths[i]);
          if (local < 1) {
            const pt = samplePtAt(g.samples[i], local);
            tip = devPt(ctx, pt.x, pt.y);
          }
        }
        ctx.setLineDash([]);
        ctx.restore();
        return tip;
      }

      function drawIsometricSystem(ctx, box, accent, th, p) {
        if (p <= 0) return;
        ctx.save();
        const cx = box.x + box.s * 0.5, cy = box.y + box.s * 0.54;
        const rx = box.s * 0.42, ry = box.s * 0.22;
        const layers = 3;
        for (let l = 0; l < layers; l++) {
          const lp = wbClamp((p - l * 0.2) / 0.45);
          if (lp <= 0) continue;
          const yOff = (1 - l) * (box.s * 0.22) - (1 - lp) * 18;
          const yy = cy + yOff;
          ctx.globalAlpha = lp;
          ctx.fillStyle = l === 2 ? accent : (th.dark ? '#334155' : '#FEF3C7');
          ctx.beginPath();
          ctx.moveTo(cx, yy - ry); ctx.lineTo(cx + rx, yy); ctx.lineTo(cx, yy + ry); ctx.lineTo(cx - rx, yy); ctx.closePath();
          ctx.fill(); ctx.strokeStyle = th.ink; ctx.lineWidth = 2.4; ctx.stroke();
          ctx.fillStyle = l === 2 ? '#B45309' : (th.dark ? '#1E293B' : '#E5D9CA');
          ctx.beginPath();
          ctx.moveTo(cx - rx, yy); ctx.lineTo(cx, yy + ry); ctx.lineTo(cx, yy + ry + 18); ctx.lineTo(cx - rx, yy + 18); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = l === 2 ? '#D97706' : (th.dark ? '#0F172A' : '#D6C7B8');
          ctx.beginPath();
          ctx.moveTo(cx + rx, yy); ctx.lineTo(cx, yy + ry); ctx.lineTo(cx, yy + ry + 18); ctx.lineTo(cx + rx, yy + 18); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      function drawSparkle(ctx, x, y, r, color, p) {
        if (p <= 0) return;
        ctx.save();
        ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
        const rr = r * p;
        ctx.beginPath();
        ctx.moveTo(x - rr, y); ctx.lineTo(x + rr, y);
        ctx.moveTo(x, y - rr); ctx.lineTo(x, y + rr);
        ctx.moveTo(x - rr * 0.6, y - rr * 0.6); ctx.lineTo(x + rr * 0.6, y + rr * 0.6);
        ctx.moveTo(x + rr * 0.6, y - rr * 0.6); ctx.lineTo(x - rr * 0.6, y + rr * 0.6);
        ctx.stroke();
        ctx.restore();
      }

      function drawBoardTitle(ctx, board, p) {
        const rawTitle = board.title || 'Key Ideas';
        const str = ((typeof WB3_limitWords === 'function') ? WB3_limitWords(rawTitle, 4) : rawTitle).replace(/\s+([.,!?;:])/g, '$1');
        let size = 56;
        const family = '"Caveat", "Patrick Hand", cursive';
        ctx.font = `700 ${size}px ${family}`;
        while (ctx.measureText(str).width > 940 && size > 32) { size -= 2; ctx.font = `700 ${size}px ${family}`; }
        const w = ctx.measureText(str).width;
        const baseline = 88;
        const isCine = board.visualStyle === 'cinematic';
        const thTitle = getBoardTheme();
        const lightPalette = [
          { title: '#1E3A5F', line: '#D97706' }, // Deep Navy + Amber
          { title: '#7C2D12', line: '#EA580C' }, // Terracotta + Flame
          { title: '#14532D', line: '#059669' }, // Forest + Emerald
          { title: '#4C1D95', line: '#7C3AED' }, // Royal Plum + Violet
          { title: '#831843', line: '#DB2777' }, // Burgundy + Rose
          { title: '#0F4C5C', line: '#0891B2' }  // Deep Teal + Cyan
        ];
        const darkPalette = [
          { title: '#FDE047', line: '#F59E0B' },
          { title: '#7DD3FC', line: '#38BDF8' },
          { title: '#6EE7B7', line: '#10B981' },
          { title: '#FDBA74', line: '#FB923C' },
          { title: '#DDD6FE', line: '#A78BFA' }
        ];
        const boardIdx = Math.max(0, Number(board.index ?? (typeof WB !== 'undefined' && Array.isArray(WB.boards) ? WB.boards.indexOf(board) : 0)));
        const pal = (thTitle.dark || isCine) ? darkPalette : lightPalette;
        const chosen = pal[boardIdx % pal.length];
        const titleColor = (board && board.titleColor) || chosen.title || thTitle.title;
        const underlineColor = (board && board.underlineColor) || chosen.line || '#F59E0B';
        // v41: removed the decorative BOARD/style badge from the upper-left corner.
        let tip = writeText(ctx, str, 640, baseline, `700 ${size}px ${family}`, size, titleColor, wbClamp(p / 0.8));
        const up = wbClamp((p - 0.8) / 0.2);
        if (up > 0) {
          ctx.strokeStyle = underlineColor; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          const t2 = strokePolyProgress(ctx, squigglePts(640 - w / 2, 640 + w / 2, baseline + 14, board.seed), up);
          if (t2 && up < 1) tip = t2;
        }
        return tip;
      }

      function drawArrow(ctx, x1, x2, y, p, seed) {
        const dx = x2 - x1;
        const dist = Math.abs(dx) || 1;
        const cx = (x1 + x2) / 2;
        const cy = y - Math.min(22, dist * 0.14);
        const pts = [];
        const segs = 18;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs, mu = 1 - u;
          pts.push({
            x: mu * mu * x1 + 2 * mu * u * cx + u * u * x2,
            y: mu * mu * y + 2 * mu * u * cy + u * u * y
          });
        }
        let tip = strokePolyProgress(ctx, pts, wbClamp(p / 0.82));
        const hp = wbClamp((p - 0.76) / 0.24);
        if (hp > 0) {
          const ang = Math.atan2(y - cy, x2 - cx);
          const hl = Math.max(11, Math.min(16, dist * 0.22));
          const spread = 0.44;
          const t2 = strokePolyProgress(ctx, [
            { x: x2 - hl * Math.cos(ang - spread), y: y - hl * Math.sin(ang - spread) },
            { x: x2, y },
            { x: x2 - hl * Math.cos(ang + spread), y: y - hl * Math.sin(ang + spread) }
          ], hp);
          if (t2) tip = t2;
        }
        return tip;
      }

      function drawMiniChart(ctx, box, accent, th, numVal, p, seed) {
        if (p <= 0) return;
        ctx.save();
        const x = box.x, y = box.y, w = box.s * 1.15, h = box.s * 0.82;
        ctx.strokeStyle = th.ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x, y + h * Math.min(1, p * 2));
        ctx.moveTo(x, y + h); ctx.lineTo(x + w * Math.min(1, p * 2), y + h);
        ctx.stroke();
        const vals = [0.28, 0.46, 0.68, 0.96];
        const bw = (w - 36) / 4;
        vals.forEach((v, idx) => {
          const bp = wbClamp((p - 0.15 - idx * 0.12) / 0.35);
          if (bp <= 0) return;
          const bh = (h - 20) * v * bp;
          const bx = x + 14 + idx * (bw + 6);
          const by = y + h - bh;
          ctx.fillStyle = idx === 3 ? accent : (th.dark ? 'rgba(255,255,255,0.22)' : 'rgba(180,83,9,0.22)');
          ctx.beginPath(); ctx.roundRect(bx, by, bw - 4, bh, [6, 6, 0, 0]); ctx.fill();
          ctx.strokeStyle = th.ink; ctx.lineWidth = 2; ctx.stroke();
        });
        if (p > 0.55) {
          const cp = wbClamp((p - 0.55) / 0.45);
          ctx.strokeStyle = accent; ctx.lineWidth = 4;
          strokePolyProgress(ctx, [
            { x: x + 18, y: y + h * 0.72 },
            { x: x + w * 0.42, y: y + h * 0.50 },
            { x: x + w * 0.72, y: y + h * 0.28 },
            { x: x + w * 0.94, y: y + h * 0.08 }
          ], cp);
        }
        ctx.restore();
      }

      function drawCardChrome(ctx, w, h, slot, accent, th, isCine, p) {
        if (p <= 0 || state.wbFreeform !== false) return;
        const st = slot.cardStyle || 'bento';
        ctx.save();
        if (state.wbReferenceLook || st === 'reference') {
          const a=Math.min(1,p*1.7);
          ctx.globalAlpha=a;
          const j=(v)=>Math.sin(v*12.9898+slot.x*0.03+slot.y*0.07)*1.15;
          const x0=2,y0=3,x1=w-3,y1=h-3;
          ctx.strokeStyle='#403B34'; ctx.lineWidth=2.15; ctx.lineCap='round'; ctx.lineJoin='round';
          const pts=[{x:x0+j(1),y:y0+j(2)},{x:x1*0.34,y:y0+j(3)},{x:x1*0.68,y:y0+j(4)},{x:x1+j(5),y:y0+j(6)},{x:x1+j(7),y:y1*0.38},{x:x1+j(8),y:y1*0.72},{x:x1+j(9),y:y1+j(10)},{x:x1*0.65,y:y1+j(11)},{x:x1*0.3,y:y1+j(12)},{x:x0+j(13),y:y1+j(14)},{x:x0+j(15),y:y1*0.62},{x:x0+j(16),y:y1*0.28},{x:x0+j(1),y:y0+j(2)}];
          strokePolyProgress(ctx,pts,wbClamp(p*1.45));
          // small olive hand-drawn underline motif
          if(p>.35){ctx.strokeStyle='#687447';ctx.lineWidth=3;strokePolyProgress(ctx,[{x:18,y:h-17},{x:w*.22,y:h-16},{x:w*.39,y:h-18}],wbClamp((p-.35)/.45));}
          ctx.restore(); return;
        }
        ctx.globalAlpha = Math.min(1, p * 1.6);
        if (isCine) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 22); ctx.fill();
          ctx.strokeStyle = 'rgba(245,158,11,0.42)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
          return;
        }
        if (st === 'sticky') {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.beginPath(); ctx.roundRect(6, 8, w, h, 14); ctx.fill();
          ctx.fillStyle = th.dark ? 'rgba(253,224,71,0.12)' : '#FEF9C3';
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 14); ctx.fill();
          ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.fillStyle = 'rgba(245,158,11,0.38)';
          ctx.beginPath(); ctx.roundRect(w / 2 - 36, -10, 72, 20, 4); ctx.fill();
        } else if (st === 'quote') {
          ctx.fillStyle = th.card;
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 22); ctx.fill();
          ctx.strokeStyle = accent; ctx.lineWidth = 3.5; ctx.stroke();
          ctx.fillStyle = accent; ctx.globalAlpha *= 0.25;
          ctx.font = '700 84px Georgia, serif';
          ctx.fillText('“', 22, 76);
          ctx.fillText('”', w - 64, h - 14);
        } else if (st === 'hub') {
          ctx.fillStyle = th.card;
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 28); ctx.fill();
          ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
        } else if (st === 'vsLeft' || st === 'vsRight') {
          ctx.fillStyle = st === 'vsLeft'
            ? (th.dark ? 'rgba(59,130,246,0.10)' : 'rgba(239,246,255,0.82)')
            : (th.dark ? 'rgba(245,158,11,0.10)' : 'rgba(255,251,235,0.85)');
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 20); ctx.fill();
          ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
        } else {
          ctx.fillStyle = th.card;
          ctx.beginPath(); ctx.roundRect(0, 0, w, h, 20); ctx.fill();
          ctx.strokeStyle = th.cardBorder; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.roundRect(18, 0, Math.min(84, w * 0.3), 5, 3); ctx.fill();
        }
        ctx.restore();
      }

      // ---------- Scene content ----------
      function drawSceneContent(ctx, scene, t) {
        const board = WB.boards[scene.board];
        const slot = board.slots[scene.order];
        if (!slot) return null;
        const ic = WB.byName.get(scene.iconName);
        const thS = getBoardTheme();
        const isCine = board.visualStyle === 'cinematic';
        const isEdu = board.visualStyle === 'educational';
        const isIso = board.visualStyle === 'isometric';
        const ink = state.wbReferenceLook ? '#37332D' : ((thS.dark || isCine) ? '#F8FAFC' : state.wbMarkerColor);
        const textInk = state.wbReferenceLook ? '#37332D' : ((thS.dark || isCine) ? '#F8FAFC' : thS.ink);
        const accent = state.wbReferenceLook ? '#687447' : scene.accent;
        const first = scene.order === 0;
        let tip = null;
        const setTip = (p) => { if (p) tip = p; };
        if (first) setTip(drawBoardTitle(ctx, board, wbClamp(t / 0.24)));
        const tt = first ? wbClamp((t - 0.10) / 0.90) : t;
        const ph = (r) => { const x = wbClamp((tt - r[0]) / (r[1] - r[0] || 1)); return x * 0.35 + x * x * (3 - 2 * x) * 0.65; };

        ctx.save();
        const cx = slot.x + slot.w / 2 + slot.jx, cy = slot.y + slot.h / 2 + slot.jy;
        ctx.translate(cx, cy);
        ctx.rotate(slot.rot);
        if (isCine || isEdu) {
          const pop = 0.92 + 0.08 * Math.min(1, tt * 3.5);
          ctx.scale(pop, pop);
        }
        ctx.translate(-slot.w / 2, -slot.h / 2);
        const w = slot.w, h = slot.h;

        drawCardChrome(ctx, w, h, slot, accent, thS, isCine, wbClamp(tt / 0.16));

        const padIn = state.wbFreeform !== false ? 0 : 18;
        const iw = w - padIn * 2, ih = h - padIn * 2;
        ctx.translate(padIn, padIn);

        const isChartSlot = slot.cardStyle === 'chart';
        const side = iw / ih > 1.55 || isChartSlot;
        const ic2 = scene.pair && !side ? WB.byName.get(scene.icon2) : null;
        const pair = !!ic2;
        const TL = pair
          ? { i1: [0.04, 0.34], ar: [0.34, 0.42], i2: [0.42, 0.64], wash: [0.58, 0.74], hl: [0.62, 0.70], lab: [0.66, 0.88], det: [0.86, 0.96], deco: [0.92, 1] }
          : { i1: [0.04, 0.50], ar: [0, 0], i2: [0, 0], wash: [0.48, 0.64], hl: [0.44, 0.54], lab: [0.50, 0.80], det: [0.78, 0.93], deco: [0.86, 1] };

        const family = '"Patrick Hand", Inter, sans-serif';
        const key = scene.bullets[0] || '';
        const detail = scene.bullets[1] || '';
        let box, box2 = null, lbCx, lbMaxW, fit, iconBottom = 0;

        if (isChartSlot) {
          const s = Math.min(ih * 0.72, iw * 0.38, 200);
          box = { x: 12, y: (ih - s * 0.82) / 2, s };
          lbMaxW = iw - s * 1.25 - 24;
          fit = fitLines(ctx, key, lbMaxW, 42, family);
          lbCx = s * 1.2 + lbMaxW / 2 + 12;
        } else if (side) {
          const s = Math.min(ih * 0.82, iw * 0.38, 220);
          lbMaxW = iw - s - 52;
          fit = fitLines(ctx, key, lbMaxW, 44, family);
          ctx.font = `${fit.size}px ${family}`;
          const textW = Math.max(...fit.lines.map((l) => ctx.measureText(l).width), detail ? ctx.measureText(detail).width * 0.62 : 0);
          const groupW = s + 40 + textW;
          const left0 = (iw - groupW) / 2;
          if (scene.flip) { box = { x: left0, y: (ih - s) / 2, s }; lbCx = left0 + s + 40 + textW / 2; }
          else { box = { x: left0 + textW + 40, y: (ih - s) / 2, s }; lbCx = left0 + textW / 2; }
        } else {
          const labelH = Math.min(115, ih * 0.35);
          const sMax = Math.max(64, Math.min(iw * 0.78, ih - labelH - 12, 245));
          iconBottom = 4 + sMax;
          if (pair) {
            let s1 = Math.min(sMax, (iw - 56) * 0.54), s2 = s1 * 0.72, gap = Math.max(64, iw * 0.16);
            let total = s1 + gap + s2;
            if (total > iw - 10) { const f = (iw - 10) / total; s1 *= f; s2 *= f; gap *= f; total = iw - 10; }
            const x0 = (iw - total) / 2;
            box = { x: x0, y: 4 + (sMax - s1) / 2, s: s1 };
            box2 = { x: x0 + s1 + gap, y: 4 + (sMax - s2) / 2, s: s2 };
          } else box = { x: (iw - sMax) / 2, y: 4, s: sMax };
          lbCx = iw / 2; lbMaxW = iw - 12;
          fit = fitLines(ctx, key, lbMaxW, Math.min(44, ih * 0.19 + 16), family);
        }

        if (!side && !isChartSlot) {
          const bh = fit.lines.length * fit.size * 1.08 + (detail ? Math.max(20, fit.size * 0.62) * 1.25 : 0);
          const off = Math.max(0, (ih - (iconBottom + 8 + bh + 12)) / 2);
          ctx.translate(0, off);
        }

        if (scene.order > 0) {
          const prevIdx = board.template === 'radial_mindmap' ? 0 : scene.order - 1;
          const prevSlot = board.slots[prevIdx];
          if (prevSlot) {
            const px = prevSlot.x + prevSlot.w / 2 + prevSlot.jx;
            const py = prevSlot.y + prevSlot.h / 2 + prevSlot.jy;
            const curCx = slot.x + slot.w / 2 + slot.jx;
            const curCy = slot.y + slot.h / 2 + slot.jy;
            const dx = curCx - px, dy = curCy - py;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist, uy = dy / dist;
            const rPrev = Math.min(Math.abs(ux) > Math.abs(uy) ? prevSlot.w * 0.48 : prevSlot.h * 0.48, 210);
            const rCur = Math.min(Math.abs(ux) > Math.abs(uy) ? slot.w * 0.48 : slot.h * 0.48, 210);
            const sx = px + ux * rPrev - cx + slot.w / 2 - padIn;
            const sy = py + uy * rPrev - cy + slot.h / 2 - padIn;
            const ex = (slot.w / 2 - padIn) - ux * rCur;
            const ey = (slot.h / 2 - padIn) - uy * rCur;
            const ap = wbClamp(tt / 0.14);
            if (ap > 0 && dist > 120) {
              ctx.save();
              ctx.strokeStyle = accent;
              ctx.globalAlpha = 0.65;
              ctx.lineWidth = board.template === 'radial_mindmap' ? 4 : 3.2;
              ctx.lineCap = 'round';
              if (board.template !== 'radial_mindmap') ctx.setLineDash([8, 7]);
              const pts = [];
              const mx = (sx + ex) / 2 - uy * 24, my = (sy + ey) / 2 + ux * 24;
              for (let i = 0; i <= 14; i++) {
                const u = i / 14;
                pts.push({
                  x: (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex,
                  y: (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey
                });
              }
              strokePolyProgress(ctx, pts, wbClamp(ap / 0.8));
              ctx.setLineDash([]);
              if (ap > 0.8) {
                const aAng = Math.atan2(ey - my, ex - mx);
                const hp = wbClamp((ap - 0.8) / 0.2);
                strokePolyProgress(ctx, [
                  { x: ex - 13 * Math.cos(aAng - 0.5), y: ey - 13 * Math.sin(aAng - 0.5) },
                  { x: ex, y: ey },
                  { x: ex - 13 * Math.cos(aAng + 0.5), y: ey - 13 * Math.sin(aAng + 0.5) }
                ], hp);
              }
              ctx.restore();
            }
          }
        }

        const bp = wbClamp(tt / 0.08);
        if (bp > 0 && state.wbFreeform === false) {
          ctx.save();
          ctx.translate(16, 14); ctx.scale(0.4 + 0.6 * bp, 0.4 + 0.6 * bp);
          ctx.fillStyle = accent;
          if (scene.year && board.template === 'timeline_ribbon') {
            ctx.beginPath(); ctx.roundRect(-14, -14, 54, 28, 12); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Inter, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(scene.year, 13, 0);
          } else {
            ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 19px "Patrick Hand", Inter, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(scene.order + 1), 0, 1);
          }
          ctx.restore();
        }

        const wash = ph(TL.wash);
        if (isChartSlot) {
          drawMiniChart(ctx, box, accent, isCine ? { ink: '#F8FAFC', dark: true } : thS, scene.numVal, ph(TL.i1), scene.seed);
        } else if (isIso && scene.order === 0) {
          drawIsometricSystem(ctx, box, accent, isCine ? { ink: '#F8FAFC', dark: true } : thS, ph(TL.i1));
        } else {
          if (ic && ph(TL.i1) > 0) setTip(drawIconStrokes(ctx, ic, box, ph(TL.i1), wash, ink, accent));
          if (pair) {
            const ay = 4 + (iconBottom - 4) / 2;
            const arP = ph(TL.ar);
            if (arP > 0) {
              ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
              setTip(drawArrow(ctx, box.x + box.s + 10, box2.x - 10, ay, arP, scene.seed));
            }
            if (ph(TL.i2) > 0) setTip(drawIconStrokes(ctx, ic2, box2, ph(TL.i2), wash, ink, accent));
          }
        }

        const lineH = fit.size * 1.08;
        const detailSize = Math.max(20, fit.size * 0.62);
        const blockH = fit.lines.length * lineH + (detail ? detailSize * 1.25 : 0);
        const y0 = (side || isChartSlot) ? (ih - blockH) / 2 + fit.size * 0.85 : iconBottom + 8 + fit.size * 0.9;
        const lp = ph(TL.lab);
        const hp = ph(TL.hl);
        ctx.font = `${fit.size}px ${family}`;
        const widths = fit.lines.map((l) => ctx.measureText(l).width);
        const totalW = widths.reduce((a, b) => a + b, 0) || 1;
        let consumed = 0;
        fit.lines.forEach((line, li) => {
          const base = y0 + li * lineH;
          ctx.font = `${fit.size}px ${family}`;
          if (hp > 0) {
            ctx.save();
            ctx.globalAlpha = 0.28; ctx.fillStyle = accent;
            ctx.beginPath(); ctx.roundRect(lbCx - widths[li] / 2 - 8, base - fit.size * 0.5, (widths[li] + 16) * hp, fit.size * 0.52, 6); ctx.fill();
            ctx.restore();
          }
          const share = widths[li] / totalW;
          const lpl = wbClamp((lp - consumed) / share);
          consumed += share;
          setTip(writeText(ctx, line, lbCx, base, `${fit.size}px ${family}`, fit.size, textInk, lpl));
        });
        if (detail) {
          let dSize = detailSize;
          ctx.font = `${/\d|%/.test(detail) ? '700 ' : ''}${dSize}px ${family}`;
          while (ctx.measureText(detail).width > lbMaxW && dSize > 14) {
            dSize -= 1;
            ctx.font = `${/\d|%/.test(detail) ? '700 ' : ''}${dSize}px ${family}`;
          }
          const dbase = y0 + (fit.lines.length - 1) * lineH + dSize * 1.25;
          const dp = ph(TL.det);
          const isStat = /\d|%/.test(detail);
          if (isStat && dp > 0) {
            ctx.save();
            ctx.font = `700 ${dSize}px ${family}`;
            const dw = ctx.measureText(detail).width + 24;
            ctx.globalAlpha = 0.16 * dp;
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.roundRect(lbCx - dw / 2, dbase - dSize * 0.72, dw, dSize * 1.15, 12);
            ctx.fill();
            ctx.globalAlpha = 0.75 * dp;
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();
          }
          setTip(writeText(ctx, detail, lbCx, dbase, `${isStat ? '700 ' : ''}${dSize}px ${family}`, dSize, isCine ? '#FDE047' : (accent === '#F59E0B' ? '#B45309' : accent), dp));
        }

        const dp2 = ph(TL.deco);
        if (dp2 > 0 && !isChartSlot) {
          ctx.strokeStyle = accent; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          const deco = pair && scene.deco === 0 ? 1 : scene.deco;
          if (deco === 0) {
            const e = wobbleEllipse(box.x + box.s / 2, box.y + box.s / 2, box.s * 0.54, box.s * 0.52, scene.seed);
            setTip(strokePolyProgress(ctx, e, dp2));
          } else if (deco === 1) {
            const lw0 = Math.max(...widths);
            const yy = y0 + (fit.lines.length - 1) * lineH + (detail ? detailSize * 1.45 : 10) + 6;
            setTip(strokePolyProgress(ctx, squigglePts(lbCx - lw0 / 2, lbCx + lw0 / 2, yy, scene.seed), dp2));
          } else {
            const bb = box2 || box;
            drawSparkle(ctx, bb.x + bb.s * 0.96, bb.y + bb.s * 0.06, 13, accent, dp2);
            drawSparkle(ctx, box.x + box.s * 0.04, box.y + box.s * 0.2, 8, accent, wbClamp((dp2 - 0.2) / 0.8));
          }
        }
        ctx.restore();
        return board.visualStyle === 'whiteboard' ? tip : null;
      }

      // ---------- Board cache ----------
      function sceneSig(sc) { if (!sc) return ''; return `${sc.iconName}|${sc.pair ? sc.icon2 : ''}|${sc.bullets.join('~')}|${sc.accent}|${sc.flip}|${sc.deco}`; }
      function ensureBoardCache(board, upTo) {
        const key = `${WB.S || 1}|${upTo}|${board.visualStyle}|${board.template}|${state.wbBoardTheme || 'warm'}|${state.wbShowSubs}|${state.wbMarkerColor}|${board.title}|${board.seed}|${board.scenes.slice(0, upTo).map((i) => sceneSig(state.wbScenes[i])).join(',')}`;
        if (board._cacheKey === key && board._cache) return;
        const cw = Math.round(WB.W * (WB.S || 1)), ch = Math.round(WB.H * (WB.S || 1));
        const c = board._cache || (board._cache = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : document.createElement('canvas')));
        c.width = cw; c.height = ch;
        const ctx = c.getContext('2d');
        ctx.direction = 'ltr';
        ctx.setTransform(WB.S || 1, 0, 0, WB.S || 1, 0, 0);
        drawWhiteboardBackground(ctx, WB.W, WB.H, board);
        if (upTo > 0) {
          drawBoardTitle(ctx, board, 1);
          for (let k = 0; k < upTo; k++) { const s = state.wbScenes[board.scenes[k]]; if (s) drawSceneContent(ctx, s, 1); }
        }
        board._cacheKey = key;
      }

      function drawSubtitleBar(ctx, scene, t) {
        const mode = state.wbSubLang || 'en';
        const text = (mode === 'ar' && scene.arText) ? scene.arText : scene.text;
        const isRtl = mode === 'ar' && !!scene.arText;
        const words = text.split(/\s+/);
        let size = 25;
        let layout = scene._sub;
        if (!layout || layout.text !== text) {
          ctx.font = `600 ${size}px Inter, sans-serif`;
          let lines = [], cur = [], curW = 0;
          const space = ctx.measureText(' ').width;
          const maxW = 1100;
          words.forEach((wd) => {
            const ww = ctx.measureText(wd).width;
            if (cur.length && curW + space + ww > maxW) { lines.push({ ws: cur, w: curW }); cur = []; curW = 0; }
            cur.push({ wd, ww }); curW += (cur.length > 1 ? space : 0) + ww;
          });
          if (cur.length) lines.push({ ws: cur, w: curW });
          if (lines.length > 2) size = 21;
          layout = scene._sub = { text, lines, size, space };
        }
        const lh = layout.size * 1.32;
        const barH = 22 + layout.lines.length * lh;
        const top = 704 - barH;
        ctx.save();
        ctx.fillStyle = 'rgba(44,30,22,0.92)';
        ctx.beginPath(); ctx.roundRect(48, top, WB.W - 96, barH, 18); ctx.fill();
        if (isRtl) {
          ctx.font = `700 ${layout.size}px "Cairo", Inter, sans-serif`;
          ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          ctx.direction = 'rtl';
          ctx.fillStyle = '#FFFDF9';
          layout.lines.forEach((ln, li) => {
            const y = top + 11 + lh * (li + 0.5);
            ctx.fillText(ln.ws.map((w) => w.wd).join(' '), WB.W / 2, y);
          });
          ctx.direction = 'ltr';
        } else {
          ctx.font = `600 ${layout.size}px Inter, sans-serif`;
          ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
          const spoken = Math.floor(wbClamp(t) * words.length * 1.06);
          let wi = 0;
          layout.lines.forEach((ln, li) => {
            let x = WB.W / 2 - ln.w / 2;
            const y = top + 11 + lh * (li + 0.5);
            const keyWords = new Set((scene.bullets[0] || '').toLowerCase().split(/\s+/));
            ln.ws.forEach(({ wd, ww }) => {
              const clean = wd.toLowerCase().replace(/[^a-z0-9%]/g, '');
              const isKey = /\d|%/.test(wd) || (clean.length > 3 && keyWords.has(clean));
              ctx.fillStyle = wi < spoken ? (isKey ? '#FBBF24' : '#FFFDF9') : 'rgba(255,248,235,0.72)';
              ctx.fillText(wd, x, y);
              x += ww + layout.space; wi++;
            });
          });
        }
        ctx.restore();
      }

      const SFX = {
        ctx: null, gain: null, filt: null, src: null, last: null, pv: null,
        target() { if (WB.sfxCtx) return { c: WB.sfxCtx, d: WB.sfxDest }; if (!this.pv) this.pv = new (window.AudioContext || window.webkitAudioContext)(); return { c: this.pv, d: this.pv.destination }; },
        ensure() {
          if (state.wbSfx === false) return false;
          const t = this.target();
          if (this.ctx === t.c && this.gain) return true;
          this.reset();
          const c = t.c; if (c.state === 'suspended') c.resume();
          const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
          const sr = c.createBufferSource(); sr.buffer = b; sr.loop = true;
          const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7;
          const g = c.createGain(); g.gain.value = 0;
          sr.connect(f); f.connect(g); g.connect(t.d); sr.start();
          this.ctx = c; this.src = sr; this.filt = f; this.gain = g; return true;
        },
        reset() { try { this.src && this.src.stop(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); } this.src = this.gain = this.filt = this.ctx = null; this.last = null; if (this._seenCues) this._seenCues.clear(); },
        pen(tip) {
          if (!tip) { if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); this.last = null; return; }
          if (!this.ensure()) return;
          const S = WB.S || 1, sp = this.last ? Math.hypot(tip.x - this.last.x, tip.y - this.last.y) / S : 0;
          this.last = tip;
          const n = this.ctx.currentTime;
          this.gain.gain.setTargetAtTime(Math.min(0.075, 0.016 + sp * 0.0025), n, 0.04);
          this.filt.frequency.setTargetAtTime(1700 + Math.min(2800, sp * 160), n, 0.05);
        },
        whoosh(at) {
          if (state.wbSfx === false) return;
          const t = this.target(), c = t.c; if (c.state === 'suspended') c.resume();
          const w = at || c.currentTime, n = Math.floor(c.sampleRate * 0.6), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
          const sr = c.createBufferSource(); sr.buffer = b;
          const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
          f.frequency.setValueAtTime(400, w); f.frequency.exponentialRampToValueAtTime(3200, w + 0.45);
          const g = c.createGain(); g.gain.setValueAtTime(0.001, w); g.gain.linearRampToValueAtTime(0.11, w + 0.08); g.gain.exponentialRampToValueAtTime(0.001, w + 0.56);
          sr.connect(f); f.connect(g); g.connect(t.d); sr.start(w);
        },
        _seenCues: new Set(),
        resetCues() { this._seenCues.clear(); },
        pop(cueKey, pitch = 1.0) {
          if (state.wbSfx === false) return;
          if (cueKey && this._seenCues.has(cueKey)) return;
          if (cueKey) this._seenCues.add(cueKey);
          try {
            const t = this.target(), c = t.c; if (c.state === 'suspended') c.resume();
            const now = c.currentTime;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = 'sine';
            const f0 = Math.max(260, Math.min(920, 440 * pitch));
            osc.frequency.setValueAtTime(f0, now);
            osc.frequency.exponentialRampToValueAtTime(f0 * 1.55, now + 0.055);
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.06, now + 0.012);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
            osc.connect(g); g.connect(t.d);
            osc.start(now); osc.stop(now + 0.085);
          } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
        },
        chime(cueKey) {
          if (state.wbSfx === false) return;
          if (cueKey && this._seenCues.has(cueKey)) return;
          if (cueKey) this._seenCues.add(cueKey);
          try {
            const t = this.target(), c = t.c; if (c.state === 'suspended') c.resume();
            const now = c.currentTime;
            [523.25, 783.99].forEach((freq, idx) => {
              const osc = c.createOscillator();
              const g = c.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, now + idx * 0.045);
              g.gain.setValueAtTime(0.001, now + idx * 0.045);
              g.gain.linearRampToValueAtTime(0.038, now + idx * 0.045 + 0.02);
              g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.42);
              osc.connect(g); g.connect(t.d);
              osc.start(now + idx * 0.045); osc.stop(now + idx * 0.045 + 0.46);
            });
          } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
        },
        bgmGain: null, bgmTimer: null, bgmCtx: null,
        TRACKS: {
          ambient:   { type: 'pad',   wave: 'sine',     ms: 3600, vol: 0.11, seq: [[261.63, 329.63, 392.00, 493.88], [174.61, 220.00, 261.63, 329.63], [220.00, 261.63, 329.63, 392.00], [196.00, 246.94, 293.66, 392.00]] },
          lofi:      { type: 'arp',   wave: 'triangle', ms: 650,  vol: 0.10, seq: [261.63, 329.63, 392.00, 493.88, 349.23, 440.00, 523.25, 440.00] },
          corporate: { type: 'pluck', wave: 'sine',     ms: 480,  vol: 0.10, seq: [392.00, 440.00, 493.88, 587.33, 523.25, 493.88, 440.00, 392.00] },
          cinematic: { type: 'pad',   wave: 'triangle', ms: 4200, vol: 0.10, seq: [[146.83, 220.00, 293.66, 349.23], [130.81, 196.00, 261.63, 329.63], [116.54, 174.61, 233.08, 293.66]] },
          focus:     { type: 'arp',   wave: 'sine',     ms: 900,  vol: 0.10, seq: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33] }
        },
        duck(speaking) {
          if (!this.bgmGain || !this.bgmCtx) return;
          const trackId = state.wbBgmTrack || 'ambient';
          const tr = this.TRACKS[trackId];
          const base = trackId === 'custom' ? 0.085 : (tr ? tr.vol : 0.045);
          const target = speaking ? base * 0.38 : base;
          const tc = speaking ? 0.18 : 0.42;
          this.bgmGain.gain.setTargetAtTime(target, this.bgmCtx.currentTime, tc);
        },
        customBgmBuf: null, customBgmSrc: null,
        startBgm() {
          const trackId = state.wbBgmTrack || 'ambient';
          if (trackId === 'custom' && this.customBgmBuf) {
            const t = this.target(), c = t.c; if (c.state === 'suspended') c.resume();
            this.stopBgm();
            const g = c.createGain(); g.gain.value = 0.08;
            g.connect(t.d);
            const src = c.createBufferSource();
            src.buffer = this.customBgmBuf; src.loop = true;
            src.connect(g); src.start();
            this.bgmGain = g; this.bgmCtx = c; this.customBgmSrc = src;
            return;
          }
          if (trackId === 'none' || !this.TRACKS[trackId]) return;
          const tr = this.TRACKS[trackId];
          const t = this.target(), c = t.c; if (c.state === 'suspended') c.resume();
          this.stopBgm();
          const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 1400;
          const g = c.createGain(); g.gain.value = tr.vol;
          filt.connect(g); g.connect(t.d);
          this.bgmGain = g; this.bgmCtx = c;
          let step = 0;
          const tick = () => {
            if (!this.bgmGain || (state.wbBgmTrack || 'ambient') === 'none') return;
            const now = c.currentTime;
            if (tr.type === 'pad') {
              const freqs = tr.seq[step++ % tr.seq.length];
              freqs.forEach((hz) => {
                const osc = c.createOscillator(), og = c.createGain();
                osc.type = tr.wave; osc.frequency.value = hz;
                og.gain.setValueAtTime(0.0001, now);
                og.gain.linearRampToValueAtTime(0.20, now + 0.9);
                og.gain.exponentialRampToValueAtTime(0.0001, now + tr.ms / 1000);
                osc.connect(og); og.connect(filt);
                osc.start(now); osc.stop(now + tr.ms / 1000 + 0.1);
              });
            } else {
              const hz = tr.seq[step++ % tr.seq.length];
              const osc = c.createOscillator(), og = c.createGain();
              osc.type = tr.wave; osc.frequency.value = hz;
              og.gain.setValueAtTime(0.0001, now);
              og.gain.linearRampToValueAtTime(tr.type === 'pluck' ? 0.38 : 0.28, now + 0.04);
              og.gain.exponentialRampToValueAtTime(0.0001, now + (tr.ms / 1000) * 1.4);
              osc.connect(og); og.connect(filt);
              osc.start(now); osc.stop(now + (tr.ms / 1000) * 1.5);
            }
          };
          tick();
          this.bgmTimer = setInterval(tick, tr.ms);
        },
        stopBgm() {
          if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
          if (this.customBgmSrc) { try { this.customBgmSrc.stop(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); } this.customBgmSrc = null; }
          if (this.bgmGain) { try { this.bgmGain.disconnect(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); } this.bgmGain = null; this.bgmCtx = null; }
        }
      };

      function getMaskedHand() {
        if (WB.maskedHand) return WB.maskedHand;
        const img = el.handPenAsset;
        if (!img || !img.complete || !img.naturalWidth) return null;
        const pad = 24;
        const c = document.createElement('canvas');
        c.width = img.naturalWidth + pad * 2; c.height = img.naturalHeight + pad * 2;
        const mctx = c.getContext('2d');
        const tmp = document.createElement('canvas');
        tmp.width = img.naturalWidth; tmp.height = img.naturalHeight;
        const tctx = tmp.getContext('2d');
        tctx.drawImage(img, 0, 0);
        tctx.globalCompositeOperation = 'destination-in';
        const g = tctx.createLinearGradient(0, tmp.height * 0.62, 0, tmp.height);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.75, 'rgba(0,0,0,0.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = g;
        tctx.fillRect(0, 0, tmp.width, tmp.height);
        mctx.shadowColor = 'rgba(44,34,30,0.22)'; mctx.shadowBlur = 12; mctx.shadowOffsetX = 4; mctx.shadowOffsetY = 8;
        mctx.drawImage(tmp, pad, pad);
        WB.maskedHand = c;
        return c;
      }

      function drawHandNear(ctx, tip) {
        if (!state.wbShowHand || !el.handPenAsset || !el.handPenAsset.complete) return;
        const handAsset = getMaskedHand() || el.handPenAsset;
        const S = WB.S || 1, now = performance.now();
        const H = WB.hand || (WB.hand = { x: 0, y: 0, t: now, init: false });
        const dt = Math.min(0.1, (now - H.t) / 1000); H.t = now;
        const home = { x: el.wbCanvas.width + 60 * S, y: el.wbCanvas.height + 40 * S };
        if (!H.init) { H.x = home.x; H.y = home.y; H.init = true; }
        const tg = tip || home;
        const far = Math.hypot(tg.x - H.x, tg.y - H.y) > 260 * S;
        const k = 1 - Math.exp(-dt * (tip ? (far ? 12 : 38) : 8));
        H.x += (tg.x - H.x) * k; H.y += (tg.y - H.y) * k;
        if (!tip && Math.hypot(H.x - home.x, H.y - home.y) < 30 * S) return;
        const dw = 230 * 0.84 * S, dh = 247 * 0.84 * S, j = tip ? Math.sin(now / 55) * 0.7 * S : 0;
        ctx.drawImage(handAsset, H.x + j - 10 * S, H.y - 0.138 * dh + j * 0.5 - 10 * S, dw, dh);
      }

      function renderWhiteboardFrame(scene, t, opts = {}) {
        const ctx = el.wbCanvas.getContext('2d');
        const board = WB.boards[scene.board];
        if (!board) return;
        if (board.visualStyle === 'storytelling' || resolveStudioMode() === 'story') {
          drawStoryFrame(ctx, scene, t, opts);
          SFX.pen(null);
          return;
        }
        ctx.direction = 'ltr';
        ensureBoardCache(board, scene.order);
        const S = WB.S || 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.save();
        if (state.wbCam !== false && opts.hand) {
          const sl = board.slots[scene.order];
          if (sl) {
            const z = 1 + (board.visualStyle === 'cinematic' ? 0.14 : 0.10) * Math.sin(Math.PI * wbClamp(t));
            const fx = Math.max(220, Math.min(WB.W - 220, sl.x + sl.w / 2)) * S;
            const fy = Math.max(150, Math.min(WB.H - 150, sl.y + sl.h / 2)) * S;
            ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
          }
        }
        ctx.drawImage(board._cache, 0, 0);
        ctx.save(); ctx.scale(S, S);
        const tip = drawSceneContent(ctx, scene, t);
        ctx.restore();
        ctx.restore();
        if (state.wbShowSubs) { ctx.save(); ctx.scale(S, S); drawSubtitleBar(ctx, scene, t); ctx.restore(); }
        const live = opts.hand && t < 0.985 ? tip : null;
        if (opts.hand && (board.visualStyle === 'whiteboard' || state.wbReferenceLook)) ((window.P2A_HOOKS && window.P2A_HOOKS.drawHand) || drawHandNear)(ctx, live);
        SFX.pen(live);
      }

      async function previewSceneInstant(idx) {
        const sc = state.wbScenes[idx];
        if (!sc) return;
        if (!state.wbIsPlaying && !state.wbIsRecording) {
          WB.token++;
          WB.hand = null; WB.handPos = null;
          SFX.pen(null);
        }
        await prepareScenePolylines(idx);
        renderWhiteboardFrame(sc, 1, { hand: false });
      }

      function makeTransition(nextBoardId) {
        const ctx = el.wbCanvas.getContext('2d');
        const snap = document.createElement('canvas');
        snap.width = el.wbCanvas.width; snap.height = el.wbCanvas.height;
        snap.getContext('2d').drawImage(el.wbCanvas, 0, 0);
        const next = document.createElement('canvas');
        next.width = el.wbCanvas.width; next.height = el.wbCanvas.height;
        const nctx = next.getContext('2d');
        nctx.direction = 'ltr';
        nctx.setTransform(WB.S || 1, 0, 0, WB.S || 1, 0, 0);
        const brd = WB.boards[nextBoardId];
        drawWhiteboardBackground(nctx, WB.W, WB.H, brd);
        const mode = (brd && brd.transition) || 'slideLeft';
        return {
          draw(p) {
            p = wbClamp(p); ctx.setTransform(1, 0, 0, 1, 0, 0);
            const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
            const W = el.wbCanvas.width, H = el.wbCanvas.height;
            if (mode === 'zoomThrough') {
              ctx.drawImage(next, 0, 0);
              ctx.save();
              ctx.globalAlpha = 1 - e;
              const s = 1 + e * 0.45;
              ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-W / 2, -H / 2);
              ctx.drawImage(snap, 0, 0);
              ctx.restore();
            } else if (mode === 'wipeReveal') {
              ctx.drawImage(snap, 0, 0);
              ctx.save();
              ctx.beginPath(); ctx.rect(0, 0, W * e, H); ctx.clip();
              ctx.drawImage(next, 0, 0);
              ctx.restore();
              ctx.fillStyle = '#F59E0B'; ctx.fillRect(W * e - 4, 0, 8, H);
            } else if (mode === 'flipBook') {
              const sx = Math.abs(Math.cos(e * Math.PI));
              ctx.fillStyle = getBoardTheme().bg;
              ctx.fillRect(0, 0, W, H);
              ctx.save();
              ctx.translate(W / 2, H / 2); ctx.scale(Math.max(0.02, sx), 1); ctx.translate(-W / 2, -H / 2);
              ctx.drawImage(e < 0.5 ? snap : next, 0, 0);
              ctx.restore();
            } else if (mode === 'crossFadePan') {
              ctx.drawImage(snap, -e * W * 0.12, 0);
              ctx.save(); ctx.globalAlpha = e;
              ctx.drawImage(next, (1 - e) * W * 0.12, 0);
              ctx.restore();
            } else {
              ctx.drawImage(next, 0, 0);
              ctx.drawImage(snap, -e * W, 0);
            }
          }
        };
      }

      // ---------- Playback ----------
      function animateSceneWithExactProgress(idx, durationMs, opts = {}) {
        return new Promise(async (resolve) => {
          const scene = state.wbScenes[idx];
          if (!scene) { resolve(); return; }
          const tok = opts.standalone ? ++WB.token : WB.token;
          state.wbCurrentSceneIdx = idx;
          if (opts.standalone) { renderScenesList(); syncSceneEditorInputs(); }
          await prepareScenePolylines(idx);
          const startTime = performance.now();
          function step(now) {
            if (tok !== WB.token) { resolve(); return; }
            const t = Math.min(1, (now - startTime) / durationMs);
            renderWhiteboardFrame(scene, t, { hand: true });
            if (t < 1) { state.wbAnimFrameId = requestAnimationFrame(step); }
            else { renderWhiteboardFrame(scene, 1, { hand: false }); resolve(); }
          }
          state.wbAnimFrameId = requestAnimationFrame(step);
        });
      }

      const WB_TRANS_MS = 480;

      function runSpeechPlayback(startIdx, endIdx, tok) {
        return new Promise((resolve) => {
          const scenes = state.wbScenes;
          const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
          let cur = -1, sceneStart = 0, boundary = 0, lastT = 0, lastEvent = performance.now();
          let trans = null, timerMode = !synth, finished = false;
          const estOf = (sc) => Math.max(1600, (sc.text.split(/\s+/).length / (2.7 * state.speed)) * 1000);

          function beginScene(i) {
            if (cur >= 0) renderWhiteboardFrame(scenes[cur], 1, { hand: true });
            const prev = cur;
            cur = i;
            state.wbCurrentSceneIdx = i;
            renderScenesList();
            syncSceneEditorInputs();
            sceneStart = performance.now(); boundary = 0; lastT = 0; lastEvent = sceneStart;
            trans = null;
            if (prev >= 0 && scenes[i].board !== scenes[prev].board) { WB.handPos = null; WB.hand = null; trans = makeTransition(scenes[i].board); SFX.whoosh(); }
          }

          if (!timerMode) {
            synth.cancel();
            const chosen = state.browserVoices.find((v) => v.voiceURI === state.selectedBrowserVoiceURI);
            for (let i = startIdx; i < endIdx; i++) {
              const u = new SpeechSynthesisUtterance(scenes[i].text);
              u.lang = 'en-US'; u.rate = state.speed; u.pitch = state.pitch;
              if (chosen) u.voice = chosen;
              u.onstart = () => { lastEvent = performance.now(); if (tok === WB.token && cur !== i) beginScene(i); };
              u.onboundary = (ev) => { lastEvent = performance.now(); if (cur === i && typeof ev.charIndex === 'number') boundary = Math.max(boundary, Math.min(1, (ev.charIndex + 5) / scenes[i].text.length)); };
              const end = () => { lastEvent = performance.now(); if (i === endIdx - 1) finished = true; };
              u.onend = end; u.onerror = end;
              synth.speak(u);
            }
          }
          beginScene(startIdx);

          function step(now) {
            if (tok !== WB.token || !state.wbIsPlaying) { if (synth) synth.cancel(); resolve(); return; }
            const sc = scenes[cur];
            const est = estOf(sc);
            if (!timerMode && now - lastEvent > est * 2 + 4000) { timerMode = true; synth.cancel(); }
            if (timerMode && now - sceneStart > est + 350) {
              if (cur < endIdx - 1) beginScene(cur + 1); else finished = true;
            }
            const elapsed = now - sceneStart;
            if (trans && elapsed < WB_TRANS_MS) { trans.draw(elapsed / WB_TRANS_MS); state.wbAnimFrameId = requestAnimationFrame(step); return; }
            const drawMult = state.wbDrawSpeed || 1.5;
            const span = Math.max(850, (est * 0.85) / drawMult - (trans ? WB_TRANS_MS : 0));
            const base = Math.min(1, (elapsed - (trans ? WB_TRANS_MS : 0)) / span);
            let t = Math.max(base, boundary, lastT);
            if (finished && cur === endIdx - 1) t = Math.min(1, t + 0.08);
            lastT = t;
            renderWhiteboardFrame(sc, t, { hand: true });
            if (finished && cur === endIdx - 1 && t >= 1) { renderWhiteboardFrame(sc, 1, { hand: false }); resolve(); return; }
            state.wbAnimFrameId = requestAnimationFrame(step);
          }
          state.wbAnimFrameId = requestAnimationFrame(step);
        });
      }

      function playSceneSyncedWithVoice(idx) { return runSpeechPlayback(idx, idx + 1, WB.token); }

      async function playAllWhiteboardScenes() {
        if (state.wbIsPlaying) { stopWhiteboardPlayback(); return; }
        if (state.wbScenes.length === 0) await buildWhiteboardScenesFromText();
        if (state.wbScenes.length === 0) return;
        state.wbIsPlaying = true;
        const tok = ++WB.token;
        WB.handPos = null; WB.hand = null;
        el.wbPlayIcon.setAttribute('data-lucide', 'pause');
        el.wbPlayLabel.textContent = 'إيقاف العرض';
        if (window.lucide) window.lucide.createIcons();
        SFX.startBgm();
        const start = state.wbCurrentSceneIdx >= state.wbScenes.length - 1 ? 0 : state.wbCurrentSceneIdx;
        await runSpeechPlayback(start, state.wbScenes.length, tok);
        if (tok === WB.token) stopWhiteboardPlayback();
      }

      function stopWhiteboardPlayback() {
        SFX.pen(null); SFX.stopBgm();
        state.wbIsPlaying = false;
        WB.token++;
        if (state.wbAnimFrameId) cancelAnimationFrame(state.wbAnimFrameId);
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        el.wbPlayIcon.setAttribute('data-lucide', 'play');
        el.wbPlayLabel.textContent = 'تشغيل العرض المتزامن';
        if (window.lucide) window.lucide.createIcons();
      }

      // 5. Quality Control Engine
      const QualityControlEngine = {
        inspect() {
          const issues = [];
          if (!state.wbScenes.length) {
            issues.push({ level: 'error', msg: 'لا توجد مشاهد مولّدة بعد.' });
            return { ok: false, issues };
          }
          const stylesSeen = new Set(WB.boards.map((b) => b.visualStyle));
          state.wbScenes.forEach((sc, idx) => {
            if (!sc.text || sc.text.trim().length < 4) issues.push({ level: 'error', msg: `المشهد ${idx + 1}: النص فارغ أو قصير جداً.` });
            if (!sc.iconName || !WB.byName?.get(sc.iconName)) issues.push({ level: 'warn', msg: `المشهد ${idx + 1}: الرسم التوضيحي مفقود (سيُستخدم بديل تلقائي).` });
            const brd = WB.boards[sc.board];
            const slot = brd && brd.slots[sc.order];
            if (!slot || slot.x < 0 || slot.y < 0 || slot.x + slot.w > WB.W + 5 || slot.y + slot.h > WB.H + 5) {
              issues.push({ level: 'warn', msg: `المشهد ${idx + 1}: حدود البطاقة قريبة من حافة اللوحة.` });
            }
          });
          const codec = VideoExportEngine.selectCodec(state.wbExportFmt || 'auto');
          return {
            ok: !issues.some((i) => i.level === 'error'),
            issues,
            summary: {
              scenes: state.wbScenes.length,
              boards: WB.boards.length,
              styles: [...stylesSeen],
              codec: codec.label
            }
          };
        }
      };

      function showQcModal(allowProceed = false) {
        const res = QualityControlEngine.inspect();
        const modal = document.getElementById('wb-qc-modal');
        const body = document.getElementById('wb-qc-body');
        const proceedBtn = document.getElementById('wb-qc-proceed');
        if (!modal || !body) return;
        let html = `<div class="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DDD0] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div><div class="text-[10px] text-[#786557]">المشاهد</div><div class="font-bold text-sm font-en">${res.summary?.scenes || 0}</div></div>
          <div><div class="text-[10px] text-[#786557]">اللوحات</div><div class="font-bold text-sm font-en">${res.summary?.boards || 0}</div></div>
          <div><div class="text-[10px] text-[#786557]">الأساليب المستخدمة</div><div class="font-bold text-xs font-en">${(res.summary?.styles || []).join(', ') || '-'}</div></div>
          <div><div class="text-[10px] text-[#786557]">الترميز المتاح</div><div class="font-bold text-xs font-en">${res.summary?.codec || '-'}</div></div>
        </div>`;
        if (!res.issues.length) {
          html += `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">✅ جميع المشاهد سليمة وجاهزة للتصدير دون أخطاء تخطيط أو رسوم مفقودة.</div>`;
        } else {
          html += res.issues.map((it) => `<div class="p-2.5 rounded-xl border ${it.level === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-amber-50 border-amber-200 text-amber-900'}">${it.level === 'error' ? '❌' : '⚠️'} ${wbEsc(it.msg)}</div>`).join('');
        }
        body.innerHTML = html;
        if (proceedBtn) {
          if (allowProceed && res.ok) proceedBtn.classList.remove('hidden');
          else proceedBtn.classList.add('hidden');
        }
        modal.classList.remove('hidden');
      }

      // 6. Rebuilt Non-Blocking Video Export Engine
      const VideoExportEngine = {
        selectCodec(pref) {
          const mp4Candidates = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4'];
          const webmCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
          const pick = (list) => list.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
          if (pref === 'mp4') {
            const m = pick(mp4Candidates);
            if (m) return { mime: m, ext: 'mp4', label: 'MP4 (H.264 حقيقي)', isMp4Fallback: false };
            const w = pick(webmCandidates) || 'video/webm';
            return { mime: w, ext: 'webm', label: 'WebM (بديل تلقائي — المتصفح لا يدعم MP4 H.264)', isMp4Fallback: true };
          }
          if (pref === 'webm') {
            const w = pick(webmCandidates) || 'video/webm';
            return { mime: w, ext: 'webm', label: 'WebM (VP8/VP9)', isMp4Fallback: false };
          }
          const autoMp4 = pick(mp4Candidates);
          if (autoMp4) return { mime: autoMp4, ext: 'mp4', label: 'MP4 (H.264 حقيقي)', isMp4Fallback: false };
          const autoWebm = pick(webmCandidates) || 'video/webm';
          return { mime: autoWebm, ext: 'webm', label: 'WebM (متوافق)', isMp4Fallback: false };
        }
      };

      function runSceneByClock(i, startAt, dur, endAt, actx, tok) {
        return new Promise((resolve) => {
          const sc = state.wbScenes[i];
          let trans = null;
          if (i > 0 && sc.board !== state.wbScenes[i - 1].board) { WB.handPos = null; WB.hand = null; trans = makeTransition(sc.board); SFX.whoosh(startAt); }
          state.wbCurrentSceneIdx = i;
          const lead = trans ? WB_TRANS_MS : 0;
          const drawMult = state.wbDrawSpeed || 1.5;
          function step() {
            if (tok !== WB.token) { resolve(); return; }
            const now = actx.currentTime;
            if (now >= endAt) { renderWhiteboardFrame(sc, 1, { hand: false }); resolve(); return; }
            const at = (now - startAt) * 1000;
            if (at < 0) { setTimeout(step, 16); return; }
            if (trans && at < lead) { trans.draw(at / lead); requestAnimationFrame(step); return; }
            const span = Math.max(700, (dur * 1000 * 0.85) / drawMult - lead);
            const t = Math.min(1, (at - lead) / span);
            renderWhiteboardFrame(sc, t, { hand: true });
            requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }

      function runTimedSceneExport(i, durMs, tok) {
        return new Promise((resolve) => {
          const sc = state.wbScenes[i];
          let trans = null;
          if (i > 0 && sc.board !== state.wbScenes[i - 1].board) {
            WB.handPos = null; WB.hand = null;
            trans = makeTransition(sc.board);
            SFX.whoosh();
          }
          state.wbCurrentSceneIdx = i;
          const lead = trans ? WB_TRANS_MS : 0;
          const t0 = performance.now();
          const drawMult = state.wbDrawSpeed || 1.5;
          function step() {
            if (tok !== WB.token) { resolve(); return; }
            const at = performance.now() - t0;
            if (at >= durMs) { renderWhiteboardFrame(sc, 1, { hand: false }); resolve(); return; }
            if (trans && at < lead) { trans.draw(at / lead); setTimeout(step, 16); return; }
            const span = Math.max(650, (durMs * 0.85) / drawMult - lead);
            const t = Math.min(1, (at - lead) / span);
            renderWhiteboardFrame(sc, t, { hand: true });
            setTimeout(() => requestAnimationFrame(step), 0);
          }
          requestAnimationFrame(step);
        });
      }

      async function exportWhiteboardVideo() {
        if (state.wbIsRecording) return;
        if (state.wbScenes.length === 0) await buildWhiteboardScenesFromText();
        if (state.wbScenes.length === 0) return;
        stopWhiteboardPlayback();
        if (!el.wbCanvas.captureStream || typeof MediaRecorder === 'undefined') {
          showToast('متصفحك لا يدعم تسجيل الفيديو مباشرة', 'error');
          return;
        }

        const qc = QualityControlEngine.inspect();
        if (!qc.ok) { showQcModal(false); return; }

        const codec = VideoExportEngine.selectCodec(state.wbExportFmt || 'auto');
        if (codec.isMp4Fallback) {
          showToast('المتصفح لا يدعم ترميز MP4 H.264 محلياً؛ سيتم التصدير بصيغة WebM الحقيقية.', 'info');
        }

        state.wbIsRecording = true;
        state.wbIsPlaying = true;
        const tok = ++WB.token;
        WB.handPos = null; WB.hand = null;
        el.wbRecordingPill.classList.remove('hidden');
        el.wbVideoResult.classList.add('hidden');
        el.wbBtnExportVideo.disabled = true;
        state.wbExportMime = codec.mime;
        state.wbExportExt = codec.ext;

        let activeRecorder = null;
        let activeAudioCtx = null;
        let keepOsc = null;
        let tabStream = null;
        let exportFinished = false;

        const setStage = (txt, pct, stageName) => {
          const rt = document.getElementById('wb-recording-text');
          const bar = document.getElementById('wb-export-progress-bar');
          const st = document.getElementById('wb-export-stage-label');
          if (rt) rt.textContent = txt;
          if (bar) bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
          if (st && stageName) st.textContent = `المرحلة: ${stageName}`;
        };

        const cleanupResources = async () => {
          try { if (keepOsc) keepOsc.stop(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          try { if (tabStream) tabStream.getTracks().forEach((tr) => tr.stop()); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          try { if (activeAudioCtx && activeAudioCtx.state !== 'closed') await activeAudioCtx.close(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          WB.sfxCtx = null; WB.sfxDest = null; SFX.stopBgm(); SFX.reset();
          WB.boards.forEach((b) => { b._cache = null; b._cacheKey = null; });
          restoreRes();
          el.wbRecordingPill.classList.add('hidden');
          el.wbBtnExportVideo.disabled = false;
          state.wbIsRecording = false;
          state.wbIsPlaying = false;
        };

        const fail = async (msg) => {
          if (exportFinished) return;
          exportFinished = true;
          try { if (activeRecorder && activeRecorder.state === 'recording') activeRecorder.stop(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          await cleanupResources();
          if (msg) showToast(msg, 'warning');
        };

        try {
          WB.S = state.wbExpS || 1;
          el.wbCanvas.width = Math.round(WB.W * WB.S);
          el.wbCanvas.height = Math.round(WB.H * WB.S);
          WB.boards.forEach((b) => { b._cacheKey = null; });
          WB.bgCacheKey = null;
          const fps = state.wbFps || 30;
          const canvasStream = el.wbCanvas.captureStream(fps);
          const bps = Math.round(Math.min(12000000, 2800000 * (WB.S || 1) * (WB.S || 1)));

          setStage('تجهيز المشاهد والرسومات...', 8, 'تجهيز المشاهد + معالجة الرسومات');
          for (let i = 0; i < state.wbScenes.length; i++) {
            if (tok !== WB.token) { await fail(); return; }
            await prepareScenePolylines(i);
            if (i % 3 === 0) await wbSleep(5);
          }

          let tts = null;
          if (state.engine === 'ai' && !state.kokoroFailed) {
            try {
              setStage('تهيئة الصوت العصبي Kokoro...', 15, 'تجهيز الصوت');
              tts = await ensureKokoroLoaded((msg, p) => setStage(msg, 15 + (p || 0) * 0.1, 'تجهيز الصوت'));
            } catch (kErr) { tts = null; }
          }

          if (!state.wbNarrationBuffer && !tts && !state.wbCaptureTabAudio) {
            await fail('لم يتم العثور على تعليق صوتي للتصدير. ارفع ملف MP3/WAV من خانة «التعليق الصوتي الأصلي»، أو فعّل تسجيل صوت التبويب، أو اختر محرك صوت AI يعمل بنجاح. أوقفنا التصدير حتى لا تحصل على فيديو صامت.');
            return;
          }

          activeAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
          if (activeAudioCtx.state === 'suspended') await activeAudioCtx.resume();
          const dest = activeAudioCtx.createMediaStreamDestination();
          const narrationGain = activeAudioCtx.createGain();
          narrationGain.gain.value = 1.0;
          narrationGain.connect(dest);
          keepOsc = activeAudioCtx.createOscillator();
          const keepGain = activeAudioCtx.createGain();
          keepGain.gain.value = 0.00001;
          keepOsc.connect(keepGain); keepGain.connect(dest);
          keepOsc.start();

          WB.sfxCtx = activeAudioCtx; WB.sfxDest = dest; SFX.reset(); SFX.startBgm();

          const recordedAudioTracks = dest.stream.getAudioTracks();
          if (!recordedAudioTracks.length) throw new Error('لم يتم إنشاء مسار صوت للتصدير. أعد تشغيل المتصفح وحاول مجدداً.');
          const combined = new MediaStream([...canvasStream.getVideoTracks(), ...recordedAudioTracks]);
          activeRecorder = new MediaRecorder(combined, { mimeType: codec.mime, videoBitsPerSecond: bps, audioBitsPerSecond: 192000 });
          const chunks = [];
          activeRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
          activeRecorder.onerror = () => fail('حدث خطأ أثناء ترميز الفيديو');

          const stopAndFinish = (audioLabel) => new Promise((res) => {
            setStage('إنهاء الملف وتجهيز التنزيل...', 98, 'إنهاء الملف + تجهيز التنزيل');
            if (!activeRecorder || activeRecorder.state === 'inactive') { res(); return; }
            const safety = setTimeout(async () => {
              if (!exportFinished) {
                exportFinished = true;
                await cleanupResources();
                finishVideoExport(chunks, audioLabel);
              }
              res();
            }, 3500);
            activeRecorder.onstop = async () => {
              clearTimeout(safety);
              if (tok !== WB.token || exportFinished) { await cleanupResources(); res(); return; }
              exportFinished = true;
              await cleanupResources();
              finishVideoExport(chunks, audioLabel);
              res();
            };
            try { if (activeRecorder.state === 'recording') activeRecorder.requestData(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
            try { activeRecorder.stop(); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
          });

          // Imported narration track: preserve the original recording and time every scene against it.
          if (state.wbNarrationBuffer) {
            const narration = state.wbNarrationBuffer;
            const source = activeAudioCtx.createBufferSource();
            source.buffer = narration;
            // Keep the original narration as the primary soundtrack. Music and pen SFX
            // are mixed at a lower level into the same destination; never substitute them for voice.
            source.connect(narrationGain);
            SFX.duck(true);
            renderWhiteboardFrame(state.wbScenes[0], 0, { hand: false });
            activeRecorder.start(1000);
            const words = state.wbScenes.map(sc => Math.max(1, String(sc.text || '').trim().split(/\s+/).filter(Boolean).length));
            const totalWords = words.reduce((a,b) => a+b, 0) || state.wbScenes.length;
            const totalDuration = narration.duration;
            const startAt = activeAudioCtx.currentTime + 0.28;
            source.start(startAt);
            let elapsed = 0;
            for (let i = 0; i < state.wbScenes.length; i++) {
              if (tok !== WB.token) { await fail(); return; }
              const dur = totalDuration * (words[i] / totalWords);
              const sceneStartAt = startAt + elapsed;
              const sceneEndAt = sceneStartAt + dur;
              const pct = 35 + Math.round(((i + 1) / state.wbScenes.length) * 60);
              setStage(`مزامنة المشهد ${i + 1}/${state.wbScenes.length} مع التعليق الصوتي`, pct, 'مزامنة الصوت والمشاهد');
              await runSceneByClock(i, sceneStartAt, dur, sceneEndAt, activeAudioCtx, tok);
              elapsed += dur;
            }
            if (tok !== WB.token) { await fail(); return; }
            await wbSleep(350);
            await stopAndFinish(`التعليق الصوتي الأصلي: ${state.wbNarrationName || 'ملف صوتي'} · ${codec.ext.toUpperCase()}`);
            return;
          }

          if (tts) {
            const bufs = [];
            for (let i = 0; i < state.wbScenes.length; i++) {
              if (tok !== WB.token) { await fail(); return; }
              setStage(`توليد الصوت ${i + 1}/${state.wbScenes.length}...`, 20 + Math.round(((i + 1) / state.wbScenes.length) * 25), 'تجهيز الصوت');
              await wbSleep(20);
              const scText = state.wbScenes[i].text;
              const isDlg = resolveStudioMode() === 'story' && /["“]/.test(scText);
              const voiceId = isDlg ? (state.selectedAiVoice.startsWith('am_') ? 'af_bella' : 'am_adam') : state.selectedAiVoice;
              const audio = await tts.generate(scText, { voice: voiceId, speed: state.speed });
              bufs.push({ data: audio.audio, sr: audio.sampling_rate || 24000 });
            }
            if (tok !== WB.token) { await fail(); return; }
            SFX.duck(true);
            renderWhiteboardFrame(state.wbScenes[0], 0, { hand: false });
            activeRecorder.start(1000);
            const PAUSE = 0.16;
            let cursor = activeAudioCtx.currentTime + 0.22;
            const plan = bufs.map((b) => {
              const audioBuf = activeAudioCtx.createBuffer(1, b.data.length, b.sr);
              audioBuf.getChannelData(0).set(b.data);
              const srcNode = activeAudioCtx.createBufferSource();
              srcNode.buffer = audioBuf; srcNode.connect(dest);
              try { srcNode.connect(activeAudioCtx.destination); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
              const startAt = cursor;
              srcNode.start(startAt);
              cursor += audioBuf.duration + PAUSE;
              return { startAt, dur: audioBuf.duration, endAt: cursor };
            });
            for (let i = 0; i < plan.length; i++) {
              if (tok !== WB.token) break;
              setStage(`ترميز المشهد ${i + 1}/${plan.length}`, 45 + Math.round(((i + 1) / plan.length) * 50), 'ترميز الفيديو + دمج الصوت');
              await runSceneByClock(i, plan[i].startAt, plan[i].dur, i === plan.length - 1 ? plan[i].endAt + 0.35 : plan[i].endAt, activeAudioCtx, tok);
            }
            if (tok !== WB.token) { await fail(); return; }
            await wbSleep(200);
            await stopAndFinish(`بالصوت العصبي + الموسيقى · ${codec.ext.toUpperCase()}`);
            return;
          }

          let hasVoiceTrack = false;
          if (state.wbCaptureTabAudio && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            try {
              setStage('بانتظار مشاركة صوت التبويب...', 25, 'تجهيز الصوت');
              tabStream = await Promise.race([
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'include' }),
                wbSleep(12000).then(() => null)
              ]);
              if (tabStream && tabStream.getAudioTracks().length > 0) {
                const tabSrc = activeAudioCtx.createMediaStreamSource(new MediaStream(tabStream.getAudioTracks()));
                tabSrc.connect(dest);
                hasVoiceTrack = true;
                SFX.duck(true);
              }
            } catch (e) { tabStream = null; }
          }

          renderWhiteboardFrame(state.wbScenes[0], 0, { hand: false });
          activeRecorder.start(1000);

          if (hasVoiceTrack && 'speechSynthesis' in window) {
            setStage('تسجيل العرض مع صوت المتصفح...', 55, 'ترميز الفيديو + دمج الصوت');
            await runSpeechPlayback(0, state.wbScenes.length, tok);
          } else {
            for (let i = 0; i < state.wbScenes.length; i++) {
              if (tok !== WB.token) break;
              const sc = state.wbScenes[i];
              const pct = 25 + Math.round(((i + 1) / state.wbScenes.length) * 70);
              setStage(`ترميز المشهد ${i + 1}/${state.wbScenes.length} (${pct}%)`, pct, 'ترميز الفيديو + دمج الصوت');
              const drawMult = state.wbDrawSpeed || 1.5;
              const durMs = Math.max(1500, ((sc.text.split(/\s+/).length / (2.7 * state.speed)) * 1000) / Math.min(2.2, drawMult));
              await runTimedSceneExport(i, durMs, tok);
            }
          }
          if (tok !== WB.token) { await fail(); return; }
          await wbSleep(300);
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          await stopAndFinish(`${hasVoiceTrack ? 'بصوت المتصفح + الموسيقى' : 'موسيقى ومؤثرات القلم'} · ${codec.ext.toUpperCase()}`);
        } catch (err) {
          await fail('تعذر تصدير الفيديو: ' + (err?.message || 'خطأ غير متوقع'));
        }
      }

      function restoreRes() {
        WB.S = 1; el.wbCanvas.width = WB.W; el.wbCanvas.height = WB.H;
        WB.boards.forEach((b) => { b._cacheKey = null; }); WB.bgCacheKey = null; WB.hand = null;
      }

      function triggerBlobDownload(url, filename) {
        try {
          const a = document.createElement('a');
          a.href = url; a.download = filename; a.style.display = 'none';
          document.body.appendChild(a); a.click();
          setTimeout(() => a.remove(), 1500);
        } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
      }

      function finishVideoExport(chunks, audioLabel) {
        const mt = (state.wbExportMime || 'video/webm').split(';')[0];
        const ext = state.wbExportExt || (mt.includes('mp4') ? 'mp4' : 'webm');
        const filename = `paper2audio-whiteboard-v43.${ext}`;
        const blob = new Blob(chunks, { type: mt });
        if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
        if (!blob || blob.size < 1024 || !blob.type.startsWith('video/')) {
          showToast('تعذر تسجيل بيانات الفيديو الصالحة. جرّب تقليل الدقة إلى 720p وإعادة المحاولة.', 'error');
          return;
        }
        if (state.wbVideoBlobUrl) { try { URL.revokeObjectURL(state.wbVideoBlobUrl); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); } }
        state.wbVideoBlobUrl = URL.createObjectURL(blob);
        el.wbVideoPreview.src = state.wbVideoBlobUrl;
        el.wbDownloadVideoLink.href = state.wbVideoBlobUrl;
        el.wbDownloadVideoLink.setAttribute('download', filename);
        const sizeMb = blob.size > 1048576 ? (blob.size / 1048576).toFixed(1) + ' MB' : Math.round(blob.size / 1024) + ' KB';
        const statusSpan = el.wbVideoResult.querySelector('span');
        if (statusSpan) statusSpan.textContent = `تم التحقق من صلاحية الفيديو (${sizeMb}${audioLabel ? ' · ' + audioLabel : ''})`;
        el.wbVideoResult.classList.remove('hidden');
        triggerBlobDownload(state.wbVideoBlobUrl, filename);
        showToast('تم إنتاج الفيديو والتحقق منه وبدء التنزيل!', 'success');
      }

      // 7. Automated 5-Text QA Test Suite
      const QA_FIVE_TEXTS = [
        { name: '1. مقال علمي عن الذكاء الاصطناعي', text: SAMPLE_TEXTS.paper },
        { name: '2. موضوع تعليمي عن جسم الإنسان', text: 'The human heart pumps about 7,500 liters of blood every day through an intricate network of arteries and veins. First, oxygen-poor blood enters the right atrium and travels to the lungs to absorb fresh oxygen. Next, oxygen-rich blood returns to the left ventricle, which contracts powerfully to nourish every organ and muscle cell.' },
        { name: '3. موضوع اقتصادي عن المال والاستثمار', text: SAMPLE_TEXTS.habits + ' Compound interest works similarly in finance: investing 500 dollars monthly at an 8 percent annual return grows to over 745,000 dollars in 30 years, whereas waiting ten years reduces the final wealth by more than half.' },
        { name: '4. قصة قصيرة بشخصيات وأحداث', text: SAMPLE_TEXTS.novel },
        { name: '5. موضوع تاريخي بتسلسل زمني', text: 'In 1440, Johannes Gutenberg invented the movable-type printing press in Mainz, transforming European literacy forever. By 1500, printing presses operated in over 250 cities across Europe, producing millions of books. In 1609, the first regular printed newspapers appeared, accelerating scientific exchange across continents.' }
      ];

      async function runStudioQaSuite() {
        const modal = document.getElementById('wb-qc-modal');
        const title = document.getElementById('wb-qc-modal-title');
        const body = document.getElementById('wb-qc-body');
        const proceedBtn = document.getElementById('wb-qc-proceed');
        if (!modal || !body) return;
        if (proceedBtn) proceedBtn.classList.add('hidden');
        if (title) title.innerHTML = '<i data-lucide="flask-conical" class="w-4 h-4 text-indigo-600"></i><span>تقرير الاختبار التلقائي للـ 5 نصوص (QA Suite)</span>';
        body.innerHTML = '<p class="text-xs text-[#5C4B3E]">جاري اختبار تقسيم النصوص، تنوّع الأساليب البصرية، سرعة الرسم، وفحص الجودة...</p>';
        modal.classList.remove('hidden');

        const savedRaw = state.rawText;
        const rows = [];
        for (const item of QA_FIVE_TEXTS) {
          const t0 = performance.now();
          state.rawText = item.text;
          el.textInput.value = item.text;
          await buildWhiteboardScenesFromText();
          const qc = QualityControlEngine.inspect();
          const drawT0 = performance.now();
          if (state.wbScenes[0]) renderWhiteboardFrame(state.wbScenes[0], 0.55, { hand: true });
          const frameMs = (performance.now() - drawT0).toFixed(1);
          const totalMs = (performance.now() - t0).toFixed(0);
          rows.push({
            name: item.name,
            genre: state.wbDocGenre,
            scenes: state.wbScenes.length,
            boards: WB.boards.length,
            styles: [...new Set(WB.boards.map((b) => b.visualStyle))].join(' + '),
            templates: [...new Set(WB.boards.map((b) => b.template))].join(' + '),
            frameMs,
            totalMs,
            qcOk: qc.ok
          });
        }
        state.rawText = savedRaw;
        el.textInput.value = savedRaw;
        await buildWhiteboardScenesFromText();

        body.innerHTML = rows.map((r) => `
          <div class="p-3 rounded-xl border border-[#E8DDD0] bg-[#FAF6F0] space-y-1">
            <div class="flex items-center justify-between font-bold text-[#2C221E]">
              <span>${wbEsc(r.name)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] ${r.qcOk ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${r.qcOk ? 'PASS' : 'FAIL'}</span>
            </div>
            <div class="text-[11px] text-[#5C4B3E] font-en" dir="ltr">
              Genre: <b>${wbEsc(r.genre)}</b> · Scenes: <b>${r.scenes}</b> · Boards: <b>${r.boards}</b> · Frame: <b>${r.frameMs}ms</b> (${r.totalMs}ms build)
            </div>
            <div class="text-[11px] text-[#9A3412] font-en" dir="ltr">
              Styles: ${wbEsc(r.styles)} | Layouts: ${wbEsc(r.templates)}
            </div>
          </div>
        `).join('');
        showToast('اكتمل اختبار الـ 5 نصوص بنجاح!', 'success');
      }

      // ---------- Icon search ----------
      async function searchGithubIcons(query) {
        const q = (query || '').trim();
        if (!q) return;
        await loadIconPack();
        const found = searchIcons(q.split(/\s+/).map((w) => [w, 1]), 30, 'mixed');
        el.wbIconResults.innerHTML = '';
        if (!found.length) {
          el.wbIconResults.innerHTML = '<p class="col-span-full text-center text-[11px] text-[#786557] py-3">لا توجد نتائج، جرب كلمة إنجليزية أخرى</p>';
          return;
        }
        found.forEach((ic) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.title = ic.name;
          btn.className = 'p-2 rounded-lg bg-[#FFFDF9] hover:bg-amber-100 border border-[#E8DDD0] flex items-center justify-center transition';
          btn.innerHTML = iconThumbSvg(ic, 30);
          btn.addEventListener('click', () => {
            const sc = state.wbScenes[state.wbCurrentSceneIdx];
            if (!sc) { showToast('ولّد المشاهد أولاً ثم اختر أيقونة للمشهد', 'warning'); return; }
            stopWhiteboardPlayback();
            sc.iconName = ic.key;
            renderScenesList();
            animateSceneWithExactProgress(state.wbCurrentSceneIdx, Math.round(2400 / (state.wbDrawSpeed || 1.5)), { standalone: true });
            showToast(`تم تطبيق أيقونة ${ic.name} على المشهد`, 'success');
          });
          el.wbIconResults.appendChild(btn);
        });
        try {
          const resp = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=12`);
          if (resp.ok) {
            const data = await resp.json();
            if (data.icons && data.icons.length) {
              for (const full of data.icons.slice(0, 8)) {
                const [pref, name] = full.split(':');
                const svgResp = await fetch(`https://api.iconify.design/${pref}/${name}.svg`);
                if (!svgResp.ok) continue;
                const svgTxt = await svgResp.text();
                const ds = [...svgTxt.matchAll(/<path[^>]*d="([^"]+)"/g)].map((m) => m[1]);
                if (!ds.length) continue;
                const key = 'net:' + full;
                const netIc = { key, name: full, kind: 'l', ds };
                WB.byName.set(key, netIc);
                const btn = document.createElement('button');
                btn.type = 'button'; btn.title = full + ' (سحابي)';
                btn.className = 'p-2 rounded-lg bg-amber-50/70 hover:bg-amber-100 border border-amber-200 flex items-center justify-center transition';
                btn.innerHTML = iconThumbSvg(netIc, 30, '#9A3412');
                btn.addEventListener('click', () => {
                  const sc = state.wbScenes[state.wbCurrentSceneIdx];
                  if (!sc) return;
                  stopWhiteboardPlayback();
                  sc.iconName = key;
                  renderScenesList();
                  animateSceneWithExactProgress(state.wbCurrentSceneIdx, Math.round(2400 / (state.wbDrawSpeed || 1.5)), { standalone: true });
                  showToast(`تم تطبيق أيقونة ${full} السحابية`, 'success');
                });
                el.wbIconResults.appendChild(btn);
              }
            }
          }
        } catch (netErr) { if (window.p2aLogError) p2aLogError('04-whiteboard', netErr); }
      }

      function injectWbControls() {
        try {
          const lab = el.wbOptHand.closest('label');
          if (!lab) return;
          const subs = document.createElement('label');
          subs.className = lab.className;
          subs.innerHTML = '<input type="checkbox" class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>ترجمة سفلية</span>';
          subs.querySelector('input').addEventListener('change', (e) => {
            state.wbShowSubs = e.target.checked;
            WB.boards.forEach(computeBoardSlots);
            if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
          });
          const sel = document.createElement('select');
          sel.className = el.wbMarkerColor.className;
          sel.innerHTML = '<option value="doodle">رسومات ملوّنة (OpenMoji)</option><option value="mixed">مختلط</option><option value="line">خطوط بسيطة فقط</option>';
          sel.addEventListener('change', (e) => {
            state.wbIconStyle = e.target.value;
            if (state.wbScenes.length) {
              WB.used.clear();
              WB.boards.forEach((b) => { b._cacheKey = null; });
              state.wbScenes.forEach((sc) => pickIcon(sc));
              state.wbScenes.forEach((sc) => { getGeom(WB.byName.get(sc.iconName)); if (sc.icon2) getGeom(WB.byName.get(sc.icon2)); });
              renderScenesList();
              previewSceneInstant(state.wbCurrentSceneIdx);
            }
          });
          lab.parentElement.insertBefore(subs, lab.nextSibling);
          lab.parentElement.insertBefore(sel, subs.nextSibling);
          const freeformLab = document.createElement('label');
          freeformLab.className = lab.className;
          freeformLab.innerHTML = '<input type="checkbox" checked class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>رسومات حرة بلا مربعات</span>';
          freeformLab.querySelector('input').addEventListener('change', (e) => {
            state.wbFreeform = e.target.checked;
            if(state.wbFreeform){state.wbReferenceLook=false;const rc=document.getElementById('wb-reference-look');if(rc)rc.checked=false;} else {state.wbReferenceLook=false;const rc=document.getElementById('wb-reference-look');if(rc)rc.checked=false;}
            WB.bgCacheKey = null; WB.boards.forEach((b) => { b._cacheKey = null; });
            if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
          });
          lab.parentElement.insertBefore(freeformLab, sel.nextSibling);
          const mkChk = (txt, key, defVal = true) => { const l = document.createElement('label'); l.className = lab.className; l.innerHTML = `<input type="checkbox" ${defVal ? 'checked' : ''} class="w-3.5 h-3.5 accent-[#C26D2D]" /><span>${txt}</span>`; state[key] = defVal; l.querySelector('input').addEventListener('change', (e) => { state[key] = e.target.checked; }); return l; };
          const mkSel = (opts, key) => { const x = document.createElement('select'); x.className = el.wbMarkerColor.className; x.innerHTML = opts.map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join(''); state[key] = isNaN(+opts[0][0]) ? opts[0][0] : +opts[0][0]; x.addEventListener('change', (e) => { const v = e.target.value; state[key] = isNaN(+v) ? v : +v; }); return x; };
          let ref = sel;

          const vsSel = document.createElement('select');
          vsSel.id = 'wb-visual-style';
          vsSel.className = el.wbMarkerColor.className;
          vsSel.innerHTML = '<option value="auto">الأسلوب: إخراج ذكي متنوع (6 أساليب)</option><option value="whiteboard">سبورة بيضاء احترافية</option><option value="educational">رسوم تعليمية ملونة</option><option value="cinematic">إخراج سينمائي (Cinematic)</option><option value="storytelling">وضع القصة والشخصيات</option><option value="infographic">إنفوجرافيك ومؤشرات</option><option value="isometric">رسوم إيزومترية 3D</option>';
          state.wbVisualStyle = 'auto';
          vsSel.addEventListener('change', (e) => {
            state.wbVisualStyle = e.target.value;
            if (WB.boards.length) {
              let prev = '';
              WB.boards.forEach((b, idx) => {
                b.visualStyle = state.wbReferenceLook ? 'whiteboard' : VisualStyleEngine.pickBoardStyle(b, idx, state.wbDocGenre || 'educational', prev);
                prev = b.visualStyle;
                b._cacheKey = null;
              });
              renderScenesList();
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            }
          });

          const tplSel = document.createElement('select');
          tplSel.id = 'wb-template-mode';
          tplSel.className = el.wbMarkerColor.className;
          tplSel.innerHTML = '<option value="auto">التكوين: تنوّع ذكي (9 تخطيطات)</option><option value="hero_center">تكوين: عنصر مركزي بطولي</option><option value="radial_mindmap">تكوين: خريطة ذهنية</option><option value="timeline_ribbon">تكوين: مخطط زمني</option><option value="split_versus">تكوين: مقارنة ثنائية VS</option><option value="chart_kpi">تكوين: رسم بياني ومؤشرات</option><option value="pinboard">تكوين: لوحة ملاحظات</option><option value="quote_spotlight">تكوين: بطاقة اقتباس</option><option value="rtl_sequence">تكوين: تسلسل يمين-يسار</option>';
          state.wbTemplateMode = 'auto';
          tplSel.addEventListener('change', (e) => {
            state.wbTemplateMode = e.target.value;
            if (WB.boards.length) {
              let prev = '';
              WB.boards.forEach((b, idx) => {
                b.template = SceneDesignEngine.pickLayoutTemplate(b, idx, prev);
                prev = b.template;
                b._cacheKey = null;
                computeBoardSlots(b);
              });
              renderScenesList();
              if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
            }
          });

          const spdSel = document.createElement('select');
          spdSel.id = 'wb-draw-speed';
          spdSel.className = el.wbMarkerColor.className;
          spdSel.innerHTML = '<option value="1.5">سرعة الرسم: سريع (1.5x)</option><option value="2.2">سرعة الرسم: فائق (2.2x)</option><option value="3.5">سرعة الرسم: توربو (3.5x)</option><option value="1.0">سرعة الرسم: عادي (1x)</option><option value="0.7">سرعة الرسم: سينمائي (0.7x)</option>';
          state.wbDrawSpeed = 1.5;
          spdSel.addEventListener('change', (e) => { state.wbDrawSpeed = parseFloat(e.target.value) || 1.5; });

          const modeSel = document.createElement('select');
          modeSel.id = 'wb-studio-mode';
          modeSel.className = el.wbMarkerColor.className;
          modeSel.innerHTML = '<option value="auto">وضع العرض: تلقائي ذكي</option><option value="whiteboard">وضع: سبورة بيضاء</option><option value="story">وضع: قصة كرتونية</option>';
          state.wbStudioMode = 'auto';
          modeSel.addEventListener('change', (e) => {
            state.wbStudioMode = e.target.value;
            if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
          });

          const artSel = document.createElement('select');
          artSel.id = 'wb-art-style';
          artSel.className = el.wbMarkerColor.className;
          artSel.innerHTML = '<option value="ghibli">رسم AI: أنمي جيبلي دافئ</option><option value="pixar">رسم AI: كرتون 3D</option><option value="comic">رسم AI: كوميكس</option><option value="watercolor">رسم AI: ألوان مائية</option><option value="sketch">رسم AI: اسكتش يدوي</option>';
          state.wbArtStyle = 'ghibli';
          artSel.addEventListener('change', (e) => { state.wbArtStyle = e.target.value; });

          const aiArtBtn = document.createElement('button');
          aiArtBtn.id = 'wb-btn-ai-art';
          aiArtBtn.type = 'button';
          aiArtBtn.className = 'px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold shadow-sm transition';
          aiArtBtn.textContent = 'توليد صور AI كرتونية';
          aiArtBtn.addEventListener('click', generateStoryAiImages);

          const themeSel = document.createElement('select');
          themeSel.id = 'wb-board-theme';
          themeSel.className = el.wbMarkerColor.className;
          themeSel.innerHTML = '<option value="warm">سبورة دافئة</option><option value="white">سبورة بيضاء نقية</option><option value="chalk">سبورة طباشير داكنة</option><option value="blueprint">مخطط هندسي</option><option value="kraft">ورق كرافت</option>';
          state.wbBoardTheme = 'warm';
          themeSel.addEventListener('change', (e) => {
            state.wbBoardTheme = e.target.value;
            WB.boards.forEach((b) => { b._cacheKey = null; });
            WB.bgCacheKey = null;
            if (state.wbScenes[state.wbCurrentSceneIdx]) previewSceneInstant(state.wbCurrentSceneIdx);
          });

          const bgmSel = document.createElement('select');
          bgmSel.id = 'wb-bgm-select';
          bgmSel.className = el.wbMarkerColor.className;
          bgmSel.innerHTML = '<option value="ambient">موسيقى: هادئة تأملية</option><option value="lofi">موسيقى: لو-فاي دراسية</option><option value="corporate">موسيقى: تفاؤل وإنجاز</option><option value="cinematic">موسيقى: سينمائية ملهمة</option><option value="focus">موسيقى: تركيز عميق</option><option value="none">بدون موسيقى</option>';
          state.wbBgmTrack = 'ambient';
          bgmSel.addEventListener('change', (e) => {
            state.wbBgmTrack = e.target.value;
            if (state.wbIsPlaying) { SFX.stopBgm(); SFX.startBgm(); }
          });

          const mkStepBtn = (label, delta) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'px-2.5 py-1.5 rounded-xl bg-[#F3EBE1] hover:bg-[#E8DDD0] text-[#4A382B] text-xs font-bold transition';
            b.textContent = label;
            b.addEventListener('click', () => {
              if (!state.wbScenes.length) return;
              stopWhiteboardPlayback();
              const next = Math.max(0, Math.min(state.wbScenes.length - 1, state.wbCurrentSceneIdx + delta));
              state.wbCurrentSceneIdx = next;
              renderScenesList(); syncSceneEditorInputs();
              previewSceneInstant(next);
            });
            return b;
          };
          el.wbBtnReplayScene.after(mkStepBtn('التالي ›', 1));
          el.wbBtnReplayScene.after(mkStepBtn('‹ السابق', -1));

          const trArBtn = document.createElement('button');
          trArBtn.id = 'wb-btn-tr-ar';
          trArBtn.type = 'button';
          trArBtn.className = 'px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition';
          trArBtn.textContent = 'ترجمة سفلية عربي';
          trArBtn.addEventListener('click', translateSubtitlesToArabic);

          const upImgInp = document.createElement('input');
          upImgInp.type = 'file'; upImgInp.accept = 'image/*'; upImgInp.className = 'hidden';
          upImgInp.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            const sc = state.wbScenes[state.wbCurrentSceneIdx];
            if (!f || !sc) return;
            const r = new FileReader();
            r.onload = () => {
              const img = new Image();
              img.onload = () => { sc.aiImg = img; state.wbStudioMode = 'story'; modeSel.value = 'story'; previewSceneInstant(state.wbCurrentSceneIdx); showToast('تم تركيب صورتك المخصصة على المشهد!', 'success'); };
              img.src = r.result;
            };
            r.readAsDataURL(f);
            e.target.value = '';
          });
          const upImgBtn = document.createElement('button');
          upImgBtn.type = 'button';
          upImgBtn.className = 'px-2.5 py-1.5 rounded-lg bg-[#F3EBE1] hover:bg-[#E8DDD0] text-[#4A382B] text-xs font-bold transition';
          upImgBtn.textContent = 'صورة مخصصة للمشهد';
          upImgBtn.addEventListener('click', () => upImgInp.click());

          const upBgmInp = document.createElement('input');
          upBgmInp.type = 'file'; upBgmInp.accept = 'audio/*'; upBgmInp.className = 'hidden';
          upBgmInp.addEventListener('change', async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const ab = await f.arrayBuffer();
              const ac = new (window.AudioContext || window.webkitAudioContext)();
              SFX.customBgmBuf = await ac.decodeAudioData(ab);
              await ac.close();
              const opt = bgmSel.querySelector('option[value="custom"]') || document.createElement('option');
              opt.value = 'custom'; opt.textContent = 'موسيقى مرفوعة: ' + f.name.slice(0, 18);
              if (!opt.parentElement) bgmSel.prepend(opt);
              bgmSel.value = 'custom'; state.wbBgmTrack = 'custom';
              showToast('تم تحميل موسيقاك الخاصة!', 'success');
            } catch (err) { showToast('تعذر قراءة الملف الصوتي', 'error'); }
            e.target.value = '';
          });
          const upBgmBtn = document.createElement('button');
          upBgmBtn.type = 'button';
          upBgmBtn.className = 'px-2.5 py-1.5 rounded-lg bg-[#F3EBE1] hover:bg-[#E8DDD0] text-[#4A382B] text-xs font-bold transition';
          upBgmBtn.textContent = 'رفع موسيقى MP3';
          upBgmBtn.addEventListener('click', () => upBgmInp.click());

          const fmtSel = mkSel([['auto', 'صيغة: تلقائي (MP4/WebM)'], ['mp4', 'صيغة: MP4 H.264 (إن دُعم)'], ['webm', 'صيغة: WebM (VP8/VP9)']], 'wbExportFmt');

          [vsSel, tplSel, spdSel, modeSel, themeSel, artSel, aiArtBtn, trArBtn, upImgInp, upImgBtn, mkChk('كاميرا ديناميكية', 'wbCam', true), mkChk('صوت القلم', 'wbSfx', true), mkChk('تسجيل صوت التبويب', 'wbCaptureTabAudio', false), bgmSel, upBgmInp, upBgmBtn, fmtSel, mkSel([[1, 'تصدير 720p (سريع)'], [1.5, 'تصدير 1080p']], 'wbExpS'), mkSel([[30, '30 إطار/ث'], [60, '60 إطار/ث']], 'wbFps')].forEach((x) => { ref.after(x); ref = x; });
          const refPanel = document.createElement('section');
          refPanel.id='wb-reference-look-panel';
          refPanel.className='mt-3 rounded-xl border border-[#C9BFA8] bg-[#F3EBDD] p-3 space-y-2';
          refPanel.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><div><p class="text-xs font-bold text-[#403B34]">نمط السبورة الورقية — إخراج قصصي مرجعي</p><p class="text-[11px] text-[#625B4D]">خلفية كريمية، إطارات مرسومة يدوياً، ترقيم دائري، حبر فحمي ولمسات زيتونية. أربعة مشاهد كحد أقصى على اللوحة.</p></div><label class="flex items-center gap-2 text-xs font-bold text-[#403B34]"><input id="wb-reference-look" type="checkbox" checked> تفعيل النمط</label></div><p class="text-[11px] text-[#625B4D]">عند التفعيل يتوقف وضع الرسومات الحرة تلقائياً. أعد بناء المشاهد بعد تغيير النمط لتطبيق توزيع البطاقات.</p>`;
          el.wbIconResults.parentElement.parentElement.insertAdjacentElement('afterend',refPanel);
          refPanel.querySelector('#wb-reference-look').addEventListener('change',e=>{state.wbReferenceLook=e.target.checked;state.wbFreeform=!e.target.checked;if(e.target.checked){state.wbBoardTheme='warm';}WB.bgCacheKey=null;WB.boards.forEach(b=>{b._cache=null;computeBoardSlots(b);});if(state.wbScenes.length){renderScenesList();previewSceneInstant(state.wbCurrentSceneIdx||0);}showToast(e.target.checked?'تم تفعيل نمط السبورة الورقية.':'تم إيقاف النمط المرجعي.','success');});

          const geminiPanel = document.createElement('section');
          geminiPanel.id = 'wb-gemini-panel';
          geminiPanel.className = 'mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2';
          geminiPanel.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><p class="text-xs font-bold text-indigo-950">المخرج الفني الذكي — Gemini</p><p class="text-[11px] text-indigo-800">يفهم نوع النص، يدمج المقاطع المتقاربة عند الحاجة، ويختار رسماً وتكويناً بصرياً لكل مشهد. لا يعمل إلا عند إدخال مفتاح API.</p></div>
              <select id="wb-gemini-model" class="rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs"><option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (افتراضي)</option></select>
            </div>
            <div class="flex flex-wrap gap-2">
              <input id="wb-gemini-key" type="password" autocomplete="off" placeholder="Gemini API Key (لا يتم حفظه)" class="min-w-[220px] flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-mono" />
              <button id="wb-btn-gemini-director" type="button" class="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-800">حلّل المشاهد بواسطة Gemini</button>
            </div>
            <p id="wb-gemini-status" class="text-[11px] text-indigo-900">المحرك المحلي يعمل دون اتصال. استخدم Gemini اختيارياً لتحليل أعمق؛ يلزم اتصال بالإنترنت ومفتاح API وقد تُطبق رسوم حسب حساب Google.</p>
          `;
          el.wbIconResults.parentElement.parentElement.insertAdjacentElement('afterend', geminiPanel);
          geminiPanel.querySelector('#wb-btn-gemini-director').addEventListener('click', () => runGeminiSceneDirector());

          const credit = document.createElement('p');
          credit.className = 'text-[10px] text-[#9A8B7C] leading-snug mt-1 font-en';
          credit.dir = 'ltr';
          credit.textContent = 'Illustrations: OpenMoji (CC BY-SA 4.0) · Line Icons: Lucide & Tabler (MIT)';
          el.wbIconResults.parentElement.appendChild(credit);
        } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
      }

      // ==================== V44 PROFESSIONAL VISUAL ENGINES ====================
      // Engine A: creative brief for the existing Gemini art director.
      // Engine B: searchable, filterable vector library + user SVG import.
      // Engine C: per-scene animation controls and independently drawn SVG paths.
      function v44Escape(s) { return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
      function v44Category(ic) {
        const t = `${ic.name} ${(ic.tags || []).join(' ')}`.toLowerCase();
        const rules = [
          ['people', /person|people|human|man-|woman|boy|girl|face|user|avatar|worker|doctor|teacher|student|baby|family|character|body|head|hand|foot|eye|ear|nose|mouth|brain/],
          ['animals', /animal|cat|dog|bird|fish|horse|cow|lion|tiger|bear|wolf|fox|rabbit|snake|whale|dolphin|elephant|monkey|owl|bee|butterfly|paw/],
          ['buildings', /building|house|home|city|town|factory|office|school|hospital|church|mosque|castle|bridge|tower|skyscraper|store|shop|hotel|bank|stadium/],
          ['science', /science|atom|molecule|physics|chemistry|biology|microscope|telescope|lab|laboratory|dna|gene|cell|robot|ai-|artificial|computer|chip|cpu|circuit|technology|network|server|cloud|code|data/],
          ['business', /business|money|cash|coin|bank|wallet|finance|financial|budget|chart|graph|growth|profit|loss|market|trade|invoice|calculator|briefcase|work|salary|credit|payment|dollar|euro/],
          ['health', /health|medical|medicine|hospital|doctor|nurse|patient|pill|capsule|syringe|stethoscope|heart|lungs|bone|tooth|first-aid|thermometer|ambulance|healthcare/],
          ['history', /history|historical|globe|earth|world|map|compass|landmark|monument|pyramid|museum|ancient|temple|ship|explorer|flag|timeline|hourglass/],
          ['charts', /chart|graph|diagram|arrow|trend|bar-chart|line-chart|pie-chart|workflow|flowchart|analytics|statistics|percent|percentage|gauge|target|progress|route|network/],
          ['objects', /tool|hammer|wrench|screwdriver|key|book|pen|pencil|phone|camera|clock|watch|lamp|chair|table|cup|bottle|bag|box|car|bike|bicycle|bus|train|plane|rocket|food|kitchen|clothes|scissors/]
        ];
        for (const [cat, re] of rules) if (re.test(t)) return cat;
        return 'objects';
      }
      function v44License(ic) { return ic.kind === 'd' ? 'CC BY-SA 4.0' : 'MIT'; }
      function v44Style(ic) { return ic.kind === 'd' ? 'colored' : 'line'; }
      function v44GetActiveScene() { return state.wbScenes[state.wbCurrentSceneIdx] || null; }
      function v44ScheduleSave() { try { if (typeof v43ScheduleSave === 'function') v43ScheduleSave(); } catch (_) { if (window.p2aLogError) p2aLogError('04-whiteboard', _); } }

      function v44RenderAssetResults() {
        const host = document.getElementById('wb-v44-assets-results'); if (!host) return;
        if (!WB.ICONS) { host.innerHTML = '<p class="col-span-full text-xs text-slate-500">جارٍ تحميل مكتبة الرسومات المضمنة…</p>'; return; }
        const q = (document.getElementById('wb-v44-asset-query')?.value || '').trim().toLowerCase();
        const cat = document.getElementById('wb-v44-asset-category')?.value || 'all';
        const sty = document.getElementById('wb-v44-asset-style')?.value || 'all';
        const lic = document.getElementById('wb-v44-asset-license')?.value || 'all';
        let pool = WB.ICONS.filter(ic => {
          const category = v44Category(ic), license = v44License(ic), style = v44Style(ic);
          if (cat !== 'all' && category !== cat) return false;
          if (sty !== 'all' && style !== sty) return false;
          if (lic !== 'all' && license !== lic) return false;
          if (!q) return true;
          return `${ic.name} ${(ic.tags || []).join(' ')}`.toLowerCase().includes(q);
        });
        if (q) {
          const words = q.split(/\s+/).filter(Boolean);
          pool.sort((a,b) => {
            const score = x => words.reduce((n,w) => n + (x.name.toLowerCase().includes(w) ? 5 : (x.tags || []).some(t => t.includes(w)) ? 2 : 0),0);
            return score(b)-score(a);
          });
        }
        const total = pool.length; pool = pool.slice(0, 48);
        host.innerHTML = '';
        if (!pool.length) { host.innerHTML = '<p class="col-span-full text-xs text-slate-500 p-3">لا توجد نتائج بهذه التصفية. جرّب كلمة إنجليزية أو غيّر الفئة.</p>'; }
        pool.forEach(ic => {
          const b = document.createElement('button'); b.type='button';
          b.className='min-w-0 rounded-xl border border-slate-200 bg-white p-2 hover:border-indigo-400 hover:bg-indigo-50 transition text-center';
          b.title = `${ic.name} · ${v44License(ic)}`;
          b.innerHTML = `<div class="h-12 flex items-center justify-center">${iconThumbSvg(ic,38)}</div><div class="text-[10px] font-semibold truncate" dir="ltr">${v44Escape(ic.name)}</div><div class="text-[9px] text-slate-500">${v44Escape(v44Category(ic))} · ${v44Escape(v44License(ic))}</div>`;
          b.addEventListener('click', () => {
            const sc = v44GetActiveScene();
            if (!sc) { showToast('أنشئ المشاهد أولاً ثم اختر رسماً.', 'warning'); return; }
            stopWhiteboardPlayback(); sc.iconName = ic.key; sc.customSvgAssetId = null;
            sc.assetLicense = v44License(ic); sc.assetSource = ic.kind === 'd' ? 'OpenMoji' : 'Line Icons';
            renderScenesList(); syncSceneEditorInputs();
            animateSceneWithExactProgress(state.wbCurrentSceneIdx, Math.round(2600 / (state.wbDrawSpeed || 1.5)), {standalone:true});
            v44ScheduleSave(); showToast(`تم تطبيق ${ic.name} على المشهد الحالي`, 'success');
          }); host.appendChild(b);
        });
        const count = document.getElementById('wb-v44-assets-count'); if (count) count.textContent = `${total.toLocaleString()} نتيجة · عرض ${pool.length}`;
        // Also list user-imported SVG assets below the bundled catalogue.
        const customHost = document.getElementById('wb-v44-custom-results');
        if (customHost) {
          customHost.innerHTML='';
          (state.wbCustomAssets || []).forEach(asset => {
            const b=document.createElement('button'); b.type='button'; b.className='rounded-lg border border-violet-200 bg-violet-50 p-2 text-left hover:bg-violet-100';
            b.innerHTML=`<span class="block text-xs font-bold truncate">${v44Escape(asset.name)}</span><span class="block text-[9px] text-slate-600">${asset.paths.length} مسار · ترخيص يحدده المستخدم</span>`;
            b.addEventListener('click',()=>v44ApplyCustomAsset(asset.id)); customHost.appendChild(b);
          });
        }
      }
      function v44ApplyCustomAsset(id) {
        const sc=v44GetActiveScene(), asset=(state.wbCustomAssets||[]).find(a=>a.id===id);
        if(!sc || !asset) { showToast('أنشئ المشاهد أولاً أو أعد استيراد الرسم.', 'warning'); return; }
        stopWhiteboardPlayback(); sc.customSvgAssetId=id; sc.assetSource='SVG مرفوع'; sc.assetLicense=asset.license || 'غير محدد — راجع صاحب الملف';
        renderScenesList(); syncSceneEditorInputs(); animateSceneWithExactProgress(state.wbCurrentSceneIdx,2600,{standalone:true}); v44ScheduleSave();
        showToast(`تم إرفاق الرسم المتجهي: ${asset.name}`, 'success');
      }
      function v44ShapeToPath(el) {
        const tag=el.tagName.toLowerCase(), a=n=>parseFloat(el.getAttribute(n)||0);
        if(tag==='path') return el.getAttribute('d')||'';
        if(tag==='line') return `M${a('x1')} ${a('y1')} L${a('x2')} ${a('y2')}`;
        if(tag==='polyline'||tag==='polygon') { const pts=(el.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number); if(pts.length<4)return ''; let d=`M${pts[0]} ${pts[1]}`; for(let i=2;i+1<pts.length;i+=2)d+=` L${pts[i]} ${pts[i+1]}`; return tag==='polygon'?d+' Z':d; }
        if(tag==='rect') { const x=a('x'),y=a('y'),w=a('width'),h=a('height'); return `M${x} ${y} H${x+w} V${y+h} H${x} Z`; }
        if(tag==='circle'||tag==='ellipse') { const cx=a('cx'),cy=a('cy'),rx=tag==='circle'?a('r'):a('rx'),ry=tag==='circle'?a('r'):a('ry'); return `M${cx-rx} ${cy} A${rx} ${ry} 0 1 0 ${cx+rx} ${cy} A${rx} ${ry} 0 1 0 ${cx-rx} ${cy} Z`; }
        return '';
      }
      function v44ImportSvg(file) {
        if(!file || !/\.svg$/i.test(file.name) && file.type!=='image/svg+xml') { showToast('اختر ملف SVG صالحاً.', 'warning'); return; }
        if(file.size>3*1024*1024) { showToast('حجم SVG أكبر من 3 ميغابايت؛ قلّص الملف أولاً.', 'warning'); return; }
        const reader=new FileReader(); reader.onload=()=>{
          try {
            const doc=new DOMParser().parseFromString(String(reader.result),'image/svg+xml');
            if(doc.querySelector('parsererror')) throw new Error('ملف SVG غير صالح.');
            doc.querySelectorAll('script,foreignObject,iframe,object,embed,image,style,link').forEach(n=>n.remove());
            const root=doc.documentElement; if(root.nodeName.toLowerCase()!=='svg') throw new Error('الملف لا يحتوي على عنصر SVG رئيسي.');
            let vb=(root.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
            if(vb.length!==4 || vb.some(n=>!Number.isFinite(n)) || vb[2]<=0 || vb[3]<=0) {
              const w=parseFloat(root.getAttribute('width'))||512, h=parseFloat(root.getAttribute('height'))||512; vb=[0,0,w,h];
            }
            const liveSvg=document.importNode(root,true); liveSvg.setAttribute('width',String(vb[2])); liveSvg.setAttribute('height',String(vb[3]));
            liveSvg.style.cssText='position:fixed;left:-10000px;top:-10000px;width:'+vb[2]+'px;height:'+vb[3]+'px;visibility:hidden;pointer-events:none';
            document.body.appendChild(liveSvg);
            const nodes=[...liveSvg.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse')].slice(0,140);
            const paths=nodes.map((node)=>{let m=[1,0,0,1,0,0];try{const c=node.getCTM();if(c)m=[c.a,c.b,c.c,c.d,c.e,c.f];}catch (_) { if (window.p2aLogError) p2aLogError('04-whiteboard', _); };return {d:v44ShapeToPath(node),matrix:m,fill:(node.getAttribute('fill')||'none').slice(0,40),stroke:(node.getAttribute('stroke')||'#37332D').slice(0,40),width:Math.max(.5,Math.min(16,parseFloat(node.getAttribute('stroke-width'))||2.5))};}).filter(x=>x.d && x.d.length<30000);
            liveSvg.remove();
            if(!paths.length) throw new Error('لم أجد مسارات قابلة للتحريك. حوّل العناصر إلى Paths في برنامج الرسم ثم أعد التصدير.');
            const id='svg_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);
            const asset={id,name:file.name.replace(/\.svg$/i,''),viewBox:vb,paths,license:'غير محدد — أكد حقوق الاستخدام قبل النشر',createdAt:new Date().toISOString()};
            state.wbCustomAssets=state.wbCustomAssets||[]; state.wbCustomAssets.push(asset);
            try { localStorage.setItem('p2a_v44_custom_svg',JSON.stringify(state.wbCustomAssets)); } catch(e) { showToast('الرسم كبير للحفظ المحلي؛ سيبقى ضمن الجلسة الحالية.', 'warning'); }
            v44RenderAssetResults(); v44ApplyCustomAsset(id);
          } catch(err) { showToast(`تعذر استيراد SVG: ${err.message}`, 'error'); }
        }; reader.onerror=()=>showToast('تعذرت قراءة ملف SVG.', 'error'); reader.readAsText(file);
      }
      function v44DrawCustomSvg(ctx, scene, t) {
        const asset=(state.wbCustomAssets||[]).find(a=>a.id===scene.customSvgAssetId); if(!asset)return;
        const [vx,vy,vw,vh]=asset.viewBox, maxW=470,maxH=380, scale=Math.min(maxW/vw,maxH/vh);
        const ox=(1280-vw*scale)/2, oy=(720-vh*scale)/2;
        const anim=scene.anim||{}, entrance=anim.entrance||'fade', stagger=Number(anim.stagger)||.58;
        ctx.save();
        if(entrance==='fade') ctx.globalAlpha*=Math.max(0,Math.min(1,t*1.7));
        if(entrance==='pop') { const z=.82+.18*v44Ease(t,'easeOut'); ctx.translate(640,360);ctx.scale(z,z);ctx.translate(-640,-360); }
        if(entrance==='slide') ctx.translate((1-v44Ease(t,'easeOut'))*110,0);
        ctx.translate(ox,oy); ctx.scale(scale,scale);
        const n=asset.paths.length;
        asset.paths.forEach((p,i)=>{
          const start=i/n*stagger, local=Math.max(0,Math.min(1,(t-start)/Math.max(.12,1-start)));
          if(local<=0)return;
          try {
            const path=new Path2D(p.d); ctx.save();
            if(Array.isArray(p.matrix)&&p.matrix.length===6) ctx.transform(...p.matrix);
            ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=p.width; ctx.strokeStyle=p.stroke||'#37332D';
            // SVG paths are revealed sequentially; each path remains independently editable in the source SVG.
            const estimate=Math.max(24,Math.min(12000,p.d.length*2.15)); ctx.setLineDash([estimate]); ctx.lineDashOffset=estimate*(1-local);
            ctx.stroke(path); ctx.setLineDash([]);
            if(local>.94 && p.fill && p.fill!=='none') { ctx.fillStyle=p.fill; ctx.globalAlpha=Math.min(1,(local-.94)/.06); ctx.fill(path); }
            ctx.restore();
          } catch (_) { if (window.p2aLogError) p2aLogError('04-whiteboard', _); }
        });
        ctx.restore();
      }
      function v44Ease(t, kind) {
        t=Math.max(0,Math.min(1,t));
        if(kind==='linear')return t;
        if(kind==='easeIn')return t*t*t;
        if(kind==='easeOut')return 1-Math.pow(1-t,3);
        if(kind==='back') { const c=1.70158; return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2); }
        return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      }
      function v44ApplyAnimationControls() {
        const sc=v44GetActiveScene(); if(!sc)return;
        sc.anim=sc.anim||{};
        sc.anim.speed=Number(document.getElementById('wb-v44-speed')?.value||1);
        sc.anim.easing=document.getElementById('wb-v44-easing')?.value||'easeInOut';
        sc.anim.zoom=Number(document.getElementById('wb-v44-zoom')?.value||1);
        sc.anim.camera=document.getElementById('wb-v44-camera')?.value||'push';
        sc.anim.stagger=Number(document.getElementById('wb-v44-stagger')?.value||.58);
        sc.anim.entrance=document.getElementById('wb-v44-entrance')?.value||'fade';
        const board=WB.boards[sc.board]; if(board) { board.transition=document.getElementById('wb-v44-transition')?.value||'slideLeft'; board._cacheKey=null; }
        v44ScheduleSave(); previewSceneInstant(state.wbCurrentSceneIdx);
        showToast('تم تطبيق إعدادات التحريك على المشهد الحالي.', 'success');
      }
      function v44SyncAnimationControls() {
        const sc=v44GetActiveScene(); if(!sc)return; const a=sc.anim||{};
        const set=(id,val)=>{const e=document.getElementById(id);if(e)e.value=val;};
        set('wb-v44-speed',a.speed||1); set('wb-v44-easing',a.easing||'easeInOut'); set('wb-v44-zoom',a.zoom||1); set('wb-v44-stagger',a.stagger||.58); set('wb-v44-entrance',a.entrance||'fade'); set('wb-v44-camera',a.camera||'push');
        const board=WB.boards[sc.board]; set('wb-v44-transition',board?.transition||'slideLeft');
      }
      function v44BuildPanels() {
        if(document.getElementById('wb-v44-engines'))return;
        const anchor=document.getElementById('wb-gemini-panel')||el.wbIconResults?.parentElement?.parentElement; if(!anchor)return;
        const wrap=document.createElement('section'); wrap.id='wb-v44-engines'; wrap.className='mt-4 space-y-3';
        wrap.innerHTML=`
          <section class="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 space-y-3">
            <div class="flex items-center justify-between gap-2"><div><p class="text-sm font-extrabold text-indigo-950">① المخرج الفني الذكي — Creative Direction</p><p class="text-[11px] text-indigo-800">وجّه Gemini بحسب الجمهور ونوع السرد وكثافة العناصر. يحافظ على معنى النص واتساق الشخصيات وتنوع التكوينات.</p></div><span class="text-[10px] rounded-full bg-indigo-200 px-2 py-1 text-indigo-900">AI Director</span></div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label class="text-[10px] font-bold text-indigo-950">الجمهور المستهدف<select id="wb-art-audience" class="mt-1 w-full rounded-lg border border-indigo-200 bg-white p-2 text-xs"><option>متعلمين بالغين — شرح واضح وعميق</option><option>طلاب — تبسيط بصري تدريجي</option><option>أطفال — شخصيات مرحة وألوان واضحة</option><option>جمهور عام — وثائقي جذاب</option><option>متخصصون — رسوم دقيقة ومصطلحات</option></select></label>
              <label class="text-[10px] font-bold text-indigo-950">الأسلوب الفني<select id="wb-art-style" class="mt-1 w-full rounded-lg border border-indigo-200 bg-white p-2 text-xs"><option>سبورة مرسومة يدوياً — خطوط حبر</option><option>رسوم تعليمية تحريرية — Editorial Illustration</option><option>قصة سينمائية — Cinematic Storytelling</option><option>إنفوجرافيك حديث — Data Visualization</option><option>رسوم تشريحية وعلمية دقيقة</option><option>شخصيات كرتونية متناسقة</option></select></label>
              <label class="text-[10px] font-bold text-indigo-950">كثافة المشهد<select id="wb-art-density" class="mt-1 w-full rounded-lg border border-indigo-200 bg-white p-2 text-xs"><option>عنصر رئيسي واحد + تفاصيل داعمة قليلة</option><option>متوسطة — 2 إلى 4 عناصر مترابطة</option><option>غنية — مخططات وطبقات متعددة عند الحاجة</option><option>مبسطة جداً — فكرة واحدة في كل لقطة</option></select></label>
            </div>
            <p class="text-[10px] text-indigo-900">اكتب مفتاح Gemini في لوحة المخرج أعلاه ثم اضغط «حلّل المشاهد بواسطة Gemini». هذه الخيارات توسّع تعليمات المخرج ولا تستبدل المراجعة البشرية.</p>
          </section>
          <section class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-3">
            <div class="flex items-center justify-between gap-2"><div><p class="text-sm font-extrabold text-emerald-950">② مكتبة الرسومات المتجهة الاحترافية</p><p class="text-[11px] text-emerald-800">كتالوج مضمّن يقارب 5,863 رسماً متجهياً + استيراد SVG متعدد المسارات. البحث والفلاتر حسب الموضوع والأسلوب والترخيص.</p></div><span class="text-[10px] rounded-full bg-emerald-200 px-2 py-1 text-emerald-900">Vector Library</span></div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><input id="wb-v44-asset-query" class="rounded-lg border border-emerald-200 bg-white p-2 text-xs" placeholder="ابحث بالإنجليزية: doctor, brain, city, chart…"/><select id="wb-v44-asset-category" class="rounded-lg border border-emerald-200 bg-white p-2 text-xs"><option value="all">كل الموضوعات</option><option value="people">الشخصيات البشرية</option><option value="animals">الحيوانات</option><option value="buildings">المباني والمدن</option><option value="science">العلوم والتكنولوجيا</option><option value="business">الأعمال والمال</option><option value="health">الصحة والطب</option><option value="history">التاريخ والجغرافيا</option><option value="charts">الأسهم والمخططات</option><option value="objects">الأدوات والأشياء اليومية</option></select>
            <select id="wb-v44-asset-style" class="rounded-lg border border-emerald-200 bg-white p-2 text-xs"><option value="all">كل الأساليب</option><option value="line">خطوط متجهة (Line SVG)</option><option value="colored">رسوم ملونة (Doodle)</option></select><select id="wb-v44-asset-license" class="rounded-lg border border-emerald-200 bg-white p-2 text-xs"><option value="all">كل التراخيص</option><option value="MIT">MIT — أيقونات خطية</option><option value="CC BY-SA 4.0">CC BY-SA 4.0 — رسوم ملونة</option></select></div>
            <div class="flex flex-wrap items-center justify-between gap-2"><span id="wb-v44-assets-count" class="text-[10px] text-emerald-900">جارٍ تجهيز المكتبة…</span><label class="cursor-pointer rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800">＋ استيراد SVG قابل للتحريك<input id="wb-v44-svg-file" type="file" accept=".svg,image/svg+xml" class="hidden"/></label></div>
            <div id="wb-v44-assets-results" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-72 overflow-y-auto rounded-xl bg-white/70 p-2"></div>
            <div><p class="text-[10px] font-bold text-emerald-950 mb-1">رسومات SVG التي أضفتها أنت</p><div id="wb-v44-custom-results" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div></div>
            <p class="text-[10px] leading-relaxed text-emerald-900">التراخيص المعروضة تخص مجموعات المكتبة المضمّنة: الأيقونات الخطية وفق MIT والرسوم الملونة وفق CC BY-SA 4.0. ملفات SVG التي ترفعها موسومة «ترخيص غير محدد»؛ تأكد من حقوقها قبل الاستخدام التجاري. ليست هذه المكتبة مخزوناً مفتوحاً غير محدوداً أو بديلاً عن فحص كل أصل.</p>
          </section>
          <section class="rounded-2xl border border-violet-200 bg-violet-50/70 p-3 space-y-3">
            <div class="flex items-center justify-between gap-2"><div><p class="text-sm font-extrabold text-violet-950">③ محرك التحريك الاحترافي</p><p class="text-[11px] text-violet-800">سرعة رسم مستقلة لكل مشهد، منحنيات توقيت، تقريب كاميرا، انتقالات، ورسم SVG مساراً بعد مسار.</p></div><span class="text-[10px] rounded-full bg-violet-200 px-2 py-1 text-violet-900">Motion Engine</span></div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label class="text-[10px] font-bold text-violet-950">سرعة الرسم<select id="wb-v44-speed" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="0.55">بطيئة — 0.55×</option><option value="0.8">هادئة — 0.8×</option><option value="1" selected>طبيعية — 1×</option><option value="1.35">سريعة — 1.35×</option><option value="1.8">سريعة جداً — 1.8×</option></select></label>
              <label class="text-[10px] font-bold text-violet-950">منحنى الحركة<select id="wb-v44-easing" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="easeInOut">طبيعي سينمائي</option><option value="linear">خطي</option><option value="easeIn">تسارع تدريجي</option><option value="easeOut">تباطؤ نهائي</option><option value="back">ارتداد خفيف</option></select></label>
              <label class="text-[10px] font-bold text-violet-950">تقريب الكاميرا<select id="wb-v44-zoom" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="1">بدون تقريب</option><option value="1.05">خفيف 1.05×</option><option value="1.12">متوسط 1.12×</option><option value="1.2">قوي 1.20×</option></select></label>
              <label class="text-[10px] font-bold text-violet-950">تتابع أجزاء SVG<select id="wb-v44-stagger" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="0.35">متداخل</option><option value="0.58" selected>متوازن</option><option value="0.78">متتابع واضح</option><option value="0.9">جزءاً بعد جزء</option></select></label>
              <label class="text-[10px] font-bold text-violet-950">ظهور العنصر<select id="wb-v44-entrance" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="fade">تلاشي تدريجي</option><option value="pop">انبثاق ناعم</option><option value="slide">دخول جانبي</option><option value="none">بدون مؤثر</option></select></label>
              <label class="text-[10px] font-bold text-violet-950">حركة الكاميرا<select id="wb-v44-camera" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="push">تقريب تدريجي</option><option value="pull">ابتعاد تدريجي</option><option value="static">ثابتة</option></select></label>
            </div>
            <div class="flex flex-wrap items-end gap-2"><label class="text-[10px] font-bold text-violet-950 flex-1">انتقال المشهد<select id="wb-v44-transition" class="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-xs"><option value="slideLeft">انزلاق سينمائي</option><option value="zoomThrough">تقريب/اندفاع</option><option value="wipeReveal">كشف بالقلم</option><option value="flipBook">تقليب صفحة</option><option value="crossFadePan">تلاشي مع حركة كاميرا</option></select></label><button id="wb-v44-apply-motion" class="rounded-lg bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800">تطبيق على المشهد الحالي</button></div>
            <p class="text-[10px] text-violet-900">يعتمد رسم اليد ومسارات الأيقونات الحالية على محرك السبورة الأصلي. تحريك الشخصيات المفصل (عظام/مفاصل) وتحريك تعابير الوجه يتطلب ملفات SVG مفصّلة إلى طبقات ومهيّأة لذلك؛ هذه النسخة تدعم رسم المسارات المستوردة بالتتابع ولا تدّعي وجود نظام Rigging كامل.</p>
          </section>`;
        anchor.insertAdjacentElement('afterend',wrap);
        const q=wrap.querySelector('#wb-v44-asset-query');
        ['input','change'].forEach(ev=>{q.addEventListener(ev,()=>v44RenderAssetResults());wrap.querySelector('#wb-v44-asset-category').addEventListener(ev,()=>v44RenderAssetResults());wrap.querySelector('#wb-v44-asset-style').addEventListener(ev,()=>v44RenderAssetResults());wrap.querySelector('#wb-v44-asset-license').addEventListener(ev,()=>v44RenderAssetResults());});
        wrap.querySelector('#wb-v44-svg-file').addEventListener('change',e=>{v44ImportSvg(e.target.files?.[0]);e.target.value='';});
        wrap.querySelector('#wb-v44-apply-motion').addEventListener('click',v44ApplyAnimationControls);
        wrap.querySelector('#wb-v44-asset-query').addEventListener('keydown',e=>{if(e.key==='Enter')v44RenderAssetResults();});
        try { const saved=JSON.parse(localStorage.getItem('p2a_v44_custom_svg')||'[]'); if(!state.wbCustomAssets?.length)state.wbCustomAssets=saved; } catch (_) { if (window.p2aLogError) p2aLogError('04-whiteboard', _); }
        // Deferred until Whiteboard view is opened via P2A_ensureWhiteboardAssets()
      }
      // Wrap the existing frame renderer: keep its original drawing/hand system, then apply
      // scene-specific easing/camera and optional independently revealed SVG paths.
      const v44BaseRenderWhiteboardFrame = renderWhiteboardFrame;
      renderWhiteboardFrame = function(scene,t,opts={}) {
        const a=scene?.anim||{}; const eased=v44Ease(t,a.easing||'easeInOut');
        v44BaseRenderWhiteboardFrame(scene,eased,opts);
        const canvas=el.wbCanvas, ctx=canvas.getContext('2d');
        const targetZoom=Number(a.zoom)||1, progress=v44Ease(t,'easeInOut');
        const zoom=a.camera==='pull' ? targetZoom-(targetZoom-1)*progress : (a.camera==='static' ? targetZoom : 1+(targetZoom-1)*progress);
        if(zoom>1.001) {
          const snap=document.createElement('canvas'); snap.width=canvas.width; snap.height=canvas.height;
          snap.getContext('2d').drawImage(canvas,0,0); ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height);
          ctx.translate(canvas.width/2,canvas.height/2); ctx.scale(zoom,zoom); ctx.translate(-canvas.width/2,-canvas.height/2); ctx.drawImage(snap,0,0); ctx.restore();
        }
        if(scene?.customSvgAssetId) v44DrawCustomSvg(ctx,scene,Math.max(0,Math.min(1,eased)));
      };
      const v44BaseAnimateScene = animateSceneWithExactProgress;
      animateSceneWithExactProgress = function(idx,durationMs,opts={}) {
        const a=state.wbScenes[idx]?.anim||{}; const speed=Math.max(.35,Math.min(2.5,Number(a.speed)||1));
        return v44BaseAnimateScene(idx,durationMs/speed,opts);
      };
      // Keep new settings synchronized when the selected scene changes.
      const v44BaseSyncSceneEditorInputs=syncSceneEditorInputs;
      syncSceneEditorInputs=function(){v44BaseSyncSceneEditorInputs();v44SyncAnimationControls();};

      // ==================== WHITEBOARD CORE ENGINE v1.0 ====================
      // Timed semantic drawing actions are rendered on the same canvas path as preview and export.
      function wb45DrawActionPlan(ctx, scene, progress) {
        const actions = Array.isArray(scene.whiteboardActions) ? scene.whiteboardActions : [];
        if (!actions.length) return null;
        const S = WB.S || 1;
        ctx.save(); ctx.setTransform(S, 0, 0, S, 0, 0);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        let liveTip = null;
        const boardW = WB.W || 1280, boardH = WB.H || 720;
        actions.forEach((a, i) => {
          const start = Math.max(0, Math.min(.96, Number(a.start) || 0));
          const end = Math.max(start + .04, Math.min(1, Number(a.end) || 1));
          const p = wbClamp((progress - start) / (end - start));
          if (p <= 0) return;
          const x = Number(a.x) / 1000 * boardW, y = Number(a.y) / 1000 * boardH;
          const x2 = Number(a.x2) / 1000 * boardW, y2 = Number(a.y2) / 1000 * boardH;
          const ink = /^#[0-9a-f]{6}$/i.test(a.color || '') ? a.color : '#303030';
          ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 4.2;
          if (a.kind === 'text') {
            const txt = String(a.text || '').slice(0, 48);
            let size = txt.length > 30 ? 25 : txt.length > 20 ? 29 : txt.length > 12 ? 33 : 38;
            const arabic = /[\u0600-\u06FF]/.test(txt);
            const family = arabic ? '"Noto Naskh Arabic", Arial, sans-serif' : '"Patrick Hand", "Segoe Print", sans-serif';
            ctx.font = `${size}px ${family}`;
            while (ctx.measureText(txt).width > 455 && size > 22) { size -= 1; ctx.font = `${size}px ${family}`; }
            ctx.direction = arabic ? 'rtl' : 'ltr';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const w = Math.min(455, ctx.measureText(txt).width);
            ctx.save(); ctx.beginPath(); ctx.rect(x - w/2 - 5, y - size, (w + 10) * p, size * 2); ctx.clip();
            ctx.fillText(txt, x, y, 455); ctx.restore();
            if (p < 1) liveTip = devPt(ctx, x - w/2 + w*p, y);
          } else if (a.kind === 'arrow') {
            const pts = [{x,y},{x:x+(x2-x)*.34,y:y+(y2-y)*.34},{x:x+(x2-x)*.68,y:y+(y2-y)*.68},{x:x2,y:y2}];
            liveTip = strokePolyProgress(ctx, pts, wbClamp(p/.82));
            const hp = wbClamp((p-.78)/.22), ang = Math.atan2(y2-y,y2===y ? x2-x : x2-x);
            if (hp > 0) {
              const head = [{x:x2-19*Math.cos(ang-.52),y:y2-19*Math.sin(ang-.52)},{x:x2,y:y2},{x:x2-19*Math.cos(ang+.52),y:y2-19*Math.sin(ang+.52)}];
              liveTip = strokePolyProgress(ctx, head, hp) || liveTip;
            }
          } else if (a.kind === 'circle') {
            const rx = Math.max(12, Math.abs(x2-x)), ry = Math.max(12, Math.abs(y2-y));
            liveTip = strokePolyProgress(ctx, wobbleEllipse(x,y,rx,ry,(scene.seed||1)+i), p);
          } else if (a.kind === 'underline' || a.kind === 'line') {
            liveTip = strokePolyProgress(ctx, [{x,y},{x:x+(x2-x)*.33,y:y+(y2-y)*.33},{x:x+(x2-x)*.67,y:y+(y2-y)*.67},{x:x2,y:y2}], p);
          }
          ctx.restore();
        });
        ctx.restore();
        return liveTip;
      }
      const wb45BaseRenderFrame = renderWhiteboardFrame;
      function wb46RenderSemanticScene(scene, t, opts = {}) {
        const canvas = el.wbCanvas, ctx = canvas.getContext('2d');
        const board = WB.boards[scene.board];
        if (!board) return;
        const S = WB.S || 1;
        // Clear every frame and paint only the paper/board background. Do not render the
        // legacy title + card + icon + paragraph underneath the Gemini plan (the source of overlaps).
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawWhiteboardBackground(ctx, WB.W, WB.H, board);
        ctx.save();
        ctx.setTransform(S, 0, 0, S, 0, 0);
        const ink = state.wbReferenceLook ? '#37332D' : state.wbMarkerColor;
        const accent = state.wbReferenceLook ? '#687447' : (scene.accent || '#B45309');
        const ic = WB.byName.get(scene.iconName);
        let illustrationTip = null;
        if (ic) {
          // A large uncluttered hero drawing occupies the left third of the board.
          const box = { x: 105, y: 205, s: 330 };
          illustrationTip = drawIconStrokes(ctx, ic, box, wbClamp(t / 0.72), wbClamp(t / 0.72) * 0.34, ink, accent);
        } else {
          // Reliable hand-drawn person sketch fallback if no library match exists.
          const p = wbClamp(t / 0.72);
          const pts = [
            [{x:270,y:255},{x:270,y:315},{x:270,y:350}],
            [{x:270,y:350},{x:220,y:420},{x:205,y:515}],
            [{x:270,y:350},{x:320,y:420},{x:335,y:515}],
            [{x:270,y:380},{x:190,y:425},{x:160,y:485}],
            [{x:270,y:380},{x:350,y:425},{x:380,y:485}]
          ];
          pts.forEach(path => { illustrationTip = strokePolyProgress(ctx, path, p) || illustrationTip; });
          ctx.beginPath(); ctx.arc(270, 220, 42, 0, Math.PI * 2 * p); ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.stroke();
        }
        ctx.restore();
        // Actions are drawn after the illustration, in the reserved right-side workspace.
        const actionTip = wb45DrawActionPlan(ctx, scene, t);
        const live = actionTip || illustrationTip;
        if (opts.hand && t < .985 && state.wbShowHand !== false) ((window.P2A_HOOKS && window.P2A_HOOKS.drawHand) || drawHandNear)(ctx, live);
        SFX.pen(live);
      }
      renderWhiteboardFrame = function(scene, t, opts = {}) {
        if (!scene || !Array.isArray(scene.whiteboardActions) || !scene.whiteboardActions.length) return wb45BaseRenderFrame(scene, t, opts);
        return wb46RenderSemanticScene(scene, t, opts);
      };
      function wb45RefreshActionEditor() {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        const field = document.getElementById('wb45-action-json');
        if (field) field.value = sc ? JSON.stringify(sc.whiteboardActions || [], null, 2) : '[]';
        const label = document.getElementById('wb45-action-count');
        if (label) label.textContent = sc ? `${(sc.whiteboardActions || []).length} إجراءات رسم في هذا المشهد` : 'أنشئ المشاهد أولاً';
      }
      function wb45ApplyActionEditor() {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        const field = document.getElementById('wb45-action-json');
        if (!sc || !field) return;
        try {
          const a = JSON.parse(field.value);
          if (!Array.isArray(a) || a.length > 12) throw new Error('يجب إدخال قائمة من 0 إلى 12 إجراءً.');
          sc.whiteboardActions = a.map((v,i) => ({
            kind: ['text','arrow','circle','underline','line'].includes(v.kind) ? v.kind : 'text',
            text: String(v.text || '').slice(0,48),
            x: Math.max(0,Math.min(1000,Number(v.x)||0)), y: Math.max(0,Math.min(1000,Number(v.y)||0)),
            x2: Math.max(0,Math.min(1000,Number(v.x2)||0)), y2: Math.max(0,Math.min(1000,Number(v.y2)||0)),
            start: Math.max(0,Math.min(.96,Number(v.start)||0)), end: Math.max(.04,Math.min(1,Number(v.end)||1)),
            color: /^#[0-9a-f]{6}$/i.test(v.color||'') ? v.color : '#303030'
          }));
          v43SaveLocal(); wb45RefreshActionEditor(); previewSceneInstant(state.wbCurrentSceneIdx);
          showToast('تم تحديث خطة الرسم لهذا المشهد.', 'success');
        } catch(e) { showToast('خطة الرسم غير صالحة: ' + e.message, 'error'); }
      }
      function wb45BuildPanel() {
        if (document.getElementById('wb45-core-panel')) return;
        const host = document.getElementById('wb-v44-engines'); if (!host) return;
        const panel = document.createElement('section'); panel.id = 'wb45-core-panel';
        panel.className = 'rounded-2xl border border-amber-300 bg-amber-50/80 p-3 space-y-2';
        panel.innerHTML = `<div class="flex items-center justify-between gap-2"><div><p class="text-sm font-extrabold text-amber-950">③ Whiteboard Core Engine — خطة الرسم المتزامن</p><p class="text-[11px] text-amber-900">يحوّل قرارات المخرج إلى نصوص وأسهم ودوائر وخطوط مرسومة تدريجياً على لوحة الفيديو نفسها. تُستخدم الخطة في المعاينة والتصدير.</p></div><span class="rounded-full bg-amber-200 px-2 py-1 text-[10px] text-amber-950">Core v1.1</span></div><div id="wb45-action-count" class="text-xs font-bold text-amber-950">أنشئ المشاهد ثم شغّل المخرج الفني.</div><textarea id="wb45-action-json" dir="ltr" spellcheck="false" class="w-full min-h-36 rounded-lg border border-amber-300 bg-white p-2 font-mono text-[11px]" placeholder='[{"kind":"text","text":"Small company","x":300,"y":350,"x2":300,"y2":350,"start":0,"end":0.3,"color":"#303030"}]'></textarea><div class="flex flex-wrap gap-2"><button id="wb45-apply-actions" class="rounded-lg bg-amber-800 px-3 py-2 text-xs font-bold text-white">تطبيق خطة الرسم</button><button id="wb45-example-actions" class="rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-950">إدراج مثال توضيحي</button></div><p class="text-[10px] text-amber-900">الإحداثيات من 0 إلى 1000. الأنواع: text, arrow, circle, underline, line. التوقيت start/end من 0 إلى 1 من مدة رسم المشهد. الخطة المولدة بالذكاء الاصطناعي تحتاج مفتاح Gemini؛ ويمكن تعديلها يدوياً هنا.</p>`;
        host.appendChild(panel);
        document.getElementById('wb45-apply-actions').addEventListener('click', wb45ApplyActionEditor);
        document.getElementById('wb45-example-actions').addEventListener('click', () => {
          const f=document.getElementById('wb45-action-json'); if(!f)return;
          f.value=JSON.stringify([
            {kind:'text',text:'صاحب الشركة',x:680,y:230,x2:680,y2:230,start:0,end:.22,color:'#303030'},
            {kind:'circle',text:'',x:680,y:390,x2:735,y2:455,start:.18,end:.43,color:'#303030'},
            {kind:'text',text:'شركة صغيرة',x:680,y:555,x2:680,y2:555,start:.36,end:.55,color:'#303030'},
            {kind:'arrow',text:'',x:520,y:430,x2:900,y2:300,start:.52,end:.78,color:'#B45309'},
            {kind:'text',text:'شركة عالمية',x:890,y:585,x2:890,y2:585,start:.76,end:1,color:'#303030'}
          ],null,2);
        });
        wb45RefreshActionEditor();
      }
      const wb45BaseSyncInputs = syncSceneEditorInputs;
      syncSceneEditorInputs = function() { wb45BaseSyncInputs(); wb45RefreshActionEditor(); };

      // ==================== EVENT LISTENERS ====================
      el.navAudioStudio.addEventListener('click', () => switchMainView('audio'));
      el.navWhiteboardStudio.addEventListener('click', () => switchMainView('whiteboard'));
      el.btnGoWhiteboard.addEventListener('click', () => switchMainView('whiteboard'));

      el.textInput.addEventListener('input', () => { ++WB.token; state.rawText = el.textInput.value; state.wbScenes = []; refreshDocumentState(); });
      el.tabEditor.addEventListener('click', () => setTab('editor'));
      el.tabReader.addEventListener('click', () => setTab('reader'));

      const btnImportUrl = document.getElementById('btn-import-url');
      if (btnImportUrl) btnImportUrl.addEventListener('click', importArticleFromUrl);
      const urlModal = document.getElementById('url-import-modal');
      const btnCloseUrl = document.getElementById('btn-close-url-modal');
      const btnCancelUrl = document.getElementById('btn-cancel-url-modal');
      const btnConfirmUrl = document.getElementById('btn-confirm-url-modal');
      const urlInp = document.getElementById('url-import-input');
      if (btnCloseUrl && urlModal) btnCloseUrl.addEventListener('click', () => urlModal.classList.add('hidden'));
      if (btnCancelUrl && urlModal) btnCancelUrl.addEventListener('click', () => urlModal.classList.add('hidden'));
      if (btnConfirmUrl && urlModal && urlInp) btnConfirmUrl.addEventListener('click', () => {
        const u = urlInp.value;
        urlModal.classList.add('hidden');
        executeImportFromUrl(u);
      });

      const btnQc = document.getElementById('wb-btn-qc');
      const btnQaSuite = document.getElementById('wb-btn-qa-suite');
      const qcModal = document.getElementById('wb-qc-modal');
      const qcClose = document.getElementById('wb-qc-close');
      const qcCancel = document.getElementById('wb-qc-cancel');
      const qcProceed = document.getElementById('wb-qc-proceed');
      if (btnQc) btnQc.addEventListener('click', () => showQcModal(true));
      if (btnQaSuite) btnQaSuite.addEventListener('click', runStudioQaSuite);
      if (qcClose && qcModal) qcClose.addEventListener('click', () => qcModal.classList.add('hidden'));
      if (qcCancel && qcModal) qcCancel.addEventListener('click', () => qcModal.classList.add('hidden'));
      if (qcProceed && qcModal) qcProceed.addEventListener('click', () => { qcModal.classList.add('hidden'); exportWhiteboardVideo(); });
      el.btnPaste.addEventListener('click', async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (text) { state.rawText = text; el.textInput.value = text; state.wbScenes = []; refreshDocumentState(); showToast('تم لصق النص', 'success'); }
        } catch (e) { showToast('اضغط Ctrl+V داخل مربع النص للصق', 'info'); el.textInput.focus(); }
      });
      el.btnCopy.addEventListener('click', async () => {
        if (!el.textInput.value.trim()) return;
        try { await navigator.clipboard.writeText(el.textInput.value); showToast('تم نسخ النص', 'success'); }
        catch (e) { el.textInput.select(); document.execCommand('copy'); showToast('تم نسخ النص', 'success'); }
      });
      el.btnClear.addEventListener('click', () => { stopPlayback(); state.rawText = ''; el.textInput.value = ''; state.wbScenes = []; refreshDocumentState(); });

      el.btnSamplePaper.addEventListener('click', () => {
        stopPlayback(); state.rawText = SAMPLE_TEXTS.paper; el.textInput.value = state.rawText; state.wbScenes = [];
        refreshDocumentState(); if (state.mainView === 'whiteboard') buildWhiteboardScenesFromText();
        showToast('تم تحميل ورقة بحثية تجريبية', 'info');
      });
      el.btnSampleStory.addEventListener('click', () => {
        stopPlayback(); state.rawText = SAMPLE_TEXTS.habits; el.textInput.value = state.rawText; state.wbScenes = [];
        refreshDocumentState(); if (state.mainView === 'whiteboard') buildWhiteboardScenesFromText();
        showToast('تم تحميل مقال العادات الذرية التجريبي', 'info');
      });
      const btnSampleNovel = document.getElementById('btn-sample-novel');
      if (btnSampleNovel) {
        btnSampleNovel.addEventListener('click', () => {
          stopPlayback(); state.rawText = SAMPLE_TEXTS.novel; el.textInput.value = state.rawText; state.wbScenes = [];
          refreshDocumentState(); if (state.mainView === 'whiteboard') buildWhiteboardScenesFromText();
          showToast('تم تحميل قصة تجريبية مع تفعيل المشاهد الكرتونية', 'success');
        });
      }

      el.dropZone.addEventListener('click', (e) => { if (!e.target.closest('label')) el.fileInput.click(); });
      el.fileInput.addEventListener('change', (e) => { if (e.target.files?.[0]) { handleFileUpload(e.target.files[0]); e.target.value = ''; } });
      el.dropZone.addEventListener('dragover', (e) => { e.preventDefault(); el.dropZone.classList.add('border-[#C26D2D]'); });
      el.dropZone.addEventListener('dragleave', () => el.dropZone.classList.remove('border-[#C26D2D]'));
      el.dropZone.addEventListener('drop', (e) => { e.preventDefault(); el.dropZone.classList.remove('border-[#C26D2D]'); if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]); });

      el.modeFull.addEventListener('click', () => {
        stopPlayback(); state.readingMode = 'full';
        el.modeFull.className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition';
        el.modeSummary.className = 'px-2.5 py-1 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition';
        refreshDocumentState();
      });
      el.modeSummary.addEventListener('click', () => {
        stopPlayback(); state.readingMode = 'summary';
        el.modeSummary.className = 'px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition';
        el.modeFull.className = 'px-2.5 py-1 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition';
        refreshDocumentState();
      });
      el.optSkipCitations.addEventListener('change', (e) => { state.skipCitations = e.target.checked; refreshDocumentState(); });
      el.optSkipClutter.addEventListener('change', (e) => { state.skipClutter = e.target.checked; refreshDocumentState(); });

      el.btnBookmarkCurrent.addEventListener('click', () => {
        const sentence = state.sentences[state.currentIndex];
        if (!sentence || state.bookmarks.some((b) => b.text === sentence)) return;
        state.bookmarks.unshift({ text: sentence, date: Date.now() });
        try { localStorage.setItem('p2a_bookmarks', JSON.stringify(state.bookmarks)); } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
        renderBookmarks(); renderReaderView(); showToast('تم حفظ الإشارة المرجعية', 'success');
      });

      el.engineBrowser.addEventListener('click', () => setEngine('browser'));
      el.engineAi.addEventListener('click', () => setEngine('ai'));
      el.browserVoiceSelect.addEventListener('change', (e) => { state.selectedBrowserVoiceURI = e.target.value; if (state.isPlaying && !state.isPaused) playCurrent(); });
      el.btnPreviewVoice.addEventListener('click', () => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance('Hello! This is a preview of your selected English voice.');
        u.lang = 'en-US'; u.rate = state.speed; u.pitch = state.pitch;
        const chosen = state.browserVoices.find((v) => v.voiceURI === state.selectedBrowserVoiceURI);
        if (chosen) u.voice = chosen;
        window.speechSynthesis.speak(u);
      });

      el.speedRange.addEventListener('input', (e) => { state.speed = parseFloat(e.target.value); el.speedValue.textContent = `${state.speed.toFixed(1)}x`; refreshDocumentState(); });
      el.pitchRange.addEventListener('input', (e) => { state.pitch = parseFloat(e.target.value); el.pitchValue.textContent = state.pitch.toFixed(2); });

      el.btnPlayPause.addEventListener('click', togglePlayPause);
      el.btnStop.addEventListener('click', stopPlayback);
      el.btnPrev.addEventListener('click', () => jumpToSentence(state.currentIndex - 1, true));
      el.btnNext.addEventListener('click', () => jumpToSentence(state.currentIndex + 1, true));
      el.btnGenerateMp3.addEventListener('click', generateMp3);

      // Whiteboard Listeners
      el.wbBtnRebuild.addEventListener('click', buildWhiteboardScenesFromText);
      el.wbBtnPlay.addEventListener('click', playAllWhiteboardScenes);
      el.wbBtnStop.addEventListener('click', stopWhiteboardPlayback);
      el.wbBtnReplayScene.addEventListener('click', () => {
        state.wbIsPlaying = true;
        playSceneSyncedWithVoice(state.wbCurrentSceneIdx).then(() => stopWhiteboardPlayback());
      });
      el.wbOptHand.addEventListener('change', (e) => { state.wbShowHand = e.target.checked; previewSceneInstant(state.wbCurrentSceneIdx); });
      el.wbMarkerColor.addEventListener('change', (e) => { state.wbMarkerColor = e.target.value; previewSceneInstant(state.wbCurrentSceneIdx); });
      el.wbBtnExportVideo.addEventListener('click', exportWhiteboardVideo);
      const btnCancelExp = document.getElementById('wb-btn-cancel-export');
      if (btnCancelExp) btnCancelExp.addEventListener('click', () => {
        WB.token++;
        stopWhiteboardPlayback();
        el.wbRecordingPill.classList.add('hidden');
        el.wbBtnExportVideo.disabled = false;
        state.wbIsRecording = false;
        showToast('تم إلغاء تصدير الفيديو', 'info');
      });

      el.wbSceneTitleInput.addEventListener('input', (e) => {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        if (sc) { setBoardTitle(sc, e.target.value); renderScenesList(); previewSceneInstant(state.wbCurrentSceneIdx); }
      });
      el.wbSceneBulletsInput.addEventListener('input', (e) => {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        if (sc) { sc.bullets = e.target.value.split('|').map((s) => s.trim()).filter(Boolean); previewSceneInstant(state.wbCurrentSceneIdx); }
      });
      el.wbSceneTextInput.addEventListener('input', (e) => {
        const sc = state.wbScenes[state.wbCurrentSceneIdx];
        if (sc) { sc.text = e.target.value; renderScenesList(); previewSceneInstant(state.wbCurrentSceneIdx); }
      });
      el.wbBtnIconSearch.addEventListener('click', () => searchGithubIcons(el.wbIconSearchInput.value));
      el.wbIconSearchInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') searchGithubIcons(el.wbIconSearchInput.value); });

      // Init
      el.textInput.value = state.rawText;
      renderAiVoicesGrid();
      renderBookmarks();
      refreshDocumentState();
      injectWbControls();

      // ==================== V43 PROJECT + NARRATION WORKSPACE ====================
      // Project files are portable JSON. Image objects and transient render caches are deliberately excluded.
      const v43Panel = document.createElement('section');
      v43Panel.id = 'v43-project-panel';
      v43Panel.className = 'mb-3 rounded-2xl border border-[#D9C9B6] bg-[#FFFDF9] p-3 shadow-sm';
      v43Panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div><h3 class="text-sm font-extrabold text-[#2C221E]">مساحة المشروع — Project Workspace</h3><p class="text-[11px] text-[#786557]">حفظ واستعادة المشروع، مع إمكانية استخدام تعليقك الصوتي الأصلي بدلاً من الصوت الاصطناعي.</p></div>
          <span id="v43-autosave-status" class="text-[10px] rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1">الحفظ التلقائي جاهز</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div class="rounded-xl border border-[#E8DDD0] bg-[#FAF6F0] p-2.5 space-y-2">
            <label class="block text-[11px] font-bold text-[#5C4B3E]" for="v43-project-name">اسم المشروع</label>
            <input id="v43-project-name" class="w-full rounded-lg border border-[#E5D9CA] bg-white px-3 py-2 text-xs" value="مشروعي الأول" />
            <div class="flex flex-wrap gap-2">
              <button id="v43-save-project" class="rounded-lg bg-[#2C1E16] px-3 py-2 text-xs font-bold text-white">تنزيل المشروع JSON</button>
              <button id="v43-load-project-btn" class="rounded-lg bg-[#EDE3D7] px-3 py-2 text-xs font-bold text-[#4A382B]">فتح مشروع</button>
              <input id="v43-load-project" type="file" accept=".json,application/json" class="hidden" />
            </div>
          </div>
          <div class="rounded-xl border border-[#E8DDD0] bg-[#FAF6F0] p-2.5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2"><label class="text-[11px] font-bold text-[#5C4B3E]" for="v43-narration-file">التعليق الصوتي الأصلي</label><span id="v43-audio-duration" class="text-[10px] text-[#786557]">لم يتم تحميل صوت</span></div>
            <input id="v43-narration-file" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" class="block w-full text-[11px] text-[#5C4B3E]" />
            <div class="flex flex-wrap gap-2"><button id="v43-clear-audio" class="rounded-lg bg-[#EDE3D7] px-3 py-2 text-xs font-bold text-[#4A382B]" disabled>إزالة التعليق الصوتي</button><span id="v43-audio-name" class="self-center min-w-0 truncate text-[10px] text-[#786557]">سيتم توزيع المشاهد على مدة الملف الصوتي.</span></div>
          </div>
        </div>
        <p class="mt-2 text-[10px] leading-relaxed text-[#8A7664]">ملاحظة: ملف JSON لا يضمّن الصور أو ملف التعليق الصوتي؛ أعد رفعهما بعد فتح المشروع. توزيع زمن المشاهد على الصوت تقديري حسب عدد كلمات كل مشهد، وليس محاذاة تلقائية دقيقة للكلام. التصدير يستخدم الترميز الذي يدعمه المتصفح؛ WebM يبقى WebM حقيقياً وليس MP4 بتغيير الامتداد.</p>`;
      const wbCanvasHost = document.getElementById('wb-canvas');
      if (wbCanvasHost && wbCanvasHost.parentElement) wbCanvasHost.parentElement.insertAdjacentElement('beforebegin', v43Panel);

      const v43Status = document.getElementById('v43-autosave-status');
      const v43ProjectName = document.getElementById('v43-project-name');
      const v43AudioFile = document.getElementById('v43-narration-file');
      const v43ClearAudio = document.getElementById('v43-clear-audio');
      const v43AudioDuration = document.getElementById('v43-audio-duration');
      const v43AudioName = document.getElementById('v43-audio-name');
      let v43SaveTimer = null;
      function v43ProjectPayload() {
        const scenes = JSON.parse(JSON.stringify(state.wbScenes || [], (key, value) => {
          if (key.startsWith('_') || ['aiImg','image','img','canvas','ctx','_cache'].includes(key)) return undefined;
          if (typeof HTMLImageElement !== 'undefined' && value instanceof HTMLImageElement) return undefined;
          if (typeof HTMLCanvasElement !== 'undefined' && value instanceof HTMLCanvasElement) return undefined;
          return value;
        }));
        return { format: 'paper2audio-project', version: 2, savedAt: new Date().toISOString(), name: state.wbProjectName || 'مشروع بدون اسم', rawText: state.rawText || '', scenes, customAssets: state.wbCustomAssets || [], settings: { markerColor: state.wbMarkerColor, showHand: state.wbShowHand, studioMode: state.wbStudioMode || 'auto', boardTheme: state.wbBoardTheme || 'warm', artStyle: state.wbArtStyle || 'sketch', drawSpeed: state.wbDrawSpeed || 1.5, fps: state.wbFps || 30, exportScale: state.wbExpS || 1 } };
      }
      function v43SaveLocal() {
        try {
          state.wbProjectName = v43ProjectName.value.trim() || 'مشروعي الأول';
          const payload = v43ProjectPayload();
          const serialized = JSON.stringify(payload);
          if (serialized.length > 4_500_000) throw new Error('حجم المشروع كبير للحفظ المحلي');
          localStorage.setItem('p2a_v43_autosave', serialized);
          if (v43Status) { v43Status.textContent = 'تم الحفظ تلقائياً'; v43Status.className = 'text-[10px] rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1'; }
        } catch (err) {
          p2aLogError('Autosave.localStorage', err);
          if (v43Status) { v43Status.textContent = 'امتلأت الذاكرة المحلية — نزّل JSON'; v43Status.className = 'text-[10px] rounded-full bg-amber-50 text-amber-800 px-2.5 py-1'; }
        }
      }
      function v43ScheduleSave() {
        if (v43Status) v43Status.textContent = 'تغييرات غير محفوظة…';
        clearTimeout(v43SaveTimer); v43SaveTimer = setTimeout(v43SaveLocal, 900);
      }
      function v43ApplyProject(p) {
        if (!p || p.format !== 'paper2audio-project' || !Array.isArray(p.scenes) || typeof p.rawText !== 'string') throw new Error('ملف المشروع غير صالح أو غير مدعوم');
        state.rawText = p.rawText; state.wbScenes = p.scenes; state.wbCustomAssets = Array.isArray(p.customAssets) ? p.customAssets : (state.wbCustomAssets || []); state.wbCurrentSceneIdx = 0;
        state.wbProjectName = String(p.name || 'مشروع مستورد'); v43ProjectName.value = state.wbProjectName;
        if (p.settings) {
          state.wbMarkerColor = p.settings.markerColor || state.wbMarkerColor;
          state.wbShowHand = p.settings.showHand !== false;
          state.wbStudioMode = p.settings.studioMode || 'auto';
          state.wbBoardTheme = p.settings.boardTheme || 'warm';
          state.wbArtStyle = p.settings.artStyle || 'sketch';
          state.wbDrawSpeed = Number(p.settings.drawSpeed) || 1.5;
          state.wbFps = Number(p.settings.fps) || 30;
          state.wbExpS = Number(p.settings.exportScale) || 1;
        }
        if (el.textInput) el.textInput.value = state.rawText;
        refreshDocumentState(); renderScenesList(); syncSceneEditorInputs();
        WB.boards.forEach(b => { b._cache = null; b._cacheKey = null; }); WB.bgCacheKey = null;
        if (state.wbScenes.length) previewSceneInstant(0);
        v43SaveLocal(); showToast('تم فتح المشروع واستعادة المشاهد والإعدادات.', 'success');
      }
      document.getElementById('v43-save-project').addEventListener('click', () => {
        try {
          state.wbProjectName = v43ProjectName.value.trim() || 'مشروعي الأول';
          const blob = new Blob([JSON.stringify(v43ProjectPayload(), null, 2)], {type:'application/json'});
          const url = URL.createObjectURL(blob); const a = document.createElement('a');
          a.href = url; a.download = (state.wbProjectName.replace(/[^\p{L}\p{N}_-]+/gu,'_') || 'whiteboard-project') + '.json'; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500); v43SaveLocal();
          showToast('تم تنزيل ملف المشروع JSON.', 'success');
        } catch (err) { showToast('تعذر حفظ المشروع: ' + err.message, 'error'); }
      });
      document.getElementById('v43-load-project-btn').addEventListener('click', () => document.getElementById('v43-load-project').click());
      document.getElementById('v43-load-project').addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        try { v43ApplyProject(JSON.parse(await f.text())); } catch (err) { showToast('تعذر فتح المشروع: ' + err.message, 'error'); }
        e.target.value = '';
      });
      v43ProjectName.addEventListener('input', v43ScheduleSave);
      if (el.textInput) el.textInput.addEventListener('input', v43ScheduleSave);
      ['wb-scene-title-input','wb-scene-bullets-input','wb-scene-text-input'].forEach(id => { const n=document.getElementById(id); if(n) n.addEventListener('input',v43ScheduleSave); });
      const v43OriginalBuild = buildWhiteboardScenesFromText;
      buildWhiteboardScenesFromText = async function() { await v43OriginalBuild(); v43ScheduleSave(); };
      v43ClearAudio.addEventListener('click', () => {
        state.wbNarrationBuffer = null; state.wbNarrationName = ''; state.wbNarrationDuration = 0;
        v43AudioDuration.textContent = 'لم يتم تحميل صوت'; v43AudioName.textContent = 'سيتم استخدام محرك الصوت المحدد في الاستوديو.';
        v43ClearAudio.disabled = true; v43AudioFile.value = ''; showToast('تمت إزالة التعليق الصوتي الأصلي.', 'info');
      });
      v43AudioFile.addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) throw new Error('المتصفح لا يدعم فك ترميز الصوت');
          const ctx = new Ctx(); const ab = await f.arrayBuffer();
          const decoded = await ctx.decodeAudioData(ab.slice(0)); await ctx.close();
          state.wbNarrationBuffer = decoded; state.wbNarrationName = f.name; state.wbNarrationDuration = decoded.duration;
          const mins = Math.floor(decoded.duration/60), secs = Math.round(decoded.duration%60);
          v43AudioDuration.textContent = `${mins}:${String(secs).padStart(2,'0')} · ${decoded.numberOfChannels} قناة`;
          v43AudioName.textContent = f.name; v43ClearAudio.disabled = false;
          showToast('تم تحميل التعليق الصوتي. سيُزامَن طول المشاهد مع مدة التسجيل عند التصدير.', 'success');
        } catch (err) { showToast('تعذر تحميل الملف الصوتي: ' + (err.message || 'صيغة غير مدعومة'), 'error'); }
        e.target.value = '';
      });
      // Restore the last local draft when available; never overwrite an existing current session.
      try {
        const draft = localStorage.getItem('p2a_v43_autosave');
        if (draft && !state.wbScenes.length) { const p = JSON.parse(draft); if (p && p.format === 'paper2audio-project') { state.wbProjectName = p.name || 'مشروعي الأول'; v43ProjectName.value = state.wbProjectName; if (p.scenes && p.scenes.length) v43ApplyProject(p); } }
      } catch (e) { if (window.p2aLogError) p2aLogError('04-whiteboard', e); }
      setInterval(() => { if (state.wbScenes.length || (state.rawText && state.rawText !== SAMPLE_TEXTS.habits)) v43SaveLocal(); }, 15000);

      window.P2A_ensureWhiteboardAssets = function () {
        if (window._p2aWbAssetsStarted) return;
        window._p2aWbAssetsStarted = true;
        ensureFonts();
        loadIconPack()
          .then(() => { if (typeof v44RenderAssetResults === 'function') v44RenderAssetResults(); })
          .catch(() => {
            const c = document.getElementById('wb-v44-assets-count');
            if (c) c.textContent = 'تعذر تحميل كتالوج الرسومات';
          });
      };
      // Only load Whiteboard icon/doodle packs immediately if Whiteboard view is active
      try {
        const _initMode = new URLSearchParams(window.location.search).get('mode');
        if (_initMode !== 'audio' && !el.viewWhiteboardStudio.classList.contains('hidden')) {
          window.P2A_ensureWhiteboardAssets();
        }
      } catch (_) { if (window.p2aLogError) p2aLogError('04-whiteboard', _); }
      v44BuildPanels();
      wb45BuildPanel();
      if (window.lucide) window.lucide.createIcons();

