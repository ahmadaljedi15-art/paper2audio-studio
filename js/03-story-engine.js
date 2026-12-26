      // ==================== STORY & CARTOON STUDIO ENGINE (ONLINE + OFFLINE) ====================
      const AI_ART_STYLES = {
        ghibli: 'warm Studio Ghibli anime storybook illustration, soft painterly lighting, expressive characters, vibrant colors, no text',
        pixar: '3D Pixar cartoon movie still, expressive cute characters, cinematic warm lighting, rich detailed background, no text',
        comic: 'clean colorful graphic novel comic book illustration, crisp ink outlines, expressive poses, dynamic lighting, no text',
        watercolor: 'hand-painted watercolor children storybook illustration, soft edges, warm whimsical atmosphere, no text',
        sketch: 'artistic colored pencil and ink storybook sketch, warm textured paper, expressive character art, no text'
      };

      function isStoryText(text) {
        if (!text) return false;
        const hasQuotes = /["“”«»]/.test(text);
        const storyWords = (text.match(/\b(she|he|whispered|smiled|walked|forest|castle|moon|night|king|queen|magic|lantern|owl|journey|dream|door|eyes|heart|asked|replied|suddenly|room|ocean|stars)\b/gi) || []).length;
        const techWords = (text.match(/\b(model|neural|transformer|percent|study|research|data|algorithm|system|equation|recurrent|sequence|architecture)\b/gi) || []).length;
        return (hasQuotes && storyWords >= 2) || (storyWords >= 4 && storyWords > techWords);
      }

      function resolveStudioMode() {
        const m = state.wbStudioMode || 'whiteboard';
        if (m === 'story') return 'story';
        if (m === 'whiteboard') return 'whiteboard';
        return isStoryText(state.rawText || '') ? 'story' : 'whiteboard';
      }

      function analyzeStoryScene(text, idx) {
        const t = text.toLowerCase();
        let setting = 'room';
        if (/forest|woods|tree|trail|leaf|owl|branch|jungle/.test(t)) setting = 'forest';
        else if (/castle|palace|king|queen|throne|tower|knight|crown/.test(t)) setting = 'castle';
        else if (/ocean|sea|ship|boat|sail|wave|beach|island|water/.test(t)) setting = 'ocean';
        else if (/space|star|planet|galaxy|rocket|cosmos|orbit/.test(t)) setting = 'space';
        else if (/rain|storm|thunder|umbrella|wet|cloud/.test(t)) setting = 'rain';
        else if (/desert|sand|dune|camel|pyramid|oasis/.test(t)) setting = 'desert';
        else if (/city|street|town|wall|night|moon|lantern|alley|building/.test(t)) setting = 'night_city';

        let mood = 'neutral';
        if (/smil|happy|joy|excit|laugh|warm|dream|bright|glow/.test(t)) mood = 'happy';
        else if (/sad|cry|tear|alone|lost|dark|fear|afraid/.test(t)) mood = 'sad';
        else if (/sudden|surprise|shock|gasp|wonder|wow/.test(t)) mood = 'surprised';
        else if (/secret|whisper|mystery|shadow|ancient|magic|hidden/.test(t)) mood = 'mystery';
        else if (/unlock|cross|run|fight|determin|brave|quest/.test(t)) mood = 'determined';

        const qMatch = text.match(/["“]([^"”]{4,140})["”]/);
        const dialogue = qMatch ? qMatch[1].trim() : '';
        const isNight = /night|moon|star|lantern|dark|midnight|owl/.test(t) || setting === 'space' || setting === 'night_city';
        const hasCompanion = /together|they|asked|replied|owl|friend|both|she and|he and/.test(t) || !!dialogue;
        return { setting, mood, dialogue, isNight, hasCompanion, seed: wbHash(text) + idx * 17 };
      }

      function drawCartoonBackground(ctx, W, H, st, t) {
        const s = st.setting;
        const night = st.isNight;
        // Sky gradient
        const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
        if (s === 'space') {
          sky.addColorStop(0, '#090D1E'); sky.addColorStop(1, '#1E1B4B');
        } else if (night || s === 'rain') {
          sky.addColorStop(0, '#0F172A'); sky.addColorStop(0.6, '#1E293B'); sky.addColorStop(1, '#334155');
        } else if (s === 'desert') {
          sky.addColorStop(0, '#FDBA74'); sky.addColorStop(1, '#FEF08A');
        } else if (s === 'room') {
          sky.addColorStop(0, '#451A03'); sky.addColorStop(1, '#78350F');
        } else {
          sky.addColorStop(0, '#38BDF8'); sky.addColorStop(1, '#BAE6FD');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Stars / Moon / Sun
        if (night || s === 'space') {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          const rng = wbRng(st.seed + 3);
          for (let i = 0; i < 42; i++) {
            const sx = rng() * W, sy = rng() * H * 0.55;
            const sr = 1 + rng() * 2 * (0.7 + 0.3 * Math.sin(t * 6 + i));
            ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
          }
          if (s !== 'room') {
            ctx.fillStyle = '#FEF9C3';
            ctx.beginPath(); ctx.arc(W * 0.82, H * 0.18, 44, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(254,249,195,0.18)';
            ctx.beginPath(); ctx.arc(W * 0.82, H * 0.18, 68, 0, Math.PI * 2); ctx.fill();
          }
        } else if (s !== 'room') {
          ctx.fillStyle = '#FDE047';
          ctx.beginPath(); ctx.arc(W * 0.82, H * 0.18, 46, 0, Math.PI * 2); ctx.fill();
        }

        // Setting-specific scenery layers
        if (s === 'forest') {
          ctx.fillStyle = night ? '#14532D' : '#22C55E';
          ctx.beginPath(); ctx.moveTo(0, H * 0.65); ctx.quadraticCurveTo(W * 0.5, H * 0.54, W, H * 0.66); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
          const treeXs = [110, 260, 460, 860, 1040, 1180];
          treeXs.forEach((tx, idx) => {
            const th = 180 + (idx % 3) * 45;
            ctx.fillStyle = '#5C3A21';
            ctx.fillRect(tx - 12, H * 0.68 - th * 0.55, 24, th * 0.65);
            ctx.fillStyle = night ? (idx % 2 ? '#166534' : '#14532D') : (idx % 2 ? '#16A34A' : '#15803D');
            ctx.beginPath(); ctx.arc(tx, H * 0.68 - th * 0.72, 68, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(tx - 38, H * 0.68 - th * 0.54, 48, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(tx + 38, H * 0.68 - th * 0.54, 48, 0, Math.PI * 2); ctx.fill();
          });
          // Winding trail
          ctx.fillStyle = '#D6C3A5';
          ctx.beginPath(); ctx.moveTo(W * 0.42, H); ctx.quadraticCurveTo(W * 0.48, H * 0.78, W * 0.55, H * 0.62);
          ctx.lineTo(W * 0.60, H * 0.62); ctx.quadraticCurveTo(W * 0.56, H * 0.80, W * 0.66, H); ctx.fill();
        } else if (s === 'castle') {
          ctx.fillStyle = night ? '#1E293B' : '#4ADE80';
          ctx.fillRect(0, H * 0.66, W, H * 0.34);
          ctx.fillStyle = night ? '#475569' : '#CBD5E1';
          ctx.fillRect(W * 0.32, H * 0.34, W * 0.36, H * 0.34);
          // Towers
          [W * 0.28, W * 0.66].forEach((tx) => {
            ctx.fillStyle = night ? '#334155' : '#94A3B8';
            ctx.fillRect(tx, H * 0.24, 72, H * 0.44);
            ctx.fillStyle = '#DC2626';
            ctx.beginPath(); ctx.moveTo(tx - 10, H * 0.24); ctx.lineTo(tx + 36, H * 0.12); ctx.lineTo(tx + 82, H * 0.24); ctx.fill();
          });
          ctx.fillStyle = '#FDE047';
          ctx.beginPath(); ctx.roundRect(W * 0.47, H * 0.50, 66, 110, [33, 33, 0, 0]); ctx.fill();
        } else if (s === 'ocean') {
          const sea = ctx.createLinearGradient(0, H * 0.55, 0, H);
          sea.addColorStop(0, night ? '#0369A1' : '#0EA5E9'); sea.addColorStop(1, '#0C4A6E');
          ctx.fillStyle = sea; ctx.fillRect(0, H * 0.55, W, H * 0.45);
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
          for (let y = H * 0.62; y < H * 0.92; y += 44) {
            ctx.beginPath();
            for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.03 + t * 5 + y) * 6);
            ctx.stroke();
          }
        } else if (s === 'night_city') {
          ctx.fillStyle = '#0B1120';
          ctx.fillRect(0, H * 0.72, W, H * 0.28);
          const blds = [[60, 260, 120], [190, 320, 140], [340, 220, 110], [820, 290, 130], [960, 350, 140], [1110, 240, 120]];
          blds.forEach(([bx, bh, bw], idx) => {
            ctx.fillStyle = idx % 2 ? '#1E293B' : '#172554';
            ctx.fillRect(bx, H * 0.72 - bh, bw, bh);
            ctx.fillStyle = '#FDE047';
            for (let wy = H * 0.72 - bh + 24; wy < H * 0.70 - 20; wy += 36) {
              for (let wx = bx + 18; wx < bx + bw - 22; wx += 28) {
                if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 14, 18);
              }
            }
          });
        } else if (s === 'desert') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.moveTo(0, H * 0.68); ctx.quadraticCurveTo(W * 0.35, H * 0.55, W * 0.7, H * 0.70); ctx.lineTo(W, H * 0.64); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
          ctx.fillStyle = '#D97706';
          ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.quadraticCurveTo(W * 0.55, H * 0.68, W, H * 0.82); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
        } else if (s === 'space') {
          ctx.fillStyle = '#A855F7';
          ctx.beginPath(); ctx.arc(W * 0.22, H * 0.28, 64, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.ellipse(W * 0.22, H * 0.28, 108, 22, -0.25, 0, Math.PI * 2); ctx.stroke();
        } else if (s === 'rain') {
          ctx.fillStyle = '#1E293B'; ctx.fillRect(0, H * 0.70, W, H * 0.30);
          ctx.strokeStyle = 'rgba(186,230,253,0.45)'; ctx.lineWidth = 2;
          for (let i = 0; i < 65; i++) {
            const rx = ((i * 97 + t * 220) % W), ry = ((i * 73 + t * 520) % H);
            ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 22); ctx.stroke();
          }
        } else {
          // Warm room
          ctx.fillStyle = '#92400E'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
          ctx.fillStyle = '#FEF3C7'; ctx.fillRect(W * 0.14, H * 0.18, 180, 210);
          ctx.strokeStyle = '#78350F'; ctx.lineWidth = 10; ctx.strokeRect(W * 0.14, H * 0.18, 180, 210);
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.arc(W * 0.80, H * 0.30, 52, 0, Math.PI * 2); ctx.fill();
        }
      }

      function drawCartoonCharacter(ctx, cx, cy, scale, opts) {
        const { coat = '#E11D48', scarf = '#F59E0B', hair = '#291D15', skin = '#FCD5B5', mood = 'neutral', flip = false, t = 1, isOwl = false, hasLantern = false } = opts;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(flip ? -scale : scale, scale);
        const bob = Math.sin(t * Math.PI * 4) * 3;
        ctx.translate(0, bob);

        if (isOwl) {
          // Expressive golden owl companion with wings & branch
          ctx.strokeStyle = '#451A03'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-45, 42); ctx.lineTo(45, 42); ctx.stroke();
          ctx.fillStyle = '#D97706';
          ctx.beginPath(); ctx.ellipse(0, 0, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath(); ctx.ellipse(0, 10, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
          // Wings
          ctx.fillStyle = '#B45309';
          ctx.beginPath(); ctx.ellipse(-30, 6, 10, 24, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(30, 6, 10, 24, -0.2, 0, Math.PI * 2); ctx.fill();
          [-12, 12].forEach((ex) => {
            ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(ex, -12, 10, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(ex, -12, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(ex - 2, -14, 2, 0, Math.PI * 2); ctx.fill();
          });
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(6, -5); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
          ctx.restore();
          return;
        }

        // Back hair / ponytail
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.roundRect(-42, -32, 84, 62, 28); ctx.fill();

        // Arms
        ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 3;
        ctx.fillStyle = coat;
        ctx.beginPath(); ctx.roundRect(-48, 28, 18, 56, 9); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(30, 28, 18, 56, 9); ctx.fill(); ctx.stroke();

        // Optional glowing lantern prop
        if (hasLantern) {
          ctx.fillStyle = 'rgba(253,224,71,0.28)';
          ctx.beginPath(); ctx.arc(46, 86, 36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FEF08A'; ctx.strokeStyle = '#78350F'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(37, 74, 18, 24, 5); ctx.fill(); ctx.stroke();
        }

        // Body / Coat + Collar Scarf
        ctx.fillStyle = coat;
        ctx.beginPath(); ctx.roundRect(-36, 20, 72, 95, 24); ctx.fill();
        ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 3.2; ctx.stroke();
        ctx.fillStyle = scarf;
        ctx.beginPath(); ctx.roundRect(-30, 14, 60, 18, 9); ctx.fill(); ctx.stroke();

        // Head + Rosy cheeks
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(0, -24, 38, 0, Math.PI * 2); ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(244,63,94,0.22)';
        ctx.beginPath(); ctx.ellipse(-20, -14, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(20, -14, 7, 4, 0, 0, Math.PI * 2); ctx.fill();

        // Bangs / Top Hair
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.arc(0, -34, 40, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();

        // Eyebrows & Eyes
        ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        const browY = mood === 'surprised' ? -39 : -35;
        ctx.beginPath(); ctx.moveTo(-20, browY); ctx.lineTo(-8, browY - (mood === 'sad' ? 3 : 0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, browY - (mood === 'sad' ? 3 : 0)); ctx.lineTo(20, browY); ctx.stroke();

        const eyeH = mood === 'happy' ? 3.5 : 6.5;
        ctx.fillStyle = '#1E1B18';
        ctx.beginPath(); ctx.ellipse(-13, -23, 4.8, eyeH, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(13, -23, 4.8, eyeH, 0, 0, Math.PI * 2); ctx.fill();
        if (mood !== 'happy') {
          ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(-14.5, -25, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(11.5, -25, 1.8, 0, Math.PI * 2); ctx.fill();
        }

        // Mouth by mood
        ctx.strokeStyle = '#1E1B18'; ctx.lineWidth = 3;
        ctx.beginPath();
        if (mood === 'happy') ctx.arc(0, -10, 11, 0.15 * Math.PI, 0.85 * Math.PI);
        else if (mood === 'sad') ctx.arc(0, -1, 10, 1.15 * Math.PI, 1.85 * Math.PI);
        else if (mood === 'surprised') ctx.ellipse(0, -7, 6, 8, 0, 0, Math.PI * 2);
        else { ctx.moveTo(-8, -8); ctx.lineTo(8, -8); }
        ctx.stroke();

        ctx.restore();
      }

      function drawSpeechBubble(ctx, text, bx, by, bw, p) {
        if (!text || p <= 0) return;
        ctx.save();
        ctx.globalAlpha = wbClamp(p * 1.4);
        ctx.font = '700 22px "Patrick Hand", Inter, sans-serif';
        const words = text.split(/\s+/);
        const lines = [];
        let cur = '';
        words.forEach((w) => {
          const test = cur ? cur + ' ' + w : w;
          if (ctx.measureText(test).width > bw - 36 && cur) { lines.push(cur); cur = w; }
          else cur = test;
        });
        if (cur) lines.push(cur);
        const bh = 28 + lines.length * 28;
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = '#2C221E';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 20); ctx.fill(); ctx.stroke();
        // Tail
        ctx.beginPath(); ctx.moveTo(bx + 36, by + bh); ctx.lineTo(bx + 18, by + bh + 22); ctx.lineTo(bx + 60, by + bh); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2C221E';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        lines.forEach((ln, i) => ctx.fillText(ln, bx + bw / 2, by + 20 + i * 28));
        ctx.restore();
      }

      function drawStoryFrame(ctx, scene, t, opts = {}) {
        const S = WB.S || 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.save();
        ctx.scale(S, S);
        const st = scene.story || (scene.story = analyzeStoryScene(scene.text, scene.i));

        // Cinematic Ken Burns Pan & Zoom
        const z = state.wbCam !== false && opts.hand ? 1 + 0.10 * wbClamp(t) : 1;
        const panX = state.wbCam !== false && opts.hand ? (scene.i % 2 ? -18 : 18) * wbClamp(t) : 0;
        ctx.save();
        ctx.translate(WB.W / 2 + panX, WB.H / 2);
        ctx.scale(z, z);
        ctx.translate(-WB.W / 2, -WB.H / 2);

        if (scene.aiImg && scene.aiImg.complete && scene.aiImg.naturalWidth > 0) {
          // Cover-fit AI generated cartoon illustration
          const iw = scene.aiImg.naturalWidth, ih = scene.aiImg.naturalHeight;
          const sc = Math.max(WB.W / iw, WB.H / ih);
          ctx.drawImage(scene.aiImg, (WB.W - iw * sc) / 2, (WB.H - ih * sc) / 2, iw * sc, ih * sc);
        } else {
          drawCartoonBackground(ctx, WB.W, WB.H, st, t);
          const enter = wbClamp(t / 0.25);
          // Draw rich OpenMoji story illustration if available alongside character
          const storyIc = WB.byName.get(scene.iconName);
          if (storyIc) {
            drawIconStrokes(ctx, storyIc, { x: 520, y: 185, s: 250 }, wbClamp(t / 0.55), wbClamp((t - 0.3) / 0.4), '#1E293B', '#F59E0B');
          }
          drawCartoonCharacter(ctx, 290 - (1 - enter) * 90, 445, 1.4, {
            coat: '#C26D2D', hair: '#2C221E', mood: st.mood, t, hasLantern: /lantern|light|lamp|torch/.test(scene.text.toLowerCase())
          });
          if (st.hasCompanion) {
            const isOwl = /owl|bird/.test(scene.text.toLowerCase());
            drawCartoonCharacter(ctx, 960 + (1 - enter) * 90, isOwl ? 340 : 445, 1.35, {
              coat: '#2563EB', hair: '#7C2D12', mood: 'happy', flip: true, t, isOwl
            });
          }
        }
        ctx.restore();

        // Dialogue Speech Bubble

        if (st.dialogue) {
          drawSpeechBubble(ctx, st.dialogue, st.hasCompanion ? 540 : 390, 105, 420, wbClamp((t - 0.12) / 0.3));
        }

        // Always show narrative subtitle bar in Story Mode
        drawSubtitleBar(ctx, scene, t);
        ctx.restore();
      }


      async function translateSubtitlesToArabic() {
        if (!state.wbScenes.length) await buildWhiteboardScenesFromText();
        if (!state.wbScenes.length) return;
        showToast('جاري ترجمة شريط المشاهد إلى العربية...', 'info');
        let count = 0;
        for (const sc of state.wbScenes) {
          if (sc.arText) { count++; continue; }
          try {
            const r = await p2aFetchWithTimeout(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(sc.text.slice(0, 450))}&langpair=en|ar`, {}, 10000, 1);
            if (r.ok) {
              const d = await r.json();
              const tr = d?.responseData?.translatedText;
              if (tr) { sc.arText = tr; count++; }
            }
          } catch (e) { p2aLogError('StoryEngine.translate', e); }
        }
        if (count > 0) {
          state.wbSubLang = 'ar';
          state.wbShowSubs = true;
          WB.boards.forEach(computeBoardSlots);
          previewSceneInstant(state.wbCurrentSceneIdx);
          showToast(`تمت ترجمة ${count} مشاهد إلى العربية في الترجمة السفلية!`, 'success');
        } else {
          showToast('تعذر الاتصال بخدمة الترجمة حالياً', 'warning');
        }
      }

      function importArticleFromUrl() {
        const modal = document.getElementById('url-import-modal');
        const inp = document.getElementById('url-import-input');
        if (!modal || !inp) return;
        inp.value = 'https://';
        modal.classList.remove('hidden');
        setTimeout(() => inp.focus(), 50);
      }

      async function executeImportFromUrl(url) {
        if (!url || !/^https?:\/\/./i.test(url.trim())) {
          showToast('الرجاء إدخال رابط صحيح يبدأ بـ http:// أو https://', 'warning');
          return;
        }
        showToast('جاري جلب النص من الرابط...', 'info');
        try {
          const r = await p2aFetchWithTimeout(`https://r.jina.ai/${url.trim()}`, {}, 15000, 1);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const txt = await r.text();
          const cleaned = txt.replace(/^Title:.*\n/gm, '').replace(/^URL Source:.*\n/gm, '').replace(/^Markdown Content:\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 12000);
          if (cleaned.length < 40) throw new Error('Empty content');
          stopPlayback();
          state.rawText = cleaned;
          el.textInput.value = cleaned;
          state.wbScenes = [];
          refreshDocumentState();
          if (state.mainView === 'whiteboard') buildWhiteboardScenesFromText();
          showToast('تم استيراد النص من الرابط بنجاح!', 'success');
        } catch (e) {
          showToast('تعذر جلب النص من الرابط (تأكد من الاتصال بالإنترنت أو صلاحية الرابط)', 'error');
        }
      }

      async function generateStoryAiImages() {
        if (!state.wbScenes.length) await buildWhiteboardScenesFromText();
        if (!state.wbScenes.length) return;
        const stylePrompt = AI_ART_STYLES[state.wbArtStyle || 'ghibli'] || AI_ART_STYLES.ghibli;
        const btn = document.getElementById('wb-btn-ai-art');
        if (btn) { btn.disabled = true; btn.textContent = 'جاري توليد صور القصة...'; }
        let ok = 0;
        for (let i = 0; i < state.wbScenes.length; i++) {
          const sc = state.wbScenes[i];
          if (btn) btn.textContent = `جاري رسم المشهد ${i + 1}/${state.wbScenes.length}...`;
          const prompt = encodeURIComponent(`${sc.text.slice(0, 180)}, ${stylePrompt}`);
          const url = `https://image.pollinations.ai/prompt/${prompt}?width=1280&height=720&nologo=true&seed=${sc.seed}`;
          await new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            const timer = setTimeout(() => resolve(false), 18000);
            img.onload = () => { clearTimeout(timer); sc.aiImg = img; ok++; resolve(true); };
            img.onerror = () => { clearTimeout(timer); resolve(false); };
            img.src = url;
          });
        }
        if (btn) { btn.disabled = false; btn.textContent = 'توليد صور AI كرتونية'; }
        if (ok > 0) {
          showToast(`تم توليد ${ok} صورة كرتونية بالذكاء الاصطناعي!`, 'success');
          previewSceneInstant(state.wbCurrentSceneIdx);
        } else {
          showToast('تعذر الاتصال بخدمة الصور؛ تم استخدام المشاهد الكرتونية المحلية تلقائياً', 'warning');
        }
      }

