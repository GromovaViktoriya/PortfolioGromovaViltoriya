# Виктория Громова — Frontend-разработчик

Интерактивное портфолио: прокрутка страницы везёт грузовичок с котом через нарисованный Алматы. По пути — знакомство, галерея проектов в тоннеле, навыки и контакты.

**[gromova-portfolio.vercel.app](https://gromova-portfolio.vercel.app)**

[![Первый экран портфолио: «Привет, я Виктория», грузовичок на фоне гор](assets-build/og.jpg)](https://gromova-portfolio.vercel.app)

## Что внутри

- **Поездка по прокрутке.** Панорама шириной 12 552 px движется по горизонтали. Грузовичок можно вести колесом мыши, стрелками ← → или перетаскиванием; меню довозит до нужной остановки.
- **Живые персонажи.** Виктория и кот моргают, оглядываются, следят за курсором и за пролетающей ласточкой. На остановках проигрываются сцены: коробки с навыками раскрываются, кот прыгает на крышу, в финале Виктория машет зрителю.
- **Смена дня и ночи.** К контактам темнеет небо, зажигаются огни города и звёзды.
- **Презентации проектов.** В мокапах устройств идут записи экранов самих приложений.
- **Быстрый просмотр.** Весь сайт одной страницей без анимации — автоматически на телефонах, в небольших окнах и при `prefers-reduced-motion`.
- **RU / EN и доступность.** Семантическая разметка, работа с клавиатуры, подписи для скринридеров.

## Скриншоты

| Галерея проектов в тоннеле | Презентация проекта |
|---|---|
| ![Грузовичок в тоннеле, на стене постеры проектов Ritm, TMDB и Catch the Google](screenshots/gallery.jpg) | ![Презентация Ritm: мокапы телефонов с экранами приложения, описание и стек](screenshots/project.jpg) |
| **Навыки** | **Финал: ночь и контакты** |
| ![Остановка «Навыки»: кот на крыше кабины, карточки с технологиями](screenshots/skills.jpg) | ![Ночная сцена с контактами, кот спит на коробках](screenshots/finale.jpg) |

<p align="center">
  <img src="screenshots/mobile.jpg" width="260" alt="Быстрый просмотр на телефоне: первый экран с приветствием и грузовичком"><br>
  <sub>Быстрый просмотр на телефоне</sub>
</p>

## Стек

React 19 · TypeScript · GSAP ScrollTrigger · SCSS Modules · Vite · Vitest + Testing Library · oxlint · Vercel

## Технические решения

- **Мир строится из данных.** Иллюстрации собраны в Photoshop, координаты слоёв выгружены в `layout.json`, и сайт расставляет сцену по ним. Ассеты готовят скрипты на Python (WebP 1x/2x, кадры персонажей).
- **Логика — чистые функции.** Положение грузовичка, освещение и смена неба считаются от прокрутки в `src/world` и покрыты юнит-тестами (290+ тестов на проект).
- **Персонажами управляет «режиссёр»** (`features/truck/director.ts`): по положению грузовичка решает, в каком состоянии персонажи, и проигрывает сцены GSAP-таймлайнами. Если посетитель проскочил остановку, сцена не застревает на середине.
- **Производительность.** Анимируются только `transform` и `opacity`; фоновые циклы останавливаются в скрытой вкладке, видео играют только на экране, картинки проектов и шрифты подгружаются заранее в фоне.
- **Тексты — обычный HTML поверх сцены**, поэтому их видят поисковики, скринридеры и переводчики.
- **Структура** по слоям: `app`, `world`, `features`, `widgets`, `shared`.

Разработка велась с Claude Code: продуктовые решения, дизайн, архитектура и ревью кода — мои.

## Запуск

```bash
cd site
npm install
npm run dev     # http://localhost:5173
npm test
```

---

<details>
<summary><b>English</b></summary>

An interactive portfolio: scrolling drives a kei truck with a cat in the back through a hand-drawn Almaty — intro, a project gallery in a tunnel, skills and contacts. The characters blink, look around and follow the cursor; stops play small scenes; night falls toward the contacts; project mocks play screen recordings of the apps. A Quick view shows everything on one page without the ride. RU / EN, keyboard and screen reader friendly.

Stack: React 19, TypeScript, GSAP ScrollTrigger, SCSS Modules, Vite, Vitest. Live: [gromova-portfolio.vercel.app](https://gromova-portfolio.vercel.app). Run: `cd site && npm install && npm run dev`.

</details>

© Виктория Громова. Код открыт для просмотра; иллюстрации, фотографии и тексты — авторские, без права повторного использования.
