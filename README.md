# Курс «Арабский язык Корана» — полка с уроками

Открыть: https://ilyasmukiev.github.io/quran-arabic-course/

## Что внутри
- `index.html`, `shelf.js`, `shelf.css` — комната с книжным шкафом (копия движка Interaction Library, переделанная под курс).
- `interactions/registry.js` — список уроков-книг.
- `interactions/lesson/` — страница урока: видео и задание.
- `data/hw1.json … hw7.json` — задания (по 200 упражнений).
- `video/1.mp4 … 7.mp4` — уроки.
- `map/1.png … 7.png`, `map/course.png` — карты.

## Как обновить
Из корня проекта:
```
python3 tools/site3d/build.py        # пересобрать shelf.js из tools/site3d/shelf.base.js
python3 bot/make_static.py           # видео, карты, задания
cd webapp && git add -A && git commit -m "обновление" && git push
```
GitHub сам пересоберёт сайт за 1–2 минуты.

Старые файлы `app.js`, `app.css`, `room3d.js`, `lessons.json` больше не используются.
