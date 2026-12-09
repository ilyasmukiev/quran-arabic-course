/* Курс «Арабский язык Корана» — 3D-комната с книгами-уроками. */
import { Room3D } from "./room3d.js";

(() => {
  "use strict";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor("#14100B");
      tg.setBackgroundColor("#14100B");
      tg.setBottomBarColor && tg.setBottomBarColor("#14100B");
    } catch (e) {}
  }

  const $ = (sel, el = document) => el.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const store = {
    get(key, def = null) {
      try {
        const v = localStorage.getItem("arabic." + key);
        return v == null ? def : v;
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem("arabic." + key, String(val)); } catch (e) {}
    },
  };

  const REVEAL_MS = 15000;

  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2100);
  }

  const SPINE = {
    1: "прошедшее",
    2: "настоящее",
    3: "отрицания",
    4: "приказ",
    5: "вопросы",
    6: "идафа",
    7: "разбор",
  };

  function shortTitle(title) {
    const parts = String(title || "").split("·");
    return (parts[1] || parts[0] || "").trim();
  }

  function passedList() {
    try { return JSON.parse(store.get("passed", "[]")) || []; } catch (e) { return []; }
  }
  function isPassed(n) { return passedList().includes(n); }
  function markPassed(n) {
    const list = passedList();
    if (!list.includes(n)) {
      list.push(n);
      store.set("passed", JSON.stringify(list));
    }
  }

  let lessonsCache = null;
  let room = null;

  // ---------- открытая книга ----------
  let current = { n: 0 };

  async function openLesson(n) {
    const meta = lessonsCache && lessonsCache.find(L => L.n === n);
    current.n = n;
    $("#bookTitle").textContent = "Урок " + n + (meta ? " · " + shortTitle(meta.title) : "");
    updatePassButtons();

    const vw = $("#videoWrap");
    vw.innerHTML = '<div class="video-placeholder">Загрузка видео…</div>';
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = "video/" + n + ".mp4";
    video.addEventListener("error", () => {
      vw.innerHTML = '<div class="video-placeholder">Видео не загрузилось. Попробуй ещё раз.</div>';
    });
    vw.innerHTML = "";
    vw.appendChild(video);

    const mw = $("#mapWrap");
    mw.innerHTML = "";
    const mapImg = el("img");
    mapImg.src = "map/" + n + ".png";
    mapImg.alt = "Карта урока " + n;
    mapImg.loading = "lazy";
    mw.appendChild(mapImg);

    switchTab("video");

    $("#hwTable").innerHTML = "";
    $("#hwHint").innerHTML = "";
    $("#hwHow").textContent = "";
    $("#hwCount").textContent = "";
    try {
      const r = await fetch("data/hw" + n + ".json", { cache: "no-store" });
      const d = await r.json();
      renderHomework(d);
    } catch (e) {
      $("#hwTable").appendChild(el("div", "hw-hint", "Задание не загрузилось. Попробуй открыть заново."));
    }

    $("#bookOverlay").hidden = false;
    $("#bookPaper").scrollTop = 0;
    if (tg && tg.BackButton) {
      try { tg.BackButton.show(); } catch (e) {}
    }
  }

  function closeBook() {
    const vid = $("#videoWrap video");
    if (vid) vid.pause();
    $("#bookOverlay").hidden = true;
    if (room) room.releaseBook();
    if (tg && tg.BackButton) {
      try { tg.BackButton.hide(); } catch (e) {}
    }
  }

  $("#closeBtn").addEventListener("click", closeBook);
  if (tg && tg.BackButton) {
    try { tg.BackButton.onClick(closeBook); } catch (e) {}
  }

  function passLesson() {
    const n = current.n;
    if (!n) return;
    markPassed(n);
    closeBook();
    if (room) {
      try { room.setPassed(passedList(), n); } catch (e) {}
    }
    updatePassButtons();
    toast("Урок " + n + " — на полке пройденных");
    if (tg && tg.HapticFeedback) {
      try { tg.HapticFeedback.notificationOccurred("success"); } catch (e) {}
    }
  }
  $("#passBtn").addEventListener("click", passLesson);
  $("#passBtn2").addEventListener("click", passLesson);

  function updatePassButtons() {
    const n = current.n;
    const passed = n && isPassed(n);
    for (const id of ["#passBtn", "#passBtn2"]) {
      const b = $(id);
      if (!b) continue;
      b.classList.toggle("is-passed", !!passed);
      b.textContent = passed ? "Уже на полке пройденных ✓" : "Прошёл урок ✓";
      b.disabled = !!passed;
    }
  }

  // ---------- вкладки ----------
  const tabs = document.querySelectorAll(".btab");
  function switchTab(name) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    $("#tab-video").hidden = name !== "video";
    $("#tab-homework").hidden = name !== "homework";
    $("#tab-map").hidden = name !== "map";
    const vid = $("#videoWrap video");
    if (vid && name !== "video") vid.pause();
  }
  tabs.forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));

  $("#mapClose").addEventListener("click", () => { $("#mapModal").hidden = true; });
  $("#mapModal").querySelector(".modal-bg").addEventListener("click", () => { $("#mapModal").hidden = true; });

  // ---------- задание ----------
  function renderHomework(d) {
    const table = $("#hwTable");
    table.innerHTML = "";

    if (d.howRead) $("#hwHow").textContent = "Читай: " + d.howRead;

    const hint = $("#hwHint");
    hint.innerHTML = "";
    if (d.hintNote) {
      const note = el("div", null, d.hintNote);
      note.style.marginBottom = "6px";
      hint.appendChild(note);
    }
    if (Array.isArray(d.hint) && d.hint.length) {
      const chips = el("div", "hint-chips");
      for (const h of d.hint) {
        const chip = el("span", "hint-chip");
        chip.appendChild(el("span", null, h[0]));
        const arBox = el("span", "ar");
        if (Array.isArray(h[1])) {
          for (const p of h[1]) {
            const cls = p[1] === "p" ? "pp" : p[1] === "k" ? "kk" : p[1] === "t" ? "tt" : p[1] === "q" ? "qq" : null;
            arBox.appendChild(el("span", cls, p[0]));
          }
        } else {
          arBox.textContent = String(h[1]);
        }
        chip.appendChild(el("span", "arr", "→"));
        chip.appendChild(arBox);
        chips.appendChild(chip);
      }
      hint.appendChild(chips);
    }

    const sections = d.sections || [];
    const seenSections = new Set();

    for (const row of d.rows) {
      const sec = row.sec || 0;
      if (sections.length > 1 && !seenSections.has(sec)) {
        seenSections.add(sec);
        const s = sections[sec] || {};
        table.appendChild(el("div", "hw-sec", s.title || `Часть ${sec + 1}`));
        if (s.sub) table.appendChild(el("div", "hw-secsub", s.sub));
      }

      const ex = el("div", "ex");
      ex.dataset.n = row.n;

      ex.appendChild(el("div", "c c-n", String(row.n)));

      const personCol = el("div", "c c-person");
      personCol.appendChild(el("div", "person", row.person || "—"));
      if (row.pron) {
        const pron = el("div", "pron");
        pron.dir = "rtl";
        pron.lang = "ar";
        pron.textContent = row.pron;
        personCol.appendChild(pron);
      }
      ex.appendChild(personCol);

      const main = el("div", "c c-word");
      if (row.tense) main.appendChild(el("div", "tense", row.tense));
      const word = el("div", "word");
      word.dir = "rtl";
      word.lang = "ar";
      word.textContent = row.word;
      main.appendChild(word);
      if (row.mean) main.appendChild(el("div", "mean", row.mean));
      ex.appendChild(main);

      const reveal = el("div", "c-reveal");
      const btn = el("button", "reveal-btn");
      btn.type = "button";
      btn.appendChild(el("span", "eye", "👁"));
      btn.appendChild(el("span", "hold-hint", "нажми · держи"));

      const ans = el("div", "answer");
      const ansAr = el("div", "ans-ar");
      ansAr.dir = "rtl";
      ansAr.lang = "ar";
      for (const p of row.parts || []) {
        const cls = p[1] === "p" ? "pp" : p[1] === "k" ? "kk" : p[1] === "t" ? "tt" : p[1] === "q" ? "qq" : null;
        ansAr.appendChild(el("span", cls, p[0]));
      }
      ans.appendChild(ansAr);
      if (row.answerRu) ans.appendChild(el("div", "ans-ru", row.answerRu));
      ans.appendChild(el("div", "timerbar")).appendChild(el("i"));

      reveal.appendChild(btn);
      reveal.appendChild(ans);
      reveal.setAttribute("role", "button");
      reveal.setAttribute("aria-label", "Показать ответ на 15 секунд");
      ex.appendChild(reveal);

      const check = el("button", "check", "✓");
      check.type = "button";
      check.title = "Отметить: понял";
      ex.appendChild(check);

      const key = `done.${d.n}.${row.n}`;
      if (store.get(key) === "1") ex.classList.add("ok");
      check.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const isOk = ex.classList.toggle("ok");
        store.set(key, isOk ? "1" : "0");
        updateCount();
      });

      setupDoor(ex, reveal, btn);
      table.appendChild(ex);
    }

    function updateCount() {
      const total = d.rows.length;
      let done = 0;
      for (const r of d.rows) if (store.get(`done.${d.n}.${r.n}`) === "1") done++;
      $("#hwCount").textContent = `${done} / ${total}`;
      $("#hwProgress").style.width = (done / total * 100).toFixed(1) + "%";
    }
    updateCount();
  }

  /**
   * Дверь с ответом:
   *  - нажал — открыто 15 секунд, потом само закрывается;
   *  - зажал — открыто, пока держишь; отпустил — ещё 15 секунд;
   *  - нажатие на открытую — закрывает сразу.
   */
  function setupDoor(ex, reveal, btn) {
    let holdTimer = 0;
    let closeTimer = 0;
    let held = false;
    let isDown = false;

    function open(withHold) {
      ex.classList.add("open");
      ex.classList.toggle("hold", !!withHold);
      const bar = ex.querySelector(".timerbar i");
      if (bar) {
        bar.style.animation = "none";
        void bar.offsetWidth;
        bar.style.animation = "";
      }
      clearTimeout(closeTimer);
      if (!withHold) closeTimer = setTimeout(close, REVEAL_MS);
    }

    function close() {
      clearTimeout(closeTimer);
      ex.classList.remove("open", "hold");
    }

    function onDown(ev) {
      if (ev.button != null && ev.button !== 0 && ev.pointerType === "mouse") return;
      isDown = true;
      held = false;
      holdTimer = setTimeout(() => {
        held = true;
        if (!ex.classList.contains("open")) open(true);
        else ex.classList.add("hold");
      }, 300);
      ev.preventDefault();
    }

    function onUp() {
      if (!isDown) return;
      isDown = false;
      clearTimeout(holdTimer);
      if (held) {
        ex.classList.remove("hold");
        clearTimeout(closeTimer);
        closeTimer = setTimeout(close, REVEAL_MS);
      } else {
        if (ex.classList.contains("open")) close();
        else open(false);
      }
      held = false;
    }

    function onCancel() {
      isDown = false;
      clearTimeout(holdTimer);
      held = false;
    }

    reveal.addEventListener("pointerdown", onDown);
    reveal.addEventListener("pointerup", onUp);
    reveal.addEventListener("pointercancel", onCancel);
    reveal.addEventListener("pointerleave", onCancel);
    reveal.addEventListener("dblclick", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => e.preventDefault());
    reveal.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ---------- подстраховка без WebGL ----------
  function fallbackLessons(lessons) {
    $("#noWebgl").hidden = false;
    const list = $("#fallbackList");
    list.hidden = false;
    list.innerHTML = "";
    for (const L of lessons) {
      const b = el("button", "fb-item", "Урок " + L.n + " · " + shortTitle(L.title));
      b.type = "button";
      b.addEventListener("click", () => openLesson(L.n));
      list.appendChild(b);
    }
  }

  // ---------- старт ----------
  async function start() {
    try {
      const r = await fetch("lessons.json", { cache: "no-store" });
      const d = await r.json();
      lessonsCache = d.lessons;
    } catch (e) {
      return;
    }

    const q = new URLSearchParams(location.search);
    const deep = parseInt(q.get("lesson") || "", 10);

    if (Room3D.hasWebGL()) {
      try {
        room = Room3D.init({
          lessons: lessonsCache,
          passed: passedList(),
          lampOn: store.get("lamp", "on") !== "off",
          onBook: (n) => openLesson(n),
          onLampChange: (on) => store.set("lamp", on ? "on" : "off"),
        });
      } catch (e) {
        console.warn("3D не запустилось:", e);
        room = null;
        fallbackLessons(lessonsCache);
      }
    } else {
      fallbackLessons(lessonsCache);
    }

    if (deep >= 1 && deep <= 7) openLesson(deep);
  }
  start();
})();
