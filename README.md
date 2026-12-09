# PLUGO — Stage 01.1: Interactive 3D Map · Kyiv

Картографічний модуль майбутнього застосунку PLUGO (пошук і бронювання зарядних станцій для електромобілів).
Нічна 3D-карта Києва в палітрі Neon Mint: реальні будівлі OSM, демонстраційні станції та автомобільні
маршрути, що світяться м'ятним неоном і підсвічують фасади поруч.

**Live:** https://humeniakkweb.github.io/run-map/

> Усі станції, ціни й статуси — **Demo**-дані, вигадані для демонстрації. Реальних зарядних за ними немає.

## Запуск локально

Потрібен Node.js 20.19+ (або 22+).

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run typecheck  # TypeScript, без збірки
npm run build      # typecheck + production build у dist/
npm run preview    # перегляд збірки
```

Карта вантажить тайли з інтернету (OpenFreeMap) і маршрути з OSRM, тож потрібне з'єднання.

## Що вміє

- Вільне переміщення, масштаб, обертання на 360°, зміна нахилу (миша, клавіатура, сенсорні жести).
- Перемикач 2D / 3D: будівлі плавно «лягають» і «піднімаються», камера вирівнюється.
- 12 демо-станцій у центрі Києва (ціни в ₴); вибрана — з м'ятним світінням і пульсацією.
- Клік по станції: плавний переліт, картка (потужність, роз'єм, порти, ціна за кВт·год, статус, Demo-позначка).
- Автомобільний маршрут від старту до станції реальними дорогами (OSRM), з анімованою появою,
  відстанню й часом у дорозі. Якщо сервіс маршрутів недоступний — показуємо попередження й кнопку повтору,
  **пряму лінію замість дороги не малюємо**.
- Маршрут у 4 шари: Outer Glow → Inner Glow → Route Line → Light Core, плюс «комета», що біжить ним.
- Environmental Glow: фасади поруч із маршрутом отримують локальне м'ятне підсвічування, слабше з відстанню й висотою.
- Cinematic Camera Mode: повільна орбіта й перельоти між станціями; будь-який жест його зупиняє.
- Адаптація: мобільний 393 × 852 (картка знизу, кнопки справа) і десктоп (картка справа, кнопки внизу).

## Палітра Neon Mint

Усі кольори — у `src/theme/tokens.ts`. Стиль карти бере їх напряму, а UI — через CSS-змінні `--c-*`,
які `applyCssTokens()` записує в `:root` під час старту. Щоб змінити палітру, правте лише цей файл.

| Токен | Значення |
|---|---|
| accent / glow | `#00F5B5` |
| accentSecondary | `#00B88A` |
| routeCore | `#C4FFEB` |
| background | `#050505` |
| buildingWall / buildingRoof | `#101112` / `#191B1C` |
| road / water | `#202324` / `#080D10` |
| textPrimary / textSecondary | `#F5F5F5` / `#777D80` |

## Архітектура

```
src/
  map/
    MapEngine.ts          точка входу модуля; без React — можна вбудувати в будь-який UI
    MapStyle.ts           темний стиль поверх OpenFreeMap (схема OpenMapTiles)
    BuildingLayer.ts      3D-будівлі (стіни #1A1A1A + «ковпак» даху #252525), анімація 2D↔3D
    RouteService.ts       маршрути OSRM з таймаутом, фолбеком на другий сервер і кешем
    RouteGlow.ts          4 шари світіння маршруту, анімація появи, «комета»
    EnvironmentalGlow.ts  підсвічування фасадів біля маршруту
    ChargingStations.ts   демо-дані станцій і DOM-маркери
    CameraController.ts   2D/3D, перельоти, обертання, Cinematic Mode
    config.ts             джерела тайлів, стартова точка й камера, валюта
  theme/
    tokens.ts             design tokens (Neon Mint) — єдине джерело кольорів для карти й CSS
    geo.ts                геометрія без залежностей (відстані, нарізка лінії)
  components/
    PlugoMap.tsx          React-обгортка над MapEngine
    MapControls.tsx       кнопки керування камерою
    StationPopup.tsx      картка станції з маршрутом
```

### Інтеграція в застосунок

```ts
import { MapEngine } from './map/MapEngine';

const engine = new MapEngine({
  container: el,
  getPadding: () => ({ top: 80, bottom: 320, left: 12, right: 12 }), // місце під ваш UI
  stations: myStationsFromApi,                                       // замість DEMO_STATIONS
  events: { onSelect, onRoute, onMode, onCamera, onCinematic },
});
engine.selectStation('riverwalk');
engine.setMode('2d');
```

Для продакшну: замініть `DEMO_STATIONS` на дані з API, а демо-сервери OSRM у `RouteService.ts` —
на власний OSRM / Valhalla / GraphHopper (публічні демо-сервери мають ліміти й не дають гарантій).

### Як зроблено Environmental Glow

Засобами MapLibre, без Three.js. Після появи маршруту `querySourceFeatures` бере реальні контури будівель
із завантажених тайлів у межах bbox маршруту. Для кожної рахується відстань центроїда до лінії маршруту,
інтенсивність = (1 − d/140 м)². Будівлі з ненульовою інтенсивністю малюються окремим `fill-extrusion`
шаром-«оболонкою», на 0,6 м ширшою за оригінал (щоб не було z-fighting). Світло йде з вулиці, тому фасад
поділено на яруси за висотою: нижні поверхи найтепліші, вище світло згасає, дахи не підсвічуються.
Перерахунок відбувається лише при зміні маршруту або коли догрузились нові тайли (на `idle`, не частіше ніж раз на 1,2 с),
тож під час руху камери шар коштує як звичайний `fill-extrusion`. Кастомний WebGL-шар не знадобився.

## Дані та атрибуція

- Карта: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, © OpenMapTiles,
  тайли [OpenFreeMap](https://openfreemap.org).
- Маршрути: [OSRM](https://project-osrm.org) (демо-сервер project-osrm.org, резерв — FOSSGIS routing.openstreetmap.de).
- Рушій: [MapLibre GL JS](https://maplibre.org).

Атрибуція показується в лівому нижньому куті карти — не прибирайте її.

## Деплой

`.github/workflows/deploy.yml` на кожен пуш у `main` ставить залежності, проганяє TypeScript-перевірку,
збирає Vite і публікує `dist/` на GitHub Pages (Settings → Pages → Source: **GitHub Actions**).
