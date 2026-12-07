/* Мини-приложение курса «Арабский язык Корана». */
(() => {
  "use strict";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
    try { tg.setHeaderColor("#F6F1E6"); tg.setBackgroundColor("#F6F1E6"); } catch (e) {}
  }

  // ---------- мелочи ----------
  const $ = (sel, el = document) => el.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1900);
  }

  // закрытие последнего столбца: 15 секунд на показ, зажал — остаётся до конца
  const REVEAL_MS = 15000;

  // прогресс «глазами» храним локально (в Telegram CloudStorage, если есть)
  const store = {
    get(key, def = "0") {
      try {
        const v = localStorage.getItem("arabic." + key);
        return v == null ? def : v;
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem("arabic." + key, String(val)); } catch (e) {}
      if (tg && tg.CloudStorage) {
        try { tg.CloudStorage.setItem("arabic." + key, String(val)); } catch (e) {}
      }
    },
  };

  // ---------- экраны ----------
  const screens = {
    lessons: $("#screen-lessons"),
    lesson: $("#screen-lesson"),
  };
  const backBtn = $("#backBtn");

  function showScreen(name) {
    for (const k in screens) screens[k].hidden = k !== name;
    backBtn.hidden = name === "lessons";
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    if (tg && tg.BackButton) {
      try {
        if (name === "lessons") tg.BackButton.hide();
        else tg.BackButton.show();
      } catch (e) {}
    }
  }

  backBtn.addEventListener("click", () => showScreen("lessons"));
  if (tg && tg.BackButton) {
    try {
      tg.BackButton.onClick(() => showScreen("lessons"));
    } catch (e) {}
  }

  // ---------- список уроков ----------
  let lessonsCache = null;

  async function loadLessons() {
    try {
      const r = await fetch("lessons.json", { cache: "no-store" });
      const d = await r.json();
      lessonsCache = d.lessons;
      renderLessons(d.lessons);
    } catch (e) {
      $("#lessonList").innerHTML = "";
      const err = el("div", "hw-hint", "Не удалось загрузить уроки. Проверь, что сервер запущен.");
      $("#lessonList").appendChild(err);
    }
  }

  function renderLessons(list) {
    const box = $("#lessonList");
    box.innerHTML = "";
    for (const L of list) {
      const card = el("button", "lesson-card");
      card.type = "button";
      card.appendChild(el("span", "num", String(L.n)));
      const meta = el("span", "meta");
      meta.appendChild(el("div", "title", L.title));
      meta.appendChild(el("div", "sub", `${L.rows} упражнений · ${L.hasVideo ? "видео внутри" : "видео нет"}`));
      card.appendChild(meta);
      card.appendChild(el("span", "chev", "›"));
      card.addEventListener("click", () => openLesson(L.n));
      box.appendChild(card);
    }
  }

  // ---------- урок ----------
  let current = { n: 0, hw: null };

  async function openLesson(n) {
    current.n = n;
    $("#lessonTitle").textContent = "Урок " + n;
    $("#videoWrap").innerHTML = '<div class="video-placeholder">Загрузка видео…</div>';
    $("#hwTable").innerHTML = "";
    $("#hwHint").innerHTML = "";
    $("#hwCount").textContent = "";
    $("#mapWrap").innerHTML = "";
    switchTab("video");
    showScreen("lesson");

    // видео
    const vw = $("#videoWrap");
    vw.innerHTML = "";
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = "video/" + n + ".mp4";
    video.addEventListener("error", () => {
      vw.innerHTML = '<div class="video-placeholder">Видео не загрузилось. Попробуй ещё раз.</div>';
    });
    vw.appendChild(video);

    // карта
    if (lessonsCache && lessonsCache.find(x => x.n === n && x.hasMap)) {
      const img = el("img");
      img.src = "map/" + n + ".png";
      img.alt = "Карта урока " + n;
      img.loading = "lazy";
      $("#mapWrap").appendChild(img);
    } else {
      $("#mapWrap").innerHTML = '<div class="video-placeholder" style="color:#6B7680;padding:20px">Карты нет</div>';
    }

    // задание
    try {
      const r = await fetch("data/hw" + n + ".json", { cache: "no-store" });
      const d = await r.json();
      current.hw = d;
      renderHomework(d);
    } catch (e) {
      $("#hwTable").innerHTML = "";
      $("#hwTable").appendChild(el("div", "hw-hint", "Задание не загрузилось. Попробуй открыть заново."));
    }
  }

  // ---------- вкладки ----------
  const tabs = document.querySelectorAll(".tab");
  function switchTab(name) {
    tabs.forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    $("#tab-video").hidden = name !== "video";
    $("#tab-homework").hidden = name !== "homework";
    $("#tab-map").hidden = name !== "map";
  }
  tabs.forEach(t => t.addEventListener("click", () => {
    switchTab(t.dataset.tab);
    const vid = $("#videoWrap video");
    if (vid && t.dataset.tab !== "video") vid.pause();
  }));

  // ---------- карта курса ----------
  $("#courseMapBtn").addEventListener("click", () => {
    $("#courseMapImg").src = "map/course.png";
    $("#mapModal").hidden = false;
  });
  $("#mapClose").addEventListener("click", () => { $("#mapModal").hidden = true; });
  $("#mapModal").querySelector(".modal-bg").addEventListener("click", () => { $("#mapModal").hidden = true; });

  // ---------- задание ----------
  function renderHomework(d) {
    const table = $("#hwTable");
    table.innerHTML = "";

    if (d.howRead) {
      $("#hwHow").textContent = "Читай: " + d.howRead;
    }

    // подсказка с примерами превращений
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
        // h = [подпись, [['ar', 'ـُ'], ...]] или [подпись, 'ـَ']
        const chip = el("span", "hint-chip");
        chip.appendChild(el("span", null, h[0]));
        const arBox = el("span", "ar");
        if (Array.isArray(h[1])) {
          for (const p of h[1]) arBox.appendChild(el("span", p[1] === "p" ? "pp" : p[1] === "k" ? "kk" : p[1] === "t" ? "tt" : p[1] === "q" ? "qq" : null, p[0]));
        } else {
          arBox.textContent = String(h[1]);
        }
        chip.appendChild(el("span", "arr", "→"));
        chip.appendChild(arBox);
        chips.appendChild(chip);
      }
      hint.appendChild(chips);
    }

    const seenSections = new Set();
    const sections = d.sections || [];

    let okCount = 0;

    for (const row of d.rows) {
      const sec = row.sec || 0;
      if (sections.length > 1 && !seenSections.has(sec)) {
        seenSections.add(sec);
        // у секции может не быть своего заголовка — тогда просто отбивка
        const s = sections[sec] || {};
        if (s.title) table.appendChild(el("div", "hw-sec", s.title));
        else table.appendChild(el("div", "hw-sec", `Часть ${sec + 1}`));
        if (s.sub) table.appendChild(el("div", "hw-secsub", s.sub));
      }

      const ex = el("div", "ex");
      ex.dataset.n = row.n;

      // 1) лицо
      const personCol = el("div", "c c-person");
      personCol.appendChild(el("span", "n-badge", String(row.n)));
      const personLine = el("div", "person", row.person || "—");
      personCol.appendChild(personLine);
      if (row.pron) {
        const pron = el("div", "pron");
        pron.dir = "rtl";
        pron.lang = "ar";
        pron.textContent = row.pron;
        personCol.appendChild(pron);
      }
      ex.appendChild(personCol);

      // 2) слово + время
      const main = el("div", "c c-word");
      if (row.tense) main.appendChild(el("div", "tense", row.tense));
      const word = el("div", "word");
      word.dir = "rtl";
      word.lang = "ar";
      word.textContent = row.word;
      main.appendChild(word);
      if (row.mean) main.appendChild(el("div", "mean", row.mean));
      ex.appendChild(main);

      // 3) закрытый ответ
      const reveal = el("div", "c-reveal");

      const btn = el("button", "reveal-btn");
      btn.type = "button";
      const eye = el("span", "eye", "👁");
      btn.appendChild(eye);
      const holdHint = el("span", "hold-hint", "нажми · держи");
      btn.appendChild(holdHint);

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

      // галочка «понял» (запоминается локально)
      const check = el("button", "check", "✓");
      check.type = "button";
      check.title = "Отметить: понял";
      ex.appendChild(check);

      const key = `done.${d.n}.${row.n}`;
      if (store.get(key) === "1") { ex.classList.add("ok"); okCount++; }
      check.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const isOk = ex.classList.toggle("ok");
        store.set(key, isOk ? "1" : "0");
        updateCount();
      });

      // --- поведение двери ---
      setupDoor(ex, reveal, btn);

      table.appendChild(ex);
    }

    function updateCount() {
      const total = d.rows.length;
      let done = 0;
      table.querySelectorAll(".ex.ok").forEach(() => done++);
      let eyeCount = 0;
      for (const r of d.rows) if (store.get(`done.${d.n}.${r.n}`) === "1") eyeCount++;
      const shown = Math.max(done, eyeCount);
      $("#hwCount").textContent = `${shown} / ${total}`;
      $("#hwProgress").style.width = (shown / total * 100).toFixed(1) + "%";
      $("#hwDone").hidden = shown < total;
    }
    updateCount();
  }

  /**
   * «Дверь»:
   *  - короткое нажатие → открыть на 15 секунд, потом закрыть;
   *  - зажал (≈300 мс) → открыто до конца, пока не отпус­тишь? Нет:
   *    в задании сказано — зажал, значит остаётся открытым, пока не «убьют»
   *    (пометишь ✓ / откроешь другую), плюс идут свои 15 секунд после отпускания.
   *  Реализация: удержание снимает таймер закрытия; после отпускания запускается
   *  обычный отсчёт 15 с. Нажатие на открытую карточку закрывает её сразу.
   */
  function setupDoor(ex, reveal, btn) {
    let holdTimer = 0;
    let closeTimer = 0;
    let held = false;
    let isDown = false;

    function open(withHold) {
      ex.classList.add("open");
      ex.classList.toggle("hold", !!withHold);
      // перезапуск анимации полосы
      const bar = ex.querySelector(".timerbar i");
      if (bar) {
        bar.style.animation = "none";
        void bar.offsetWidth;
        bar.style.animation = "";
      }
      clearTimeout(closeTimer);
      if (!withHold) {
        closeTimer = setTimeout(() => close(), REVEAL_MS);
      }
    }

    function close() {
      clearTimeout(closeTimer);
      ex.classList.remove("open", "hold");
    }

    function onDown(ev) {
      if (ev.button != null && ev.button !== 0 && ev.pointerType === "mouse") return;
      isDown = true;
      held = false;
      // зажал ≈300 мс → ответ открывается сразу и висит, пока не отпустишь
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
        // отпустил после зажатия: ответ остаётся, пошёл отсчёт обычных 15 с
        ex.classList.remove("hold");
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => close(), REVEAL_MS);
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
    // двойной клик по мобильным не должен зум­ить
    reveal.addEventListener("dblclick", (e) => e.preventDefault());
    btn.addEventListener("click", (e) => e.preventDefault());
    reveal.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ---------- старт ----------
  // ссылка вида ?lesson=3 открывает сразу нужный урок (кнопка из бота)
  async function start() {
    showScreen("lessons");
    await loadLessons();
    const q = new URLSearchParams(location.search);
    const n = parseInt(q.get("lesson") || "", 10);
    if (n >= 1 && n <= 7) openLesson(n);
  }
  start();
})();
