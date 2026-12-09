# PLUGO — Stage 02: Liquid Glass Application

Інтерактивний frontend-прототип преміального застосунку для пошуку, бронювання та використання
зарядних станцій електромобілів у Києві. В основі — 3D-карта з Stage 01/01.1 (MapLibre, OpenStreetMap,
м'ятні маршрути, підсвічування фасадів), поверх неї — інтерфейс у мові Liquid Glass.

**Live:** https://humeniakkweb.github.io/run-map/

> Усі станції, тарифи, бронювання, платежі й показники заряджання — **Demo**. Реальні платежі не
> проводяться, реквізити не збираються, порти не резервуються. Демо-операції позначені в інтерфейсі.

<p>
  <img src="docs/screenshots/02-map-home.jpg" width="200" alt="Карта" />
  <img src="docs/screenshots/03-station-sheet.jpg" width="200" alt="Шторка станції" />
  <img src="docs/screenshots/07-live-charging.jpg" width="200" alt="Заряджання наживо" />
  <img src="docs/screenshots/10-activity.jpg" width="200" alt="Активність" />
</p>

## Запуск

Node.js 20.19+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript
npm run build      # typecheck + production build у dist/
```

Пуш у `main` запускає `.github/workflows/deploy.yml`: `npm install` → `tsc --noEmit` → `vite build` →
GitHub Pages. Якщо збірка падає, хвіст логів публікується анотацією до перевірки.

Параметри URL для розробки: `?debug` — `window.__plugo` (рушій карти) у консолі; `?qa` — анімації Motion
завершуються миттєво (для автоматизованих скриншотів).

## Стек

React 19 · TypeScript · Vite 7 · Tailwind CSS v4 · MapLibre GL 5 · OpenFreeMap / OpenStreetMap · OSRM ·
Motion · Zustand (persist) · Lucide · [Liquid Glass UI](https://liquidglass.onemorethink.dev) (MIT, UI SDK).
Шрифти: Manrope (інтерфейс), Space Grotesk (цифри).

## Liquid Glass

Скло — для навігації, кнопок, пошуку, плаваючих контролів та інтерактивних панелей. Основний контент
(списки, тарифи, квитанції, графіки) лишається на чистих темних поверхнях `#111313`.

**1. Liquid Glass UI kit** — `src/components/liquid-glass/` скопійовано з
[bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) без змін (комміт у `UPSTREAM_COMMIT`,
ліцензія MIT поруч). Його WebGL-рушій дає справжнє заломлення, specular-відблиски, liquid morphing і
пружну деформацію при натисканні. Використано: `GlassButton`, `GlassActionButton` (перевірка доступності),
`GlassTabs` / `GlassLens` (сегменти та лінза таб-бару), `GlassButtonGroup` (контролери карти),
`GlassSearch`, `GlassSlideToConfirm` (бронювання, зупинка заряджання), `GlassDateReel`, `GlassDialog`,
`GlassToaster`, `GlassAccordion`, `Switch`, `Checkbox`, `RangeSlider`. Без WebGL2 компоненти показують
власний CSS-вигляд; reduced motion заморожує скло.

**2. Матеріали для панелей** — `src/components/ui/LiquidGlass.tsx` + `.lg--*` у `styles.css`:

| Матеріал | Де | Як |
|---|---|---|
| Clear | капсули над картою | легка тонування, `blur(8px) saturate(1.9)`, сильніше заломлення країв |
| Regular | шторка, таб-бар, фільтри, нижні панелі | `blur(22px) saturate(1.6)` |
| Tinted | акцентні стани | м'ятна тонування, м'ятний Fresnel-обідок і світіння |

Шари: тонована підкладка → backdrop-filter → Fresnel-обідок (`::before`, градієнтна рамка, яскравіша
згори) → specular-відблиск (`::after`, рухається за вказівником через `--hx/--hy`) → внутрішні тіні.
У Chromium до `backdrop-filter` додається SVG `feDisplacementMap` (карти зміщення країв), деінде — лише
розмиття. Без `backdrop-filter` — щільна підкладка. Налаштування «Менше прозорості» робить панелі
непрозорими, «Менше руху» вимикає анімації.

## Design tokens

`src/theme/tokens.ts` — єдине джерело кольорів, шрифтів, параметрів скла й пружин. Стиль карти бере
кольори напряму, UI — через CSS-змінні `--c-*` → Tailwind `@theme inline` (`bg-mint`, `text-muted`…).

| Токен | Значення |
|---|---|
| background / surface | `#050505` / `#111313` |
| accent / accentSecondary / highlight | `#00F5B5` / `#00B88A` / `#C4FFEB` |
| textPrimary / textSecondary | `#F2F4F3` / `#929B98` |
| error / warning | `#FF5252` / `#FFCC66` |

## Що реалізовано

- **Splash і onboarding** — три екрани (Find your next charge, Reserve your power, Drive without limits),
  свайп, «Пропустити», власні векторні візуалізації авто.
- **Карта** — повноекранна 3D-карта Києва під усім застосунком; місто, обране авто, скляний пошук
  (станції, райони, швидкі фільтри), фільтри, Карта/Список, контролери 2D/3D, масштаб, компас,
  геолокація (поза Києвом — демо-позиція), кінорежим.
- **Фільтри** — вільні зараз, тип роз'єму, швидкість, ціна, відстань, 24/7, сумісність з обраним авто.
  Змінюють маркери, список і пошук одразу.
- **Станція** — шторка з маршрутом OSRM; екран деталей з концептуальною візуалізацією (позначено),
  рейтингом, відстанню, тарифами, роз'ємами, портами, слотами; Маршрут, Забронювати, Улюблені.
- **Бронювання** — порт → дата й час (`GlassDateReel`) і тривалість → перевірка доступності (години
  роботи, ваші бронювання, демо-зайнятість, найближчий вільний варіант) → підсумок з оцінкою енергії й
  вартості → Slide to confirm → успіх з кодом. Мої бронювання, деталі з демо-кодом доступу, скасування
  з підтвердженням, старт заряджання з бронювання.
- **Заряджання** — Scan QR (камера лише після натискання й дозволу; `BarcodeDetector` для кодів
  `PLUGO:<id>`; демо-сканування й ручний вибір) → Connect Vehicle → ініціалізація з перевіркою
  сумісності → Live (вигляд згори з батареєю, кільце SoC, потужність, енергія, залишок, вартість,
  графік, ціль 80/90/100%) → Slide to stop → завершення → квитанція з ПДВ.
- **Активність** — витрати, енергія, сесії, середня ціна; інтерактивні графіки (енергія/витрати,
  8 тижнів/6 місяців); історія та деталі сесій.
- **Гараж** — Tesla Model 3, Porsche Taycan, Hyundai IONIQ 5 + додавання з каталогу (Nissan Leaf,
  VW ID.4, BYD Song Plus, Kia EV6); демо-рівень заряду; обране авто керує сумісністю.
- **Профіль** — персональні дані, гараж, демо-способи оплати, улюблені станції, сповіщення, мова,
  налаштування доступності, скидання демо-даних, допомога (FAQ).

## Стан і симуляція

`src/state/store.ts` — Zustand з `persist` у `localStorage` (`plugo-app-v2`): автомобілі, фільтри,
обране, бронювання, активна сесія, історія, оплата, налаштування, профіль. Окремо — тимчасовий UI-стан
(вкладка, стек екранів, вибрана станція, маршрут).

`src/sim/charging.ts` — одна модель для всіх показників: потужність = min(порт, авто) × крива від SoC
(спад після 50% і різкіше після 80%), енергія += потужність × Δt, SoC += енергія / ємність, вартість =
енергія × тариф. Час прискорено ×60. Тік працює на будь-якій вкладці й наздоганяє час після паузи
сторінки. Завершена сесія пишеться в історію, оновлює заряд авто й статус бронювання.

## Архітектура

```
src/
  app/          App (оболонка, стек екранів, таб-бар), MapLayer, useStartCharging, mapCamera
  screens/      Map, Filters, StationDetails, BookingFlow, Bookings, Charge, Scan, Receipt, Activity,
                Profile*, Onboarding/Splash
  components/
    liquid-glass/  kit (verbatim, MIT)
    ui/            LiquidGlass, GlassTabBar, GlassBottomSheet, GlassSearchBar, GlassMapControls,
                   GlassModal/GlassConfirm, GlassSegmentedControl, Toast, StationCard, VehicleCard,
                   ChargingPort, ProgressRing, StatCard, Chart, SkeletonLoader, EmptyState, CarVisual
  map/          MapEngine та модулі Stage 01 (стиль, будівлі, маршрут, світіння, камера)
  data/         демо-станції (Київ) і автомобілі
  state/        store, selectors (фільтри, відстані)
  sim/          модель заряджання
  theme/        design tokens
  lib/          форматування, доступність слотів, i18n
```

## Перевірка

- TypeScript check і production build — у GitHub Actions на кожен пуш (зелені).
- Живий сайт перевірено в Chromium на 393 × 852 і 1280 × 800: onboarding, карта, пошук, фільтри
  (зокрема сумісність з BYD → лише GB/T-станції), маршрут, деталі станції, повне бронювання з
  відмовою й повтором перевірки, старт заряджання з бронювання, симуляція до цілі, квитанція,
  запис в історію, гараж, без помилок у консолі. Вартість у квитанції = енергія × тариф.
- Скриншоти — `docs/screenshots/`.

## Відомі обмеження

- SVG-заломлення в `backdrop-filter` працює лише в Chromium; Safari та Firefox показують розмиття без
  викривлення країв. WebGL-скло kit працює всюди, де є WebGL2.
- Кільце фокусу клавіатури в компонентах kit — системне синє: файли kit не редагуються за правилами набору.
- Англійська мова — лише навігація й заголовки розділів; решта інтерфейсу українською.
- Розпізнавання QR з камери — через `BarcodeDetector` (Chromium, Android); деінде — демо-сканування
  або ручний вибір.
- Маршрути — публічні демо-сервери OSRM із лімітами; для продакшну потрібен власний сервіс.
- Сповіщення — внутрішні тости, без push.
- Демо-дані зберігаються лише в браузері пристрою.
