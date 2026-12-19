'use strict';

      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.6.347/pdf.worker.min.js';
      }

      const AI_VOICES = [
  // 🇺🇸 American English — 20 voices (11 Female + 9 Male)
  { id: 'af_heart',   name: 'Heart',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'دافئ وطبيعي جداً (الأفضل)', pitch: 1.05, female: true,  lang: 'en-US' },
  { id: 'af_bella',   name: 'Bella',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'واضح وممتاز للكتب والقصص', pitch: 1.08, female: true,  lang: 'en-US' },
  { id: 'af_nova',    name: 'Nova',    accent: 'US 🇺🇸', gender: 'أنثى', desc: 'عصري وسريع الإيقاع لليوتيوب', pitch: 1.06, female: true,  lang: 'en-US' },
  { id: 'af_sarah',   name: 'Sarah',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'هادئ واحترافي للشرح', pitch: 1.00, female: true,  lang: 'en-US' },
  { id: 'af_nicole',  name: 'Nicole',  accent: 'US 🇺🇸', gender: 'أنثى', desc: 'ناعم ومريح للأذن', pitch: 1.03, female: true,  lang: 'en-US' },
  { id: 'af_sky',     name: 'Sky',     accent: 'US 🇺🇸', gender: 'أنثى', desc: 'حيوي ومشرق', pitch: 1.12, female: true,  lang: 'en-US' },
  { id: 'af_alloy',   name: 'Alloy',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'متوازن وواضح ومحايد', pitch: 1.02, female: true,  lang: 'en-US' },
  { id: 'af_aoede',   name: 'Aoede',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'روائي ومعبّر', pitch: 1.04, female: true,  lang: 'en-US' },
  { id: 'af_jessica', name: 'Jessica', accent: 'US 🇺🇸', gender: 'أنثى', desc: 'ودود ومناسب للشروحات', pitch: 1.06, female: true,  lang: 'en-US' },
  { id: 'af_kore',    name: 'Kore',    accent: 'US 🇺🇸', gender: 'أنثى', desc: 'دقيق ومنظم', pitch: 1.03, female: true,  lang: 'en-US' },
  { id: 'af_river',   name: 'River',   accent: 'US 🇺🇸', gender: 'أنثى', desc: 'هادئ وانسيابي', pitch: 0.99, female: true,  lang: 'en-US' },
  { id: 'am_adam',    name: 'Adam',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'عميق ومناسب للأبحاث والتوثيق', pitch: 0.88, female: false, lang: 'en-US' },
  { id: 'am_michael', name: 'Michael', accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'إخباري وواضح وموثوق', pitch: 0.94, female: false, lang: 'en-US' },
  { id: 'am_eric',    name: 'Eric',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'سلس وجذاب للملخصات', pitch: 0.96, female: false, lang: 'en-US' },
  { id: 'am_liam',    name: 'Liam',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'شبابي وحواري طبيعي', pitch: 0.98, female: false, lang: 'en-US' },
  { id: 'am_echo',    name: 'Echo',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'صوت بودكاست نقي', pitch: 0.95, female: false, lang: 'en-US' },
  { id: 'am_fenrir',  name: 'Fenrir',  accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'قوي ودرامي للسرد', pitch: 0.86, female: false, lang: 'en-US' },
  { id: 'am_onyx',    name: 'Onyx',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'رخيم واحترافي', pitch: 0.89, female: false, lang: 'en-US' },
  { id: 'am_puck',    name: 'Puck',    accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'حيوي وعفوي للمحتوى السريع', pitch: 1.00, female: false, lang: 'en-US' },
  { id: 'am_santa',   name: 'Santa',   accent: 'US 🇺🇸', gender: 'ذكر',  desc: 'دافئ وقصصي عميق', pitch: 0.84, female: false, lang: 'en-US' },
  // 🇬🇧 British English — 8 voices (4 Female + 4 Male)
  { id: 'bf_emma',     name: 'Emma',     accent: 'UK 🇬🇧', gender: 'أنثى', desc: 'بريطاني أنيق وواضح', pitch: 1.05, female: true,  lang: 'en-GB' },
  { id: 'bf_isabella', name: 'Isabella', accent: 'UK 🇬🇧', gender: 'أنثى', desc: 'بريطاني دافئ', pitch: 1.02, female: true,  lang: 'en-GB' },
  { id: 'bf_alice',    name: 'Alice',    accent: 'UK 🇬🇧', gender: 'أنثى', desc: 'بريطاني هادئ ومهني', pitch: 1.04, female: true,  lang: 'en-GB' },
  { id: 'bf_lily',     name: 'Lily',     accent: 'UK 🇬🇧', gender: 'أنثى', desc: 'بريطاني ناعم وقصصي', pitch: 1.06, female: true,  lang: 'en-GB' },
  { id: 'bm_george',   name: 'George',   accent: 'UK 🇬🇧', gender: 'ذكر',  desc: 'بريطاني كلاسيكي', pitch: 0.90, female: false, lang: 'en-GB' },
  { id: 'bm_lewis',    name: 'Lewis',    accent: 'UK 🇬🇧', gender: 'ذكر',  desc: 'بريطاني أكاديمي', pitch: 0.95, female: false, lang: 'en-GB' },
  { id: 'bm_daniel',   name: 'Daniel',   accent: 'UK 🇬🇧', gender: 'ذكر',  desc: 'بريطاني إخباري سلس', pitch: 0.93, female: false, lang: 'en-GB' },
  { id: 'bm_fable',    name: 'Fable',    accent: 'UK 🇬🇧', gender: 'ذكر',  desc: 'بريطاني روائي معبّر', pitch: 0.94, female: false, lang: 'en-GB' }
];

      // Rich built-in Doodle SVGs + 45+ keyword mappings to Tabler/Lucide/Phosphor icons
      const BUILTIN_SVGS = {
        brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04Z"/></svg>',
        network: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M10.8 7.2L6.2 16.8"/><path d="M13.2 7.2L17.8 16.8"/><path d="M7.5 19h9"/></svg>',
        book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h8"/><path d="M8 11h6"/></svg>',
        rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
        lightbulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
        chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
        headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>',
        clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
        target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
        trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
        bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>'
      };

      const KEYWORD_RULES = [
        { re: /bicycle|cycling|bike|ride|pedal/i, icon: 'tabler:bike', query: 'bicycle', fallback: 'bike' },
        { re: /trophy|medal|win|victory|champion|award|olympic/i, icon: 'tabler:trophy', query: 'trophy', fallback: 'trophy' },
        { re: /habit|routine|daily|1%|compound|system|repeat/i, icon: 'tabler:repeat', query: 'repeat', fallback: 'clock' },
        { re: /attention|transformer|neural|brain|mind|cognit|think|memory/i, icon: 'tabler:brain', query: 'brain', fallback: 'brain' },
        { re: /network|sequence|layer|encoder|decoder|model|architecture|connect/i, icon: 'tabler:network', query: 'network', fallback: 'network' },
        { re: /paper|read|book|document|text|abstract|study|article|research/i, icon: 'tabler:book-2', query: 'book', fallback: 'book' },
        { re: /fast|speed|rocket|boost|quick|accelerate|parallel|growth/i, icon: 'tabler:rocket', query: 'rocket', fallback: 'rocket' },
        { re: /idea|propose|smart|insight|comprehen|learn|concept|vision/i, icon: 'tabler:bulb', query: 'lightbulb', fallback: 'lightbulb' },
        { re: /result|data|chart|metric|graph|perform|stat|37|percent/i, icon: 'tabler:chart-line', query: 'chart', fallback: 'chart' },
        { re: /audio|listen|sound|voice|speech|hear|podcast/i, icon: 'tabler:headphones', query: 'headphones', fallback: 'headphones' },
        { re: /time|hour|minute|year|day|fatigue|rest|schedule/i, icon: 'tabler:clock', query: 'clock', fallback: 'clock' },
        { re: /conclu|goal|target|focus|key|summary/i, icon: 'tabler:target-arrow', query: 'target', fallback: 'target' },
        { re: /money|bank|save|invest|dollar|wealth/i, icon: 'tabler:coin', query: 'money', fallback: 'chart' },
        { re: /team|coach|people|group|human|person/i, icon: 'tabler:users', query: 'users', fallback: 'network' },
        { re: /health|exercise|gym|sport|body|muscle|eat|food/i, icon: 'tabler:heartbeat', query: 'health', fallback: 'trophy' }
      ];

      const STOP_WORDS = new Set(['the','and','that','this','with','from','into','your','have','were','they','been','their','about','would','could','should','which','there','where','when','what','while','only','just','more','than','very','some','such','each','most','also','over','after','before','between','through','during','without','under','around','make','made','using','based','these','those','into']);

      const SAMPLE_TEXTS = {
        paper: `Abstract
Attention Is All You Need: A Concise Overview

The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder [1, 2]. In this paper, we propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely.

1. Introduction
Recurrent models typically factor computation along the symbol positions of the input and output sequences. Aligning the positions to steps in computation time, they generate a sequence of hidden states as a function of the previous hidden state and the input for position t (Hochreiter & Schmidhuber, 1997). This inherently sequential nature precludes parallelization within training examples, which becomes critical at longer sequence lengths.

2. Conclusion
We presented the Transformer, the first sequence transduction model based entirely on attention. On translation tasks, the Transformer can be trained significantly faster than architectures based on recurrent or convolutional layers.`,
        habits: `Atomic Habits: The Power of 1% Daily Improvement

In 2003, the British cycling team had one of the worst records in professional sports history. A new coach introduced a strategy of breaking down every single component of cycling and improving each one by just 1 percent.

Within five years, the team dominated the Tour de France and won 66 Olympic and Paralympic medals. Small habits compound over time just like money in a bank account.

If you get 1 percent better every day for one year, you will end up 37 times better by the end. Focus on building better daily systems rather than chasing one-time goals.`,
        novel: `The Secret of the Whispering Forest

Under the silver moonlight, Maya walked quietly along the misty forest trail with an old lantern in her hand. Suddenly, a golden owl landed on a branch above the ancient stone bridge.

"Are you searching for the lost library inside the castle?" asked the wise owl softly.

Maya smiled with excitement and nodded. "Yes, I want to unlock the forgotten stories before sunrise!"

Together they crossed the dark city walls, sailed across the calm ocean under twinkling stars, and finally reached the warm glowing room where every dream waited.`
      };

      const state = {
        mainView: 'audio',
        rawText: SAMPLE_TEXTS.habits,
        activeTab: 'editor',
        readingMode: 'full',
        skipCitations: true,
        skipClutter: true,
        engine: 'browser',
        selectedAiVoice: 'af_heart',
        browserVoices: [],
        selectedBrowserVoiceURI: '',
        speed: 1.0,
        pitch: 1.0,
        sentences: [],
        sections: [],
        bookmarks: [],
        currentIndex: 0,
        isPlaying: false,
        isPaused: false,
        kokoroTTS: null,
        kokoroLoadPromise: null,
        kokoroFailed: false,
        aiPlaybackAudio: null,
        mp3BlobUrl: null,
        isGeneratingMp3: false,
        // Whiteboard Studio
        wbScenes: [],
        wbCurrentSceneIdx: 0,
        wbIsPlaying: false,
        wbIsRecording: false,
        wbShowHand: true,
        wbFreeform: false,
        wbReferenceLook: true,
        wbIconStyle: 'doodle',
        wbGeminiModel: 'gemini-3.5-flash-lite',
        wbMarkerColor: '#1C1917',
        wbAnimFrameId: null,
        wbSvgCache: {},
        wbVideoBlobUrl: null,
        wbNarrationBuffer: null,
        wbNarrationName: '',
        wbNarrationDuration: 0,
        wbProjectName: 'مشروعي الأول',
        wbCustomAssets: []
      };

      try {
        const saved = localStorage.getItem('p2a_bookmarks');
        if (saved) state.bookmarks = JSON.parse(saved);
      } catch (e) {
        state.bookmarks = [];
      }

      const el = {
        navAudioStudio: document.getElementById('nav-audio-studio'),
        navWhiteboardStudio: document.getElementById('nav-whiteboard-studio'),
        viewAudioStudio: document.getElementById('view-audio-studio'),
        viewWhiteboardStudio: document.getElementById('view-whiteboard-studio'),
        btnGoWhiteboard: document.getElementById('btn-go-whiteboard'),
        handPenAsset: document.getElementById('hand-pen-asset'),

        textInput: document.getElementById('text-input'),
        tabEditor: document.getElementById('tab-editor'),
        tabReader: document.getElementById('tab-reader'),
        panelEditor: document.getElementById('panel-editor'),
        panelReader: document.getElementById('panel-reader'),
        readerContent: document.getElementById('reader-content'),
        btnPaste: document.getElementById('btn-paste'),
        btnCopy: document.getElementById('btn-copy'),
        btnClear: document.getElementById('btn-clear'),
        btnSamplePaper: document.getElementById('btn-sample-paper'),
        btnSampleStory: document.getElementById('btn-sample-story'),
        dropZone: document.getElementById('drop-zone'),
        fileInput: document.getElementById('file-input'),
        pdfStatusText: document.getElementById('pdf-status-text'),
        statWords: document.getElementById('stat-words'),
        statSentences: document.getElementById('stat-sentences'),
        statDuration: document.getElementById('stat-duration'),
        modeFull: document.getElementById('mode-full'),
        modeSummary: document.getElementById('mode-summary'),
        optSkipCitations: document.getElementById('opt-skip-citations'),
        optSkipClutter: document.getElementById('opt-skip-clutter'),
        sectionsWrapper: document.getElementById('sections-wrapper'),
        sectionsList: document.getElementById('sections-list'),
        bookmarksWrapper: document.getElementById('bookmarks-wrapper'),
        bookmarksList: document.getElementById('bookmarks-list'),
        btnBookmarkCurrent: document.getElementById('btn-bookmark-current'),
        engineBrowser: document.getElementById('engine-browser'),
        engineAi: document.getElementById('engine-ai'),
        engineBadge: document.getElementById('engine-badge'),
        browserVoiceBox: document.getElementById('browser-voice-box'),
        aiVoiceBox: document.getElementById('ai-voice-box'),
        browserVoiceSelect: document.getElementById('browser-voice-select'),
        btnPreviewVoice: document.getElementById('btn-preview-voice'),
        aiVoicesGrid: document.getElementById('ai-voices-grid'),
        aiModelStatus: document.getElementById('ai-model-status'),
        speedRange: document.getElementById('speed-range'),
        speedValue: document.getElementById('speed-value'),
        pitchRange: document.getElementById('pitch-range'),
        pitchValue: document.getElementById('pitch-value'),
        pitchControlBox: document.getElementById('pitch-control-box'),
        playerStatus: document.getElementById('player-status'),
        playerProgressLabel: document.getElementById('player-progress-label'),
        playerProgressBar: document.getElementById('player-progress-bar'),
        btnPlayPause: document.getElementById('btn-play-pause'),
        iconPlayPause: document.getElementById('icon-play-pause'),
        btnStop: document.getElementById('btn-stop'),
        btnPrev: document.getElementById('btn-prev'),
        btnNext: document.getElementById('btn-next'),
        btnGenerateMp3: document.getElementById('btn-generate-mp3'),
        mp3ProgressBox: document.getElementById('mp3-progress-box'),
        mp3StatusLabel: document.getElementById('mp3-status-label'),
        mp3PercentLabel: document.getElementById('mp3-percent-label'),
        mp3ProgressBar: document.getElementById('mp3-progress-bar'),
        mp3ResultBox: document.getElementById('mp3-result-box'),
        mp3SizeLabel: document.getElementById('mp3-size-label'),
        mp3AudioPreview: document.getElementById('mp3-audio-preview'),
        btnDownloadMp3Link: document.getElementById('btn-download-mp3-link'),
        toastContainer: document.getElementById('toast-container'),

        wbCanvas: document.getElementById('wb-canvas'),
        wbSceneBadge: document.getElementById('wb-scene-badge'),
        wbRecordingPill: document.getElementById('wb-recording-pill'),
        wbBtnRebuild: document.getElementById('wb-btn-rebuild'),
        wbBtnPlay: document.getElementById('wb-btn-play'),
        wbPlayIcon: document.getElementById('wb-play-icon'),
        wbPlayLabel: document.getElementById('wb-play-label'),
        wbBtnStop: document.getElementById('wb-btn-stop'),
        wbBtnReplayScene: document.getElementById('wb-btn-replay-scene'),
        wbOptHand: document.getElementById('wb-opt-hand'),
        wbMarkerColor: document.getElementById('wb-marker-color'),
        wbBtnExportVideo: document.getElementById('wb-btn-export-video'),
        wbVideoResult: document.getElementById('wb-video-result'),
        wbVideoPreview: document.getElementById('wb-video-preview'),
        wbDownloadVideoLink: document.getElementById('wb-download-video-link'),
        wbSceneTitleInput: document.getElementById('wb-scene-title-input'),
        wbSceneBulletsInput: document.getElementById('wb-scene-bullets-input'),
        wbSceneTextInput: document.getElementById('wb-scene-text-input'),
        wbIconSearchInput: document.getElementById('wb-icon-search-input'),
        wbBtnIconSearch: document.getElementById('wb-btn-icon-search'),
        wbIconResults: document.getElementById('wb-icon-results'),
        wbScenesList: document.getElementById('wb-scenes-list'),
        wbTotalScenesLabel: document.getElementById('wb-total-scenes-label')
      };

      function showToast(message, type = 'info') {
        const colors = {
          info: 'bg-[#2C1E16] text-[#FFFDF9] border-[#5D3F2E]',
          success: 'bg-emerald-700 text-white border-emerald-600',
          warning: 'bg-amber-600 text-white border-amber-500',
          error: 'bg-rose-700 text-white border-rose-600'
        };
        const toast = document.createElement('div');
        toast.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 transition-all duration-300 ${colors[type] || colors.info}`;
        toast.textContent = message;
        el.toastContainer.appendChild(toast);
        setTimeout(() => {
          toast.style.opacity = '0';
          setTimeout(() => toast.remove(), 300);
        }, 3500);
      }

      function switchMainView(view) {
        stopPlayback();
        stopWhiteboardPlayback();
        state.mainView = view;
        if (view === 'audio') {
          el.navAudioStudio.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center gap-1.5';
          el.navWhiteboardStudio.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center gap-1.5';
          el.viewAudioStudio.classList.remove('hidden');
          el.viewWhiteboardStudio.classList.add('hidden');
        } else {
          el.navWhiteboardStudio.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFFDF9] text-[#9A3412] shadow-sm transition flex items-center gap-1.5';
          el.navAudioStudio.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E5B4D] hover:text-[#2C221E] transition flex items-center gap-1.5';
          el.viewWhiteboardStudio.classList.remove('hidden');
          el.viewAudioStudio.classList.add('hidden');
          if (typeof window.P2A_ensureWhiteboardAssets === 'function') window.P2A_ensureWhiteboardAssets();
          if (state.wbScenes.length === 0) {
            buildWhiteboardScenesFromText();
          } else {
            previewSceneInstant(state.wbCurrentSceneIdx);
          }
        }
      }

