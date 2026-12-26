      // ==================== TEXT & AUDIO STUDIO ====================
      function cleanAndProcessText(raw) {
        let text = (raw || '').replace(/\r\n/g, '\n');
        if (state.skipClutter) {
          text = text.replace(/([a-zA-Z])-\n([a-zA-Z])/g, '$1$2');
          text = text.replace(/^\s*(?:Page\s+\d+|\d+\s*\/\s*\d+|\d{1,4})\s*$/gim, '');
          text = text.replace(/https?:\/\/[^\s)]+/gi, '');
          text = text.replace(/\bdoi:\s*[^\s]+/gi, '');
        }
        if (state.skipCitations) {
          text = text.replace(/\n\s*(?:References|Bibliography|Works Cited)\s*\n[\s\S]*$/i, '');
          text = text.replace(/\[\s*\d+(?:\s*[-,]\s*\d+)*\s*\]/g, '');
          text = text.replace(/\([A-Z][A-Za-z&.\s-]+,\s*\d{4}[a-z]?(?:;\s*[A-Z][A-Za-z&.\s-]+,\s*\d{4}[a-z]?)*\)/g, '');
        }
        text = text.replace(/\[\s*\d{1,2}:\d{2}(?::\d{2})?\s*[–\-]\s*\d{1,2}:\d{2}(?::\d{2})?\s*\]/g, ' ');
        text = text.replace(/\[\s*Visual\s*Note\s*:[^\]]*\]/gi, ' ');
        return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      }

      function splitIntoSentences(cleanedText) {
        if (!cleanedText) return [];
        const lines = cleanedText.split(/\n+/);
        const sentences = [];
        const sections = [];

        lines.forEach((line) => {
          const trimmed = line.trim();
          if (!trimmed) return;
          const isHeading =
            /^(?:Abstract|Introduction|Background|Conclusion|Methodology|Results|Discussion|Summary)$/i.test(trimmed) ||
            /^\d+(?:\.\d+)*\.?\s+[A-Z][A-Za-z0-9\s:,-]{2,60}$/.test(trimmed) ||
            /^---\s*Page\s+\d+\s*---$/i.test(trimmed);

          if (isHeading) {
            sections.push({
              title: trimmed.replace(/^---\s*|\s*---$/g, ''),
              sentenceIndex: sentences.length
            });
          }

          const parts = trimmed.match(/[^.!?؟]+[.!?؟]+(?:\s|$)|[^.!?؟]+$/g);
          if (parts) {
            parts.forEach((p) => {
              const s = p.trim();
              if (s.length > 0) sentences.push(s);
            });
          }
        });

        state.sections = sections;
        if (state.readingMode === 'summary' && sentences.length > 5) {
          const targetCount = Math.max(3, Math.ceil(sentences.length * 0.35));
          const scored = sentences.map((s, idx) => {
            let score = s.split(/\s+/).length;
            if (idx === 0 || idx === sentences.length - 1) score += 20;
            if (/\b(propose|present|conclude|result|important|show|summary|abstract|key)\b/i.test(s)) score += 15;
            return { idx, s, score };
          });
          const topIndices = new Set(scored.sort((a, b) => b.score - a.score).slice(0, targetCount).map((i) => i.idx));
          state.sections = [];
          return sentences.filter((_, idx) => topIndices.has(idx));
        }
        return sentences;
      }

      function refreshDocumentState() {
        const cleaned = cleanAndProcessText(state.rawText);
        state.sentences = splitIntoSentences(cleaned);
        if (state.currentIndex >= state.sentences.length) state.currentIndex = 0;

        const totalWords = state.sentences.join(' ').trim() ? state.sentences.join(' ').trim().split(/\s+/).length : 0;
        const minutes = totalWords / (150 * state.speed);
        const durationText =
          totalWords === 0 ? '0 ثانية' : minutes < 1 ? `${Math.max(1, Math.round(minutes * 60))} ثانية` : `${minutes.toFixed(1)} دقيقة`;

        el.statWords.textContent = totalWords.toLocaleString();
        el.statSentences.textContent = state.sentences.length.toLocaleString();
        el.statDuration.textContent = durationText;

        renderSections();
        renderReaderView();
        updatePlayerUI();
      }

      function renderSections() {
        el.sectionsList.innerHTML = '';
        if (state.sections.length === 0) { el.sectionsWrapper.classList.add('hidden'); return; }
        el.sectionsWrapper.classList.remove('hidden');
        state.sections.forEach((sec) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#9A3412] text-[11px] font-semibold border border-amber-200/80 transition';
          btn.textContent = sec.title;
          btn.addEventListener('click', () => jumpToSentence(sec.sentenceIndex, true));
          el.sectionsList.appendChild(btn);
        });
      }

      function renderReaderView() {
        el.readerContent.innerHTML = '';
        if (state.sentences.length === 0) {
          el.readerContent.innerHTML = '<p class="text-[#9C8978] text-center py-8 font-sans" dir="rtl">لا يوجد نص لعرضه. اكتب نصاً إنجليزياً أو ارفع ملف PDF.</p>';
          return;
        }
        const bookmarkedSet = new Set(state.bookmarks.map((b) => b.text));
        state.sentences.forEach((sentence, idx) => {
          const span = document.createElement('span');
          span.className = 'reader-sentence inline';
          if (idx === state.currentIndex && (state.isPlaying || state.isPaused)) span.classList.add('active-sentence');
          if (bookmarkedSet.has(sentence)) span.classList.add('bookmarked-sentence');
          span.textContent = sentence + ' ';
          span.addEventListener('click', () => jumpToSentence(idx, true));
          el.readerContent.appendChild(span);
        });
        const activeEl = el.readerContent.querySelector('.active-sentence');
        if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      function renderBookmarks() {
        el.bookmarksList.innerHTML = '';
        if (state.bookmarks.length === 0) { el.bookmarksWrapper.classList.add('hidden'); return; }
        el.bookmarksWrapper.classList.remove('hidden');
        state.bookmarks.forEach((bm, i) => {
          const item = document.createElement('div');
          item.className = 'flex items-center justify-between gap-2 p-2 rounded-xl bg-amber-50/80 border border-amber-200 text-xs';
          const textBtn = document.createElement('button');
          textBtn.type = 'button';
          textBtn.dir = 'ltr';
          textBtn.className = 'font-en text-left text-[#4A382B] hover:text-[#9A3412] truncate flex-1 font-medium';
          textBtn.textContent = bm.text;
          textBtn.addEventListener('click', () => {
            const idx = state.sentences.indexOf(bm.text);
            if (idx !== -1) { setTab('reader'); jumpToSentence(idx, true); }
          });
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'text-rose-600 hover:text-rose-800 px-1.5 font-bold shrink-0';
          delBtn.textContent = '×';
          delBtn.addEventListener('click', () => {
            state.bookmarks.splice(i, 1);
            try { localStorage.setItem('p2a_bookmarks', JSON.stringify(state.bookmarks)); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); }
            renderBookmarks(); renderReaderView();
          });
          item.appendChild(textBtn); item.appendChild(delBtn);
          el.bookmarksList.appendChild(item);
        });
      }

      function setTab(tab) {
        state.activeTab = tab;
        if (tab === 'editor') {
          el.tabEditor.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center gap-1.5';
          el.tabReader.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center gap-1.5';
          el.panelEditor.classList.remove('hidden'); el.panelReader.classList.add('hidden');
        } else {
          el.tabReader.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center gap-1.5';
          el.tabEditor.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center gap-1.5';
          el.panelReader.classList.remove('hidden'); el.panelEditor.classList.add('hidden');
          renderReaderView();
        }
      }

      function loadBrowserVoices() {
        if (!('speechSynthesis' in window)) return;
        const all = window.speechSynthesis.getVoices() || [];
        const enVoices = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
        enVoices.sort((a, b) => {
          const score = (v) => (/natural|google|samantha|daniel|karen|aria|guy|jenny/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
          return score(b) - score(a);
        });
        state.browserVoices = enVoices;
        el.browserVoiceSelect.innerHTML = '';
        if (enVoices.length === 0) {
          const opt = document.createElement('option'); opt.value = ''; opt.textContent = 'Default English Voice';
          el.browserVoiceSelect.appendChild(opt); return;
        }
        enVoices.forEach((v) => {
          const opt = document.createElement('option'); opt.value = v.voiceURI; opt.textContent = `${v.name} (${v.lang})`;
          el.browserVoiceSelect.appendChild(opt);
        });
        if (!state.selectedBrowserVoiceURI && enVoices[0]) state.selectedBrowserVoiceURI = enVoices[0].voiceURI;
        el.browserVoiceSelect.value = state.selectedBrowserVoiceURI;
      }

      if ('speechSynthesis' in window) {
        loadBrowserVoices();
        window.speechSynthesis.onvoiceschanged = loadBrowserVoices;
      }

      function pickBestBrowserVoiceForAiProfile(aiVoiceId) {
        const profile = AI_VOICES.find((v) => v.id === aiVoiceId) || AI_VOICES[0];
        if (!state.browserVoices.length) return { voice: null, pitch: profile.pitch, lang: profile.lang };
        const langMatch = state.browserVoices.filter((v) => v.lang.toLowerCase().startsWith(profile.lang.toLowerCase()));
        const pool = langMatch.length ? langMatch : state.browserVoices;
        const genderRegex = profile.female
          ? /female|samantha|victoria|karen|zira|aria|jenny|libby|sonia|google us english/i
          : /male|daniel|alex|david|guy|ryan|george|mark|google uk english male/i;
        const match = pool.find((v) => genderRegex.test(v.name)) || pool[0];
        return { voice: match, pitch: profile.pitch, lang: profile.lang };
      }

      function renderAiVoicesGrid() {
        el.aiVoicesGrid.innerHTML = '';
        AI_VOICES.forEach((v) => {
          const isSelected = state.selectedAiVoice === v.id;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `text-right p-2 rounded-xl border transition flex flex-col gap-0.5 ${
            isSelected ? 'border-[#C26D2D] bg-amber-50/90 ring-1 ring-[#C26D2D]' : 'border-[#E8DDD0] hover:border-[#C26D2D] bg-[#FFFEFB]'
          }`;
          card.innerHTML = `
            <div class="flex items-center justify-between w-full">
              <span class="text-xs font-bold text-[#2C221E] font-en">${v.name}</span>
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F3EBE1] text-[#5C4B3E]">${v.accent} · ${v.gender}</span>
            </div>
            <span class="text-[10px] text-[#786557]">${v.desc}</span>
          `;
          card.addEventListener('click', () => {
            state.selectedAiVoice = v.id;
            renderAiVoicesGrid();
            if (state.isPlaying && !state.isPaused) playCurrent();
          });
          el.aiVoicesGrid.appendChild(card);
        });
      }

      function setEngine(engine) {
        const wasPlaying = state.isPlaying && !state.isPaused;
        stopPlayback();
        state.engine = engine;
        if (engine === 'browser') {
          el.engineBrowser.className = 'py-2 px-2 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center justify-center gap-1.5';
          el.engineAi.className = 'py-2 px-2 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center justify-center gap-1.5';
          el.browserVoiceBox.classList.remove('hidden'); el.aiVoiceBox.classList.add('hidden'); el.pitchControlBox.classList.remove('hidden');
          el.engineBadge.textContent = 'تشغيل فوري';
        } else {
          el.engineAi.className = 'py-2 px-2 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center justify-center gap-1.5';
          el.engineBrowser.className = 'py-2 px-2 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center justify-center gap-1.5';
          el.aiVoiceBox.classList.remove('hidden'); el.browserVoiceBox.classList.add('hidden'); el.pitchControlBox.classList.add('hidden');
          el.engineBadge.textContent = 'استوديو AI';
        }
        if (wasPlaying) playCurrent();
      }

      function createKokoroWorkerBridge(progressCb) {
        return new Promise((resolve, reject) => {
          const workerSrc = `
            let tts = null;
            self.onmessage = async (ev) => {
              const { id, type, text, voice, speed } = ev.data || {};
              try {
                if (type === 'init') {
                  self.postMessage({ type: 'progress', msg: 'جاري تحميل مكتبة Kokoro AI في الخلفية...', pct: 8 });
                  const { KokoroTTS } = await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
                  self.postMessage({ type: 'progress', msg: 'جاري تهيئة نموذج الصوت الذكي...', pct: 18 });
                  tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
                    dtype: 'q8',
                    device: 'wasm',
                    progress_callback: (p) => {
                      if (p && typeof p.progress === 'number') {
                        self.postMessage({ type: 'progress', msg: 'جاري تحميل ملفات الصوت الذكي...', pct: Math.min(85, 18 + Math.round(p.progress * 0.65)) });
                      }
                    }
                  });
                  self.postMessage({ id, type: 'ready' });
                } else if (type === 'generate') {
                  const res = await tts.generate(text, { voice, speed });
                  const buf = res.audio instanceof Float32Array ? res.audio : new Float32Array(res.audio);
                  self.postMessage({ id, type: 'audio', audio: buf, sr: res.sampling_rate || 24000 }, [buf.buffer]);
                }
              } catch (err) {
                self.postMessage({ id, type: 'error', error: err?.message || 'WORKER_ERR' });
              }
            };
          `;
          let w;
          let blobUrl = '';
          try {
            blobUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
            w = new Worker(blobUrl, { type: 'module' });
          } catch (e) { reject(e); return; }

          const pending = new Map();
          let seq = 1;
          let timer = null;
          const resetWatchdog = () => {
            if (timer) clearTimeout(timer);
            timer = setTimeout(() => { try { w.terminate(); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); } reject(new Error('KOKORO_WORKER_TIMEOUT')); }, 120000);
          };
          resetWatchdog();

          w.onmessage = (ev) => {
            const d = ev.data || {};
            if (d.type === 'progress') {
              resetWatchdog();
              if (progressCb) progressCb(d.msg, d.pct);
            } else if (d.type === 'ready') {
              if (timer) clearTimeout(timer);
              try { URL.revokeObjectURL(blobUrl); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); }
              resolve({
                _isWorker: true,
                generate(text, opts = {}) {
                  return new Promise((res, rej) => {
                    const id = ++seq;
                    pending.set(id, { res, rej });
                    w.postMessage({ id, type: 'generate', text, voice: opts.voice || 'af_heart', speed: opts.speed || 1 });
                  });
                }
              });
            } else if (d.type === 'audio' && pending.has(d.id)) {
              const p = pending.get(d.id); pending.delete(d.id);
              p.res({ audio: d.audio, sampling_rate: d.sr });
            } else if (d.type === 'error') {
              clearTimeout(timer);
              if (d.id && pending.has(d.id)) {
                const p = pending.get(d.id); pending.delete(d.id);
                p.rej(new Error(d.error));
              } else {
                try { w.terminate(); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); }
                reject(new Error(d.error));
              }
            }
          };
          w.onerror = (err) => { try { err.preventDefault?.(); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); } if (timer) clearTimeout(timer); try { w.terminate(); } catch (e) { if (window.p2aLogError) p2aLogError('02-audio-studio', e); } reject(err); };
          w.postMessage({ id: 0, type: 'init' });
        });
      }

      async function ensureKokoroLoaded(progressCb) {
        if (state.kokoroTTS) return state.kokoroTTS;
        if (state.kokoroLastFailAt && (Date.now() - state.kokoroLastFailAt) < 5000) {
          throw new Error('KOKORO_COOLDOWN');
        }
        if (state.kokoroLoadPromise) return state.kokoroLoadPromise;

        state.kokoroLoadPromise = (async () => {
          try {
            let tts;
            try {
              tts = await createKokoroWorkerBridge(progressCb);
            } catch (workerErr) {
              // Fallback to main thread module import if Blob module Worker is restricted
              if (progressCb) progressCb('جاري تحميل مكتبة Kokoro AI...', 10);
              const { KokoroTTS } = await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js');
              const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('KOKORO_TIMEOUT')), 90000));
              const loadPromise = KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
                dtype: 'q8', device: 'wasm',
                progress_callback: (p) => {
                  if (p && typeof p.progress === 'number' && progressCb) progressCb('جاري تحميل ملفات الصوت الذكي...', Math.min(75, 15 + Math.round(p.progress * 0.55)));
                }
              });
              tts = await Promise.race([loadPromise, timeoutPromise]);
            }
            state.kokoroTTS = tts;
            const modeLabel = tts && tts._isWorker ? 'نموذج Kokoro-82M يعمل في Web Worker منفصل (بدون تجميد الواجهة)!' : 'نموذج Kokoro-82M جاهز ويعمل بسلاسة!';
            el.aiModelStatus.innerHTML = `<i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i><span>${modeLabel}</span>`;
            if (window.lucide) window.lucide.createIcons();
            return tts;
          } catch (err) {
            state.kokoroLastFailAt = Date.now();
            state.kokoroFailCount = (state.kokoroFailCount || 0) + 1;
            state.kokoroFailed = false;
            p2aLogError('Kokoro.load', err);
            const reason = err && err.message === 'KOKORO_TIMEOUT' ? 'انتهت مهلة التحميل (90ث)' : 'تعذر الاتصال بنموذج AI';
            el.aiModelStatus.innerHTML = `<i data-lucide="zap" class="w-3.5 h-3.5 text-[#B45309] shrink-0"></i><span>${reason} — تم التحويل مؤقتاً لصوت المتصفح.</span> <button type="button" onclick="window.P2A_retryKokoro && window.P2A_retryKokoro()" class="underline font-semibold text-indigo-700 mr-1">إعادة المحاولة</button>`;
            if (window.lucide) window.lucide.createIcons();
            throw err;
          } finally {
            state.kokoroLoadPromise = null;
          }
        })();
        return state.kokoroLoadPromise;
      }


      window.P2A_retryKokoro = function() {
        state.kokoroLastFailAt = 0;
        state.kokoroFailed = false;
        ensureKokoroLoaded((msg, pct) => {
          if (el.aiModelStatus) el.aiModelStatus.textContent = `${msg} (${pct || 0}%)`;
        }).catch((e) => p2aLogError('Kokoro.retry', e));
      };

      function updatePlayerUI() {
        const total = state.sentences.length;
        const current = total > 0 ? state.currentIndex + 1 : 0;
        el.playerProgressLabel.textContent = `${current} / ${total}`;
        const pct = total > 0 ? Math.round(((state.isPlaying || state.isPaused ? current : 0) / total) * 100) : 0;
        el.playerProgressBar.style.width = `${pct}%`;
        el.iconPlayPause.setAttribute('data-lucide', state.isPlaying && !state.isPaused ? 'pause' : 'play');
        if (window.lucide) window.lucide.createIcons();
        el.playerStatus.textContent =
          state.isPlaying && !state.isPaused ? `جاري القراءة (جملة ${current} من ${total})` :
          state.isPaused ? 'متوقف مؤقتاً' :
          total > 0 ? 'جاهز للقراءة' : 'أضف نصاً للبدء';
      }

      function stopPlayback() {
        state.isPlaying = false; state.isPaused = false;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        if (state.aiPlaybackAudio) { state.aiPlaybackAudio.pause(); state.aiPlaybackAudio = null; }
        updatePlayerUI(); renderReaderView();
      }

      function speakSentenceBrowser(index, overrideProfile) {
        if (!('speechSynthesis' in window)) { stopPlayback(); return; }
        if (index >= state.sentences.length) { stopPlayback(); showToast('انتهت قراءة النص بالكامل', 'success'); return; }
        window.speechSynthesis.cancel();
        state.currentIndex = index; state.isPlaying = true; state.isPaused = false;
        updatePlayerUI(); renderReaderView();

        const utterance = new SpeechSynthesisUtterance(state.sentences[index]);
        utterance.rate = state.speed;
        if (overrideProfile) {
          utterance.lang = overrideProfile.lang; utterance.pitch = overrideProfile.pitch;
          if (overrideProfile.voice) utterance.voice = overrideProfile.voice;
        } else {
          utterance.lang = 'en-US'; utterance.pitch = state.pitch;
          const chosen = state.browserVoices.find((v) => v.voiceURI === state.selectedBrowserVoiceURI);
          if (chosen) utterance.voice = chosen;
        }
        utterance.onend = () => { if (state.isPlaying && !state.isPaused) speakSentenceBrowser(index + 1, overrideProfile); };
        utterance.onerror = (ev) => { if (ev.error !== 'interrupted' && ev.error !== 'canceled') stopPlayback(); };
        window.speechSynthesis.speak(utterance);
      }

      async function speakSentenceAI(index) {
        if (index >= state.sentences.length) { stopPlayback(); showToast('انتهت قراءة النص بالكامل', 'success'); return; }
        state.currentIndex = index; state.isPlaying = true; state.isPaused = false;
        updatePlayerUI(); renderReaderView();
        try {
          const tts = await ensureKokoroLoaded();
          if (!state.isPlaying || state.currentIndex !== index) return;
          const audio = await tts.generate(state.sentences[index], { voice: state.selectedAiVoice, speed: state.speed });
          if (!state.isPlaying || state.currentIndex !== index) return;
          const url = URL.createObjectURL(float32ToWavBlob(audio.audio, audio.sampling_rate || 24000));
          const audioEl = new Audio(url);
          state.aiPlaybackAudio = audioEl;
          audioEl.onended = () => { URL.revokeObjectURL(url); if (state.isPlaying && !state.isPaused) speakSentenceAI(index + 1); };
          audioEl.play().catch(() => {});
        } catch (err) {
          if (!state.isPlaying || state.currentIndex !== index) return;
          speakSentenceBrowser(index, pickBestBrowserVoiceForAiProfile(state.selectedAiVoice));
        }
      }

      function playCurrent() {
        if (state.sentences.length === 0) { showToast('الرجاء إدخال نص إنجليزي أو رفع ملف PDF أولاً', 'warning'); return; }
        if (state.engine === 'browser') speakSentenceBrowser(state.currentIndex, null);
        else speakSentenceAI(state.currentIndex);
      }

      function togglePlayPause() {
        if (state.sentences.length === 0) return;
        if (!state.isPlaying) { if (state.activeTab === 'editor') setTab('reader'); playCurrent(); return; }
        if (state.aiPlaybackAudio) {
          if (state.isPaused) { state.aiPlaybackAudio.play().catch(() => {}); state.isPaused = false; }
          else { state.aiPlaybackAudio.pause(); state.isPaused = true; }
          updatePlayerUI();
        } else if ('speechSynthesis' in window) {
          if (state.isPaused) { window.speechSynthesis.resume(); state.isPaused = false; }
          else { window.speechSynthesis.pause(); state.isPaused = true; }
          updatePlayerUI();
        }
      }

      function jumpToSentence(idx, autoPlay = true) {
        state.currentIndex = Math.max(0, Math.min(state.sentences.length - 1, idx));
        if (autoPlay) { if (state.activeTab === 'editor') setTab('reader'); playCurrent(); }
        else { updatePlayerUI(); renderReaderView(); }
      }

      function float32ToWavBlob(float32Array, sampleRate) {
        const buffer = new ArrayBuffer(44 + float32Array.length * 2);
        const view = new DataView(buffer);
        const writeString = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
        writeString(0, 'RIFF'); view.setUint32(4, 36 + float32Array.length * 2, true);
        writeString(8, 'WAVE'); writeString(12, 'fmt '); view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        writeString(36, 'data'); view.setUint32(40, float32Array.length * 2, true);
        let offset = 44;
        for (let i = 0; i < float32Array.length; i++, offset += 2) {
          const s = Math.max(-1, Math.min(1, float32Array[i]));
          view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        }
        return new Blob([buffer], { type: 'audio/wav' });
      }

      async function encodeFloat32ToMp3Blob(float32Array, sampleRate, onProgress) {
        // Prefer off-main-thread Web Worker encoding so long files never freeze the UI
        if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
          try {
            const workerSrc = `
              importScripts('https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js');
              self.onmessage = function(ev) {
                try {
                  const { floatData, sr } = ev.data;
                  const enc = new lamejs.Mp3Encoder(1, sr, 128);
                  const samples = new Int16Array(floatData.length);
                  for (let i = 0; i < floatData.length; i++) {
                    const s = Math.max(-1, Math.min(1, floatData[i]));
                    samples[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
                  }
                  const chunks = [];
                  let frames = 0;
                  for (let i = 0; i < samples.length; i += 1152) {
                    const buf = enc.encodeBuffer(samples.subarray(i, i + 1152));
                    if (buf.length > 0) chunks.push(buf);
                    frames++;
                    if (frames % 80 === 0) self.postMessage({ type: 'progress', pct: 95 + Math.round((i / Math.max(1, samples.length)) * 4) });
                  }
                  const endBuf = enc.flush();
                  if (endBuf.length > 0) chunks.push(endBuf);
                  self.postMessage({ type: 'done', blob: new Blob(chunks, { type: 'audio/mp3' }) });
                } catch (err) {
                  self.postMessage({ type: 'error', message: err && err.message ? err.message : String(err) });
                }
              };
            `;
            const wUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'application/javascript' }));
            const workerBlob = await new Promise((resolve, reject) => {
              const w = new Worker(wUrl);
              const cleanup = () => { try { w.terminate(); } catch (e) { p2aLogError('MP3Worker.terminate', e); } try { URL.revokeObjectURL(wUrl); } catch (e) { p2aLogError('MP3Worker.revoke', e); } };
              w.onmessage = (ev) => {
                if (!ev.data) return;
                if (ev.data.type === 'progress' && onProgress) onProgress(ev.data.pct);
                else if (ev.data.type === 'done') { cleanup(); resolve(ev.data.blob); }
                else if (ev.data.type === 'error') { cleanup(); reject(new Error(ev.data.message)); }
              };
              w.onerror = (err) => { cleanup(); reject(err); };
              w.postMessage({ floatData: float32Array, sr: sampleRate });
            });
            if (workerBlob) return workerBlob;
          } catch (workerErr) {
            p2aLogError('MP3Worker.fallback', workerErr);
          }
        }
        // Safe yielded main-thread fallback
        const mp3encoder = new window.lamejs.Mp3Encoder(1, sampleRate, 128);
        const samples = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
          const s = Math.max(-1, Math.min(1, float32Array[i]));
          samples[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          if (i > 0 && i % 262144 === 0) await new Promise((r) => setTimeout(r, 0));
        }
        const mp3Data = [];
        let frames = 0;
        for (let i = 0; i < samples.length; i += 1152) {
          const buf = mp3encoder.encodeBuffer(samples.subarray(i, i + 1152));
          if (buf.length > 0) mp3Data.push(buf);
          frames++;
          if (frames % 40 === 0) {
            if (onProgress) onProgress(95 + Math.round((i / Math.max(1, samples.length)) * 4));
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        const endBuf = mp3encoder.flush();
        if (endBuf.length > 0) mp3Data.push(endBuf);
        return new Blob(mp3Data, { type: 'audio/mp3' });
      }

      async function recordBrowserSpeechToMp3(setProgress) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) throw new Error('المتصفح لا يدعم التقاط صوت التبويب');
        setProgress('اختر هذا التبويب وفعّل خيار (مشاركة صوت التبويب)...', 15);
        showToast('اختر التبويب الحالي وفعّل "مشاركة صوت التبويب / Share tab audio"', 'info');
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        const audioTracks = stream.getAudioTracks();
        if (!audioTracks || audioTracks.length === 0) {
          stream.getTracks().forEach((t) => t.stop());
          throw new Error('لم يتم تفعيل مشاركة صوت التبويب');
        }
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaStreamSource(new MediaStream(audioTracks));
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        const recordedChunks = [];
        processor.onaudioprocess = (e) => recordedChunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        source.connect(processor); processor.connect(audioCtx.destination);

        const sr = audioCtx.sampleRate;
        try {
          const profile = state.engine === 'ai' ? pickBestBrowserVoiceForAiProfile(state.selectedAiVoice) : null;
          window.speechSynthesis.cancel();
          for (let i = 0; i < state.sentences.length; i++) {
            const sentenceText = String(state.sentences[i] || '');
            if (!sentenceText) continue;
            setProgress(`جاري تسجيل الجملة ${i + 1} من ${state.sentences.length}...`, 20 + Math.round(((i + 1) / state.sentences.length) * 70));
            await new Promise((resolve) => {
              const u = new SpeechSynthesisUtterance(sentenceText);
              u.rate = state.speed;
              if (profile) { u.lang = profile.lang; u.pitch = profile.pitch; if (profile.voice) u.voice = profile.voice; }
              else {
                u.lang = 'en-US'; u.pitch = state.pitch;
                const chosen = state.browserVoices.find((v) => v.voiceURI === state.selectedBrowserVoiceURI);
                if (chosen) u.voice = chosen;
                if (resolveStudioMode() === 'story' && /["“]/.test(sentenceText)) { u.pitch = Math.min(1.4, state.pitch + 0.16); }
              }
              u.onend = resolve; u.onerror = resolve;
              window.speechSynthesis.speak(u);
            });
          }
        } finally {
          try { window.speechSynthesis.cancel(); } catch (e) { p2aLogError('Speech.cancel', e); }
          try { processor.disconnect(); } catch (e) { p2aLogError('Speech.procDisconnect', e); }
          try { source.disconnect(); } catch (e) { p2aLogError('Speech.srcDisconnect', e); }
          try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { p2aLogError('Speech.stopTracks', e); }
          try { if (audioCtx.state !== 'closed') await audioCtx.close(); } catch (e) { p2aLogError('Speech.closeCtx', e); }
        }
        setProgress('جاري ضغط الصوت إلى MP3...', 95);
        const merged = new Float32Array(recordedChunks.reduce((a, c) => a + c.length, 0));
        let off = 0;
        for (const c of recordedChunks) { merged.set(c, off); off += c.length; }
        return await encodeFloat32ToMp3Blob(merged, sr, (p) => setProgress('جاري ضغط الصوت إلى MP3...', p));
      }

      async function generateMp3() {
        if (state.isGeneratingMp3 || state.sentences.length === 0) return;
        stopPlayback();
        state.isGeneratingMp3 = true;
        el.btnGenerateMp3.disabled = true; el.btnGenerateMp3.classList.add('opacity-60');
        el.mp3ProgressBox.classList.remove('hidden'); el.mp3ResultBox.classList.add('hidden');
        const setProgress = (label, pct) => {
          el.mp3StatusLabel.textContent = label; el.mp3PercentLabel.textContent = `${pct}%`; el.mp3ProgressBar.style.width = `${pct}%`;
        };
        try {
          let mp3Blob;
          try {
            const tts = await ensureKokoroLoaded(setProgress);
            const chunks = []; let cur = '';
            state.sentences.forEach((s) => {
              if ((cur + ' ' + s).length > 350 && cur.length > 0) { chunks.push(cur.trim()); cur = s; }
              else { cur += (cur ? ' ' : '') + s; }
            });
            if (cur.trim()) chunks.push(cur.trim());
            const pcmParts = []; let sr = 24000, len = 0;
            for (let i = 0; i < chunks.length; i++) {
              setProgress(`جاري توليد المقطع الصوتي ${i + 1} من ${chunks.length}...`, 55 + Math.round(((i + 1) / chunks.length) * 38));
              await new Promise((r) => setTimeout(r, 24));
              const audio = await tts.generate(chunks[i], { voice: state.selectedAiVoice, speed: state.speed });
              sr = audio.sampling_rate || 24000; pcmParts.push(audio.audio); len += audio.audio.length;
              await new Promise((r) => setTimeout(r, 0));
            }
            setProgress('جاري ضغط الصوت إلى MP3...', 95);
            await new Promise((r) => setTimeout(r, 16));
            const merged = new Float32Array(len); let off = 0;
            for (const p of pcmParts) { merged.set(p, off); off += p.length; }
            mp3Blob = await encodeFloat32ToMp3Blob(merged, sr, (p) => setProgress('جاري ضغط الصوت إلى MP3...', p));
          } catch (e) {
            mp3Blob = await recordBrowserSpeechToMp3(setProgress);
          }
          if (state.mp3BlobUrl) URL.revokeObjectURL(state.mp3BlobUrl);
          state.mp3BlobUrl = URL.createObjectURL(mp3Blob);
          el.mp3AudioPreview.src = state.mp3BlobUrl;
          el.btnDownloadMp3Link.href = state.mp3BlobUrl;
          el.mp3SizeLabel.textContent = `${(mp3Blob.size / (1024 * 1024)).toFixed(2)} MB`;
          setProgress('اكتمل التوليد!', 100);
          el.mp3ResultBox.classList.remove('hidden');
          showToast('تم إنشاء ملف MP3 بنجاح!', 'success');
        } catch (err) {
          showToast('تعذر توليد ملف MP3: ' + (err.message || err), 'error');
          el.mp3ProgressBox.classList.add('hidden');
        } finally {
          state.isGeneratingMp3 = false; el.btnGenerateMp3.disabled = false; el.btnGenerateMp3.classList.remove('opacity-60');
        }
      }

      async function handleFileUpload(file) {
        if (!file) return;
        const name = file.name.toLowerCase();
        stopPlayback();
        if (name.endsWith('.txt') || name.endsWith('.md')) {
          const text = await file.text();
          state.rawText = text; el.textInput.value = text;
          el.pdfStatusText.textContent = `تم تحميل الملف: ${file.name}`;
          refreshDocumentState();
          showToast(`تم استيراد ${file.name} بنجاح`, 'success');
          return;
        }
        if (name.endsWith('.pdf')) {
          try {
            el.pdfStatusText.textContent = `جاري استخراج النص من ${file.name}...`;
            const buf = await file.arrayBuffer();
            const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
            let fullText = '';
            for (let p = 1; p <= pdf.numPages; p++) {
              const page = await pdf.getPage(p);
              const content = await page.getTextContent();
              fullText += `\n--- Page ${p} ---\n` + content.items.map((i) => i.str).join(' ') + '\n';
            }
            state.rawText = fullText.trim(); el.textInput.value = state.rawText;
            el.pdfStatusText.textContent = `تم استخراج ${pdf.numPages} صفحة من: ${file.name}`;
            refreshDocumentState();
            showToast(`تم استخراج ${pdf.numPages} صفحة من PDF بنجاح`, 'success');
          } catch (err) {
            showToast('تعذر قراءة ملف PDF', 'error');
          }
        }
      }


