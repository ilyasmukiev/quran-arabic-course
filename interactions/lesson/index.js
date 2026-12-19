/* Урок: видео и задание на странице открытой книги.
   Ответ закрыт «дверью»: нажал — открыт 15 секунд; зажал — открыт, пока держишь,
   и ещё 15 секунд после. Кнопка «Прошёл урок» отправляет книгу на нижнюю полку. */

const N = (() => {
  try {
    return Math.max(1, Math.min(7, parseInt(new URL(import.meta.url).searchParams.get("n"), 10) || 1));
  } catch (e) {
    return 1;
  }
})();

const INFO = [
  { title: "Прошедшее время", sub: "كَتَبَ — «он написал»" },
  { title: "Настоящее-будущее", sub: "يَكْتُبُ — «пишет» и «будет писать»" },
  { title: "Отрицания", sub: "لَا · مَا · لَمْ" },
  { title: "Приказ и запрет", sub: "أُكْتُبْ · لَا تَكْتُبْ" },
  { title: "Вопросы и «писал тогда»", sub: "هَلْ · كَانَ يَكْتُبُ" },
  { title: "Предложение и идафа", sub: "كِتَابُ الْأُسْتَاذِ" },
  { title: "Как разобрать слово", sub: "корень · вес · лицо · время" }
];
const META = INFO[N - 1];

export const meta = {
  id: "lesson-" + N,
  name: "Урок " + N,
  category: "Урок",
  description: META.title
};

const REVEAL_MS = 15000;
const CSS = `
.lsn{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;
  background:linear-gradient(90deg,rgba(60,40,10,.05),transparent 6%,transparent 94%,rgba(60,40,10,.04)),radial-gradient(circle at 50% 0,rgba(120,90,50,.06),transparent 55%),#F3EAD6;
  color:#2A2118;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  -webkit-user-select:none;user-select:none;padding:14px 16px 12px}
.lsn *{box-sizing:border-box}
.lsn-top{display:flex;align-items:flex-start;gap:10px}
body.is-in .lsn-top{padding-right:52px}
.lsn-kick{font-size:9.5px;letter-spacing:.2em;color:#8A6A2E;font-weight:700}
.lsn-h1{font-family:Georgia,"Iowan Old Style",serif;font-size:21px;line-height:1.15;font-weight:700;margin:3px 0 0}
.lsn-h1 .num{color:#14574D}
.lsn-sub{font-family:"Times New Roman","Amiri",serif;font-size:15px;color:#7A6752;margin-top:3px;direction:rtl;text-align:left}
.lsn-pass{margin-left:auto;flex:0 0 auto;border:0;border-radius:8px;background:linear-gradient(180deg,#2F7A54,#256345);color:#F2F7EE;
  font:inherit;font-size:11.5px;font-weight:700;padding:8px 11px;cursor:pointer;box-shadow:0 2px 6px rgba(37,99,69,.3),inset 0 1px 0 rgba(255,255,255,.18);white-space:nowrap}
.lsn-pass:active{transform:translateY(1px)}
.lsn-pass.is-passed{background:#8A7A5C;box-shadow:none;cursor:default;opacity:.85}
.lsn-tabs{display:flex;gap:4px;margin-top:10px;border-bottom:1px solid #D8C9AA}
.lsn-tab{border:1px solid transparent;border-bottom:0;border-radius:8px 8px 0 0;background:none;color:#7A6752;
  font:inherit;font-size:12.5px;font-weight:600;padding:7px 13px 6px;cursor:pointer;margin-bottom:-1px}
.lsn-tab.on{background:#FDF7E7;border-color:#D8C9AA;color:#2A2118}
.lsn-pane{flex:1;min-height:0;display:flex;flex-direction:column;padding-top:10px}
.lsn-pane[hidden]{display:none}
.lsn-video{justify-content:flex-start;overflow:hidden}
.lsn-video .video-box{width:100%;max-height:100%;display:flex;justify-content:center;min-height:0}
.lsn-video video{width:100%;max-width:100%;max-height:calc(100% - 0px);aspect-ratio:16/9;background:#0d0906;border-radius:8px;display:block;box-shadow:0 8px 18px rgba(0,0,0,.22);object-fit:contain}
@media (min-aspect-ratio: 16/10){.lsn-video video{width:auto;height:100%;max-width:100%}}
.lsn-note{margin-top:10px;font-size:12px;color:#7A6752;line-height:1.5;background:rgba(255,255,255,.35);
  border:1px dashed #D2C3A2;border-radius:8px;padding:8px 10px}
.lsn-hint{font-size:12px;line-height:1.5;color:#2A2118;background:#F5E9C9;border:1px solid #E2D0A4;border-radius:8px;padding:8px 10px;margin-bottom:8px}
.lsn-hint:empty{display:none}
.lsn-hint .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.lsn-chip{background:#FFF9EA;border:1px solid #E2D0A4;border-radius:7px;padding:2px 7px;font-size:12px;display:inline-flex;align-items:center;gap:5px}
.lsn-chip .ar{font-family:"Times New Roman","Amiri",serif;font-size:15.5px;color:#14574D}
.lsn-chip .arr{color:#7A6752;font-size:10px}
.lsn-scroll{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none}
.lsn-rows{position:absolute;left:0;right:0;top:0;will-change:transform}
.lsn-sec{margin:13px 0 5px;font-family:Georgia,serif;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#8A6A2E}
.lsn-secsub{font-size:11px;color:#7A6752;margin:-2px 0 5px;line-height:1.4}
.lsn-rowx{position:relative;display:grid;grid-template-columns:84px minmax(0,1fr) 102px;align-items:stretch;border-bottom:1px dashed #D8C9AA;padding:6px 0}
.lsn-rowx.ok{background:linear-gradient(90deg,rgba(46,154,88,.06),transparent 70%)}
.lsn-rowx .c{padding:2px 7px;display:flex;flex-direction:column;justify-content:center;min-width:0}
.lsn-person{font-weight:700;font-size:12.5px;color:#2B67D9;line-height:1.25}
.lsn-pron{font-family:"Times New Roman","Amiri",serif;direction:rtl;color:#2B67D9;font-size:13.5px;line-height:1.2}
.lsn-tense{font-size:10.5px;color:#7A4FD0;font-weight:600;line-height:1.2}
.lsn-word{font-family:"Times New Roman","Amiri",serif;direction:rtl;font-size:18px;color:#2A2118;line-height:1.3;text-align:right}
.lsn-mean{font-size:10.5px;color:#7A6752;line-height:1.25}
.lsn-door{border-left:1px dashed #D8C9AA;padding:0;cursor:pointer;position:relative;min-height:54px}
.lsn-door-btn{position:absolute;inset:0;border:0;border-radius:7px;background:repeating-linear-gradient(-45deg,#EADDC1,#EADDC1 5px,#E0D2B2 5px,#E0D2B2 6px);
  color:#6E6048;font:inherit;font-size:10.5px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding:4px}
.lsn-door-btn .hold{font-weight:500;color:#8A7C64;font-size:8.5px}
.lsn-ans{position:absolute;inset:0;border-radius:7px;background:#E4EEE7;border:1px solid #BFD6C6;display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:1px;padding:4px 4px 8px;opacity:0;transform:translateY(2px);pointer-events:none;transition:opacity .16s ease,transform .16s ease}
.lsn-rowx.open .lsn-ans{opacity:1;transform:none}
.lsn-ans-ar{font-family:"Times New Roman","Amiri",serif;direction:rtl;font-size:17.5px;font-weight:600;color:#14574D;line-height:1.25;text-align:center}
.lsn-ans-ar .pp{color:#2B67D9}
.lsn-ans-ar .qq{color:#B0741A}
.lsn-ans-ar .kk{color:#14574D}
.lsn-ans-ar .tt{color:#2E9A58}
.lsn-ans-ru{font-size:9.5px;color:#6F7D72;line-height:1.25;text-align:center;padding:0 2px}
.lsn-bar{position:absolute;bottom:0;left:0;right:0;height:3px;background:rgba(20,87,77,.12);border-radius:0 0 7px 7px;overflow:hidden}
.lsn-bar i{display:block;height:100%;width:100%;background:#14574D;transform-origin:left}
.lsn-rowx.open .lsn-bar i{animation:lsnDrain var(--left,15s) linear forwards}
.lsn-rowx.open.hold .lsn-bar i{animation-play-state:paused}
@keyframes lsnDrain{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.lsn-check{position:absolute;right:3px;bottom:3px;width:20px;height:20px;border-radius:50%;background:#2E9A58;color:#fff;border:0;
  font-size:11px;display:none;align-items:center;justify-content:center;cursor:pointer;z-index:3;box-shadow:0 1px 3px rgba(0,0,0,.3)}
.lsn-rowx.open .lsn-check,.lsn-rowx.ok .lsn-check{display:flex}
.lsn-foot{display:flex;justify-content:space-between;align-items:baseline;padding-top:7px;border-top:1px solid #D8C9AA;font-size:11.5px;color:#7A6752}
.lsn-count{font-weight:700;color:#14574D}
.lsn-fade{position:absolute;left:0;right:0;height:14px;pointer-events:none;z-index:2}
.lsn-fade.t{top:0;background:linear-gradient(#F3EAD6,transparent)}
.lsn-fade.b{bottom:0;background:linear-gradient(transparent,#F3EAD6)}
`;

function ensureCss() {
  if (document.getElementById("lsnCss")) return;
  const s = document.createElement("style");
  s.id = "lsnCss";
  s.textContent = CSS;
  document.head.appendChild(s);
}

function store(key, def) {
  try {
    const v = localStorage.getItem("arabic." + key);
    return v == null ? def : v;
  } catch (e) { return def; }
}
function storeSet(key, val) {
  try { localStorage.setItem("arabic." + key, String(val)); } catch (e) {}
}
function storeDel(key) {
  try { localStorage.removeItem("arabic." + key); } catch (e) {}
}

const PART_CLS = { p: "pp", k: "kk", t: "tt", q: "qq" };

export function mount(el, { onClose } = {}) {
  ensureCss();
  const cleanups = [];
  const on = (node, ev, fn, opts) => {
    node.addEventListener(ev, fn, opts);
    cleanups.push(() => node.removeEventListener(ev, fn, opts));
  };

  el.classList.add("lsn");
  el.innerHTML = "";

  const root = document.createElement("div");
  root.className = "lsn";
  root.innerHTML = `
    <div class="lsn-top">
      <div>
        <div class="lsn-kick">АРАБСКИЙ ЯЗЫК КОРАНА</div>
        <h1 class="lsn-h1"><span class="num">Урок ${N}.</span> ${META.title}</h1>
        <div class="lsn-sub">${META.sub}</div>
      </div>
      <button type="button" class="lsn-pass">Прошёл урок</button>
    </div>
    <div class="lsn-tabs">
      <button type="button" class="lsn-tab" data-tab="v">Видео</button>
      <button type="button" class="lsn-tab on" data-tab="h">Задание</button>
    </div>
    <div class="lsn-pane lsn-video" hidden>
      <div class="video-box"><video controls playsinline preload="none"></video></div>
      <div class="lsn-note">Смотри урок целиком. Потом открой «Задание»: последний столбец закрыт, пока не нажмёшь на него. Зажал — держится, пока держишь, и ещё 15 секунд.</div>
    </div>
    <div class="lsn-pane lsn-task">
      <div class="lsn-hint"></div>
      <div class="lsn-scroll">
        <div class="lsn-fade t"></div>
        <div class="lsn-rows"></div>
        <div class="lsn-fade b"></div>
      </div>
      <div class="lsn-foot"><span>Понял:</span><span class="lsn-count">0 / 0</span></div>
    </div>`;
  el.appendChild(root);

  /* Движок обрезает плитку по границам книжной страницы (clip-path inset).
     Подстраиваем корень под видимую часть, чтобы шапка и кнопка не уезжали за край. */
  const syncClip = () => {
    let t = 0;
    let r = 0;
    let b = 0;
    let l = 0;
    const cp = el.style.clipPath || "";
    const m = cp.match(/inset\(([^)]+)\)/);
    if (m) {
      const p = m[1].trim().split(/\s+/).map((x) => parseFloat(x) || 0);
      if (p.length === 1) t = r = b = l = p[0];
      else if (p.length === 2) { t = b = p[0]; r = l = p[1]; }
      else if (p.length === 3) { t = p[0]; r = l = p[1]; b = p[2]; }
      else { t = p[0]; r = p[1]; b = p[2]; l = p[3]; }
    }
    root.style.top = t + "px";
    root.style.right = r + "px";
    root.style.bottom = b + "px";
    root.style.left = l + "px";
  };
  syncClip();
  const clipObserver = new MutationObserver(syncClip);
  clipObserver.observe(el, { attributes: true, attributeFilter: ["style"] });
  cleanups.push(() => clipObserver.disconnect());

  const $ = (s) => root.querySelector(s);
  const passBtn = $(".lsn-pass");
  const tabs = root.querySelectorAll(".lsn-tab");
  const paneV = $(".lsn-video");
  const paneH = $(".lsn-task");
  const video = $("video");
  const hintBox = $(".lsn-hint");
  const scrollBox = $(".lsn-scroll");
  const rowsBox = $(".lsn-rows");
  const countEl = $(".lsn-count");

  /* ---- статистика (работает, если страница открыта из бота со ссылкой track=...) ---- */
  const track = (type, data) => {
    try { if (window.__track) window.__track(type, data || {}); } catch (e) {}
  };
  let openedTracked = false;
  let watchAcc = 0;
  let watchLast = 0;
  function flushVideo() {
    if (watchAcc >= 1) {
      track("video", {
        lesson: N,
        video_sec: Math.round(watchAcc),
        pos: Math.round(video.currentTime || 0),
        dur: Math.round(video.duration || 0)
      });
    }
    watchAcc = 0;
  }
  function videoTick() {
    const t = video.currentTime || 0;
    if (!video.paused && !video.ended) {
      const d = t - watchLast;
      if (d > 0 && d < 2) watchAcc += d;
    }
    watchLast = t;
    if (watchAcc >= 20) flushVideo();
  }
  on(video, "play", () => { watchLast = video.currentTime || 0; });
  on(video, "pause", flushVideo);
  on(video, "ended", flushVideo);
  on(video, "timeupdate", videoTick);
  on(document, "visibilitychange", () => { if (document.visibilityState === "hidden") flushVideo(); });

  // ---- кнопка «Прошёл урок» ----
  function paintPass() {
    const passed = window.__course && window.__course.isPassed(N);
    passBtn.classList.toggle("is-passed", !!passed);
    passBtn.textContent = passed ? "Урок пройден ✓" : "Прошёл урок";
    passBtn.disabled = !!passed;
  }
  paintPass();

  on(passBtn, "pointerdown", (e) => e.stopPropagation());
  on(passBtn, "click", (e) => {
    e.stopPropagation();
    if (window.__course && !window.__course.isPassed(N)) {
      window.__course.pass(N);
      paintPass();
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) {
        try { tg.HapticFeedback.notificationOccurred("success"); } catch (err) {}
      }
    }
    if (typeof onClose === "function") onClose();
  });

  // ---- вкладки ----
  let tab = "h";
  function setTab(name) {
    tab = name;
    if (name !== "v") video.pause();
    tabs.forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    paneV.hidden = name !== "v";
    paneH.hidden = name !== "h";
  }
  tabs.forEach((b) => {
    on(b, "pointerdown", (e) => e.stopPropagation());
    on(b, "click", (e) => {
      e.stopPropagation();
      setTab(b.dataset.tab);
      if (b.dataset.tab === "v") ensureVideo();
      else ensureHw();
    });
  });
  setTab("h");

  // ---- видео (лениво) ----
  let videoLoaded = false;
  function ensureVideo() {
    if (videoLoaded) return;
    videoLoaded = true;
    video.poster = new URL("../../map/" + N + ".png", import.meta.url).href;
    video.src = new URL("../../video/" + N + ".mp4", import.meta.url).href;
  }

  // ---- задание (лениво) ----
  let hwLoaded = false;
  let progress = null;

  function ensureHw() {
    if (hwLoaded) return;
    hwLoaded = true;
    renderHint(null, "Задание загружается…");
    fetch(new URL("../../data/hw" + N + ".json", import.meta.url).href, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => renderHomework(d))
      .catch(() => {
        hwLoaded = false;
        renderHint(null, "Задание не загрузилось. Закрой книгу и открой заново.");
      });
  }

  function renderHint(noteText, onlyText) {
    hintBox.innerHTML = "";
    if (onlyText) {
      hintBox.textContent = onlyText;
      return;
    }
    if (noteText) {
      const p = document.createElement("div");
      p.style.marginBottom = "5px";
      p.textContent = noteText;
      hintBox.appendChild(p);
    }
  }

  function renderHomework(d) {
    hintBox.innerHTML = "";
    if (d.hintNote) {
      const note = document.createElement("div");
      note.style.marginBottom = "5px";
      note.textContent = d.hintNote;
      hintBox.appendChild(note);
    }
    const chips = document.createElement("div");
    chips.className = "chips";
    for (const h of Array.isArray(d.hint) ? d.hint : []) {
      const chip = document.createElement("span");
      chip.className = "lsn-chip";
      chip.appendChild(document.createTextNode(h[0] + " "));
      const arBox = document.createElement("span");
      arBox.className = "ar";
      arBox.dir = "rtl";
      if (Array.isArray(h[1])) {
        for (const part of h[1]) {
          const sp = document.createElement("span");
          sp.className = PART_CLS[part[1]] || "";
          sp.textContent = part[0];
          arBox.appendChild(sp);
        }
      } else {
        arBox.textContent = String(h[1] || "");
      }
      const arrow = document.createElement("span");
      arrow.className = "arr";
      arrow.textContent = "→";
      chip.appendChild(arrow);
      chip.appendChild(arBox);
      chips.appendChild(chip);
    }
    if (chips.children.length) hintBox.appendChild(chips);

    rowsBox.innerHTML = "";
    const sections = d.sections || [];
    const seen = new Set();
    const frag = document.createDocumentFragment();

    for (const row of d.rows) {
      const sec = row.sec || 0;
      if (sections.length > 1 && !seen.has(sec)) {
        seen.add(sec);
        const s = sections[sec] || {};
        const head = document.createElement("div");
        head.className = "lsn-sec";
        head.textContent = s.title || "Часть " + (sec + 1);
        frag.appendChild(head);
        if (s.sub) {
          const sub = document.createElement("div");
          sub.className = "lsn-secsub";
          sub.textContent = s.sub;
          frag.appendChild(sub);
        }
      }

      const rowx = document.createElement("div");
      rowx.className = "lsn-rowx";

      const cPerson = document.createElement("div");
      cPerson.className = "c";
      const person = document.createElement("div");
      person.className = "lsn-person";
      person.textContent = row.person || "—";
      cPerson.appendChild(person);
      if (row.pron) {
        const pron = document.createElement("div");
        pron.className = "lsn-pron";
        pron.dir = "rtl";
        pron.textContent = row.pron;
        cPerson.appendChild(pron);
      }
      rowx.appendChild(cPerson);

      const cWord = document.createElement("div");
      cWord.className = "c";
      if (row.tense) {
        const tense = document.createElement("div");
        tense.className = "lsn-tense";
        tense.textContent = row.tense;
        cWord.appendChild(tense);
      }
      const word = document.createElement("div");
      word.className = "lsn-word";
      word.dir = "rtl";
      word.textContent = row.word;
      cWord.appendChild(word);
      if (row.mean) {
        const mean = document.createElement("div");
        mean.className = "lsn-mean";
        mean.textContent = row.mean;
        cWord.appendChild(mean);
      }
      rowx.appendChild(cWord);

      const door = document.createElement("div");
      door.className = "c lsn-door";
      const doorBtn = document.createElement("button");
      doorBtn.type = "button";
      doorBtn.className = "lsn-door-btn";
      doorBtn.innerHTML = '<span>ответ</span><span class="hold">нажми · держи</span>';
      const ans = document.createElement("div");
      ans.className = "lsn-ans";
      const ansAr = document.createElement("div");
      ansAr.className = "lsn-ans-ar";
      ansAr.dir = "rtl";
      const parts = row.parts && row.parts.length ? row.parts : [[row.answer || row.word || "", "k"]];
      for (const part of parts) {
        const sp = document.createElement("span");
        sp.className = PART_CLS[part[1]] || "";
        sp.textContent = part[0];
        ansAr.appendChild(sp);
      }
      ans.appendChild(ansAr);
      if (row.answerRu) {
        const ru = document.createElement("div");
        ru.className = "lsn-ans-ru";
        ru.textContent = row.answerRu;
        ans.appendChild(ru);
      }
      const bar = document.createElement("div");
      bar.className = "lsn-bar";
      bar.appendChild(document.createElement("i"));
      ans.appendChild(bar);
      door.appendChild(doorBtn);
      door.appendChild(ans);
      rowx.appendChild(door);

      const check = document.createElement("button");
      check.type = "button";
      check.className = "lsn-check";
      check.textContent = "✓";
      check.title = "Отметить: понял";
      rowx.appendChild(check);

      const key = "done." + d.n + "." + row.n;
      if (store(key, "") === "1") rowx.classList.add("ok");
      on(check, "click", (e) => {
        e.stopPropagation();
        const isOk = rowx.classList.toggle("ok");
        storeSet(key, isOk ? "1" : "0");
        updateCount();
      });

      setupDoor(rowx, door);
      frag.appendChild(rowx);
    }
    rowsBox.appendChild(frag);

    progress = { d, total: d.rows.length };
    updateCount();
  }

  function updateCount() {
    if (!progress) return;
    let done = 0;
    for (const r of progress.d.rows) if (store("done." + progress.d.n + "." + r.n, "") === "1") done++;
    countEl.textContent = done + " / " + progress.total;
  }

  /* Дверь ответа: нажал — 15 секунд; зажал — пока держишь и ещё 15 секунд;
     нажатие по открытой — закрыть сразу. */
  function setupDoor(rowx, door) {
    let holdTimer = 0;
    let closeTimer = 0;
    let held = false;
    let down = false;

    function open(withHold) {
      rowx.classList.add("open");
      rowx.classList.toggle("hold", !!withHold);
      const barI = door.querySelector(".lsn-bar i");
      if (barI) {
        barI.style.animation = "none";
        void barI.offsetWidth;
        barI.style.animation = "";
      }
      clearTimeout(closeTimer);
      if (!withHold) closeTimer = setTimeout(close, REVEAL_MS);
    }
    function close() {
      clearTimeout(closeTimer);
      rowx.classList.remove("open", "hold");
    }
    function downFn(ev) {
      if (ev.button != null && ev.button !== 0 && ev.pointerType === "mouse") return;
      down = true;
      held = false;
      holdTimer = setTimeout(() => {
        held = true;
        if (!rowx.classList.contains("open")) open(true);
        else rowx.classList.add("hold");
      }, 300);
    }
    function upFn() {
      if (!down) return;
      down = false;
      clearTimeout(holdTimer);
      if (held) {
        rowx.classList.remove("hold");
        clearTimeout(closeTimer);
        closeTimer = setTimeout(close, REVEAL_MS);
      } else if (rowx.classList.contains("open")) {
        close();
      } else {
        open(false);
      }
      held = false;
    }
    function cancelFn() {
      down = false;
      clearTimeout(holdTimer);
      held = false;
    }
    on(door, "pointerdown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      downFn(e);
    });
    on(door, "pointerup", (e) => { e.stopPropagation(); upFn(); });
    on(door, "pointercancel", cancelFn);
    on(door, "pointerleave", cancelFn);
    on(door, "contextmenu", (e) => e.preventDefault());
  }

  // ---- свой скролл списка (страница в 3D не даёт обычный) ----
  (() => {
    let y = 0;
    let startY = 0;
    let startT = 0;
    let down = false;
    const max = () => Math.max(0, rowsBox.scrollHeight - scrollBox.clientHeight);
    const apply = () => {
      const m = max();
      if (y < -m) y = -m + (y + m) * 0.4;
      if (y > 0) y *= 0.4;
      rowsBox.style.transform = "translateY(" + y.toFixed(1) + "px)";
    };
    on(scrollBox, "pointerdown", (e) => {
      down = true;
      startY = e.clientY;
      startT = y;
      e.stopPropagation();
    });
    on(scrollBox, "pointermove", (e) => {
      if (!down) return;
      y = startT + (e.clientY - startY);
      apply();
      e.stopPropagation();
    });
    const end = () => {
      if (!down) return;
      down = false;
      y = Math.max(-max(), Math.min(0, y));
      rowsBox.style.transform = "translateY(" + y.toFixed(1) + "px)";
    };
    on(scrollBox, "pointerup", end);
    on(scrollBox, "pointercancel", end);
    on(scrollBox, "pointerleave", end);
    on(scrollBox, "wheel", (e) => {
      e.preventDefault();
      e.stopPropagation();
      y -= e.deltaY;
      apply();
      if (y < -max() || y > 0) y = Math.max(-max(), Math.min(0, y));
    }, { passive: false });
  })();

  // ---- состояние для движка ----
  let running = false;

  const handle = {
    unmount() {
      try { video.pause(); } catch (e) {}
      flushVideo();
      try { video.removeAttribute("src"); video.load(); } catch (e2) {}
      cleanups.forEach((f) => { try { f(); } catch (e3) {} });
      cleanups.length = 0;
      el.innerHTML = "";
      el.classList.remove("lsn");
    },
    setActive(v) {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.BackButton) {
        try { v ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) {}
      }
    },
    setRunning(v) {
      running = !!v;
      if (running) {
        if (!openedTracked) { openedTracked = true; track("lesson_open", { lesson: N }); }
        ensureHw();
        if (tab === "v") ensureVideo();
      } else {
        try { video.pause(); } catch (e) {}
        flushVideo();
      }
    },
    setPreview(v) {
      if (v) ensureHw();
    },
    rest() {
      try { video.pause(); } catch (e) {}
    },
    capture(scale = 1) {
      return drawCover(scale);
    },
    get settled() { return true; },
    get tips() { return null; },
    get moving() { return false; }
  };

  // подстраховка от старых языков без optional chaining внутри шаблона уже не нужна
  void running;

  return handle;
}

/* Обложка-превью: её движок показывает, пока книга закрыта или летит. */
let coverCache = null;
function drawCover(scale = 1) {
  const k = Math.min(2, Math.max(0.25, scale || 1));
  if (coverCache && coverCache.width === Math.round(1024 * k)) return coverCache;
  const cv = document.createElement("canvas");
  cv.width = Math.round(1024 * k);
  cv.height = Math.round(1536 * k);
  const g = cv.getContext("2d");
  g.scale(k, k);

  g.fillStyle = "#f2e8d2";
  g.fillRect(0, 0, 1024, 1536);
  const edge = g.createLinearGradient(0, 0, 90, 0);
  edge.addColorStop(0, "rgba(60,40,10,.10)");
  edge.addColorStop(1, "rgba(60,40,10,0)");
  g.fillStyle = edge;
  g.fillRect(0, 0, 90, 1536);

  g.strokeStyle = "rgba(138,106,46,.5)";
  g.lineWidth = 3;
  g.strokeRect(70, 70, 884, 1396);

  g.textAlign = "center";
  g.fillStyle = "#8a6a2e";
  g.font = "700 26px Helvetica, Arial, sans-serif";
  spaced(g, "АРАБСКИЙ ЯЗЫК КОРАНА", 512, 200, 6);

  g.fillStyle = "#2a2118";
  g.font = "700 320px Georgia, 'Times New Roman', serif";
  g.fillText(String(N).padStart(2, "0"), 512, 740);

  g.fillStyle = "#14574d";
  g.font = "700 54px Georgia, 'Times New Roman', serif";
  const words = META.title.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > 760 && line) {
      lines.push(line);
      line = w;
    } else {
      line = t;
    }
  }
  if (line) lines.push(line);
  let ty = 880;
  for (const l of lines.slice(0, 3)) {
    g.fillText(l, 512, ty);
    ty += 64;
  }

  g.strokeStyle = "rgba(42,33,24,.35)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(392, ty + 12);
  g.lineTo(632, ty + 12);
  g.stroke();

  g.fillStyle = "#7a6752";
  g.font = "400 30px Helvetica, Arial, sans-serif";
  g.fillText("Урок " + N + " · видео и задание", 512, ty + 74);
  g.font = "400 26px Helvetica, Arial, sans-serif";
  g.fillStyle = "rgba(122,103,82,.8)";
  g.fillText("нажми, чтобы открыть", 512, 1360);

  coverCache = cv;
  return cv;
}
function spaced(g, text, x, y, gap) {
  const chars = [...text];
  let total = 0;
  for (const c of chars) total += g.measureText(c).width + gap;
  total -= gap;
  let cx = x - total / 2;
  const align = g.textAlign;
  g.textAlign = "left";
  for (const c of chars) {
    g.fillText(c, cx, y);
    cx += g.measureText(c).width + gap;
  }
  g.textAlign = align;
}
