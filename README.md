# Курс «Арабский язык Корана» — приложение

Открыть: https://ilyasmukiev.github.io/quran-arabic-course/

## Что внутри
- `index.html`, `app.js`, `app.css` — сама страница.
- `lessons.json` — список уроков.
- `data/hw1.json … hw7.json` — задания (по 200 упражнений).
- `video/1.mp4 … 7.mp4` — уроки.
- `map/1.png … 7.png`, `map/course.png` — карты.

## Как обновить
Из корня проекта:
```
python3 bot/make_static.py
cd webapp && git add -A && git commit -m "обновление" && git push
```
GitHub сам пересоберёт сайт за 1–2 минуты.
