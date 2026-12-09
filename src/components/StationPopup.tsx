import { useState } from 'react';
import type { ChargingStation } from '../map/ChargingStations';
import { STATUS_LABEL } from '../map/ChargingStations';
import type { RouteState } from '../map/MapEngine';
import { formatDistance, formatDuration } from '../map/RouteService';
import { CURRENCY, START_POINT } from '../map/config';
import { IconAlert, IconArrow, IconClose } from './icons';

interface Props {
  station: ChargingStation;
  route: RouteState;
  onClose: () => void;
  onRetry: () => void;
}

const money = (n: number) => n.toFixed(2).replace('.', ',');

/** Компактна напівпрозора картка станції з маршрутом. Анімація відкриття — CSS (.popup). */
export function StationPopup({ station: s, route, onClose, onRetry }: Props) {
  // на мобільному після побудови маршруту картка згортається, щоб маршрут займав екран
  const [expanded, setExpanded] = useState(false);
  const collapsed = route.status === 'ready' && !expanded;
  const dist = route.status === 'ready' ? formatDistance(route.route.distance).split(' ') : null;
  const time = route.status === 'ready' ? formatDuration(route.route.duration) : null;
  const navUrl =
    `https://www.google.com/maps/dir/?api=1&travelmode=driving` +
    `&origin=${START_POINT.lngLat[1]},${START_POINT.lngLat[0]}&destination=${s.lngLat[1]},${s.lngLat[0]}`;

  return (
    <section className={collapsed ? 'popup is-collapsed' : 'popup'} aria-label={`Станція ${s.name}`}>
      <header className="popup__head">
        <div className="popup__meta">
          <span className={`status status--${s.status}`}>
            <span className="status__dot" />
            {STATUS_LABEL[s.status]}
          </span>
          <span className="demo-badge" title="Демонстраційні дані">Demo</span>
        </div>
        <div className="popup__actions">
          {route.status === 'ready' && (
            <button type="button" className="details-btn" aria-expanded={!collapsed} onClick={() => setExpanded((v) => !v)}>
              {collapsed ? 'Деталі' : 'Згорнути'}
            </button>
          )}
          <button type="button" className="icon-btn" aria-label="Закрити картку" onClick={onClose}>
            <IconClose size={16} />
          </button>
        </div>
      </header>

      <h2 className="popup__title">{s.name}</h2>
      <p className="popup__addr">{s.address}</p>
      <ul className="chips" aria-label="Роз'єми">
        {s.connectors.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <dl className="stats">
        <div className="stat">
          <dt>Потужність</dt>
          <dd><span className="num">{s.powerKw}</span><small>кВт</small></dd>
        </div>
        <div className="stat">
          <dt>Вільні порти</dt>
          <dd><span className="num">{s.portsAvailable}</span><small>/ {s.portsTotal}</small></dd>
        </div>
        <div className="stat">
          <dt>Ціна</dt>
          <dd><span className="num num--accent">{money(s.pricePerKwh)}</span><small>{CURRENCY.symbol} / кВт·год</small></dd>
        </div>
      </dl>

      <div className="route" aria-live="polite">
        {route.status === 'loading' && (
          <div className="route__loading">
            <span className="spinner" aria-hidden="true" />
            Будуємо маршрут дорогами…
          </div>
        )}
        {route.status === 'ready' && dist && (
          <>
            <div className="route__row">
              <div>
                <div className="route__label">Відстань</div>
                <div className="route__value"><span className="num">{dist[0]}</span><small>{dist[1]}</small></div>
              </div>
              <div>
                <div className="route__label">У дорозі</div>
                <div className="route__value"><span className="num num--accent">{time!.split(' ')[0]}</span><small>{time!.split(' ').slice(1).join(' ')}</small></div>
              </div>
            </div>
            <p className="route__from">від «{START_POINT.name}» · {route.route.provider}</p>
          </>
        )}
        {route.status === 'error' && (
          <div className="route__error" role="alert">
            <IconAlert size={18} />
            <div>
              <p>{route.message}</p>
              <button type="button" className="link-btn" onClick={onRetry}>Спробувати ще</button>
            </div>
          </div>
        )}
      </div>

      <a className="btn-primary" href={navUrl} target="_blank" rel="noopener noreferrer">
        Відкрити в навігаторі <IconArrow size={16} />
      </a>
    </section>
  );
}
