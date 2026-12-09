import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEMO_STATIONS, type Connector, type ChargingStation } from '@/data/stations';
import { DEMO_VEHICLES, VEHICLE_CATALOG, type Vehicle } from '@/data/vehicles';
import { step, type ChargingSession } from '@/sim/charging';
import { hash01, uid } from '@/lib/format';
import type { RouteState } from '@/map/MapEngine';

// ── моделі ────────────────────────────────────────────────────────────────

export type TabId = 'map' | 'bookings' | 'charge' | 'activity' | 'profile';
export type Speed = 'any' | 'fast' | 'ultra';

export interface Filters {
  availableNow: boolean;
  connectors: Connector[];
  speed: Speed;
  priceMax: number;
  distanceMaxKm: number;
  open24: boolean;
  compatible: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  availableNow: false,
  connectors: [],
  speed: 'any',
  priceMax: 20,
  distanceMaxKm: 10,
  open24: false,
  compatible: false,
};

export type BookingStatus = 'upcoming' | 'active' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  code: string;
  stationId: string;
  portId: string;
  vehicleId: string;
  start: string;
  durationMin: number;
  estKwh: number;
  estCost: number;
  status: BookingStatus;
  createdAt: string;
}

export interface HistoryRecord {
  id: string;
  stationId: string;
  vehicleId: string;
  portLabel: string;
  connector: Connector;
  startedAt: string;
  durationMin: number;
  energyKwh: number;
  costUah: number;
  tariff: number;
  avgPowerKw: number;
  peakPowerKw: number;
  socFrom: number;
  socTo: number;
  demoSeed?: boolean;
}

export interface PaymentMethod {
  id: string;
  label: string;
  brand: 'visa' | 'mastercard' | 'applepay' | 'googlepay';
  last4?: string;
  isDefault: boolean;
}

export interface Settings {
  language: 'uk' | 'en';
  reduceMotion: boolean;
  reduceTransparency: boolean;
  notifications: { bookings: boolean; charging: boolean; promos: boolean; nearby: boolean };
}

export interface Profile {
  name: string;
  email: string;
  phone: string;
}

// ── демо-історія ─────────────────────────────────────────────────────────────

function seedHistory(): HistoryRecord[] {
  const out: HistoryRecord[] = [];
  const now = Date.now();
  const stations = DEMO_STATIONS.filter((s) => s.status !== 'offline');
  for (let i = 0; i < 16; i++) {
    const r = hash01(`h${i}`);
    const st = stations[Math.floor(hash01(`s${i}`) * stations.length)];
    const port = st.ports[Math.floor(r * st.ports.length)];
    const vehicle = DEMO_VEHICLES[i % 3];
    const limit = Math.min(port.powerKw, port.connector === 'Type 2' ? vehicle.maxAcKw : vehicle.maxDcKw);
    const socFrom = 0.12 + hash01(`a${i}`) * 0.35;
    const socTo = Math.min(0.95, socFrom + 0.3 + hash01(`b${i}`) * 0.3);
    const energy = (socTo - socFrom) * vehicle.batteryKwh;
    const avg = limit * (socTo > 0.8 ? 0.62 : 0.85);
    const dur = Math.round((energy / avg) * 60);
    const daysAgo = Math.round(2 + i * 3.6 + hash01(`d${i}`) * 3);
    const started = new Date(now - daysAgo * 86_400_000);
    started.setHours(7 + Math.floor(hash01(`t${i}`) * 14), Math.floor(hash01(`m${i}`) * 4) * 15, 0, 0);
    out.push({
      id: `seed-${i}`,
      stationId: st.id,
      vehicleId: vehicle.id,
      portLabel: port.label,
      connector: port.connector,
      startedAt: started.toISOString(),
      durationMin: dur,
      energyKwh: energy,
      costUah: energy * st.pricePerKwh,
      tariff: st.pricePerKwh,
      avgPowerKw: avg,
      peakPowerKw: limit,
      socFrom,
      socTo,
      demoSeed: true,
    });
  }
  return out;
}

// ── постійний стан (зберігається між перезапусками) ───────────────────────────

interface AppState {
  onboarded: boolean;
  vehicles: Vehicle[];
  selectedVehicleId: string;
  filters: Filters;
  favorites: string[];
  bookings: Booking[];
  session: ChargingSession | null;
  history: HistoryRecord[];
  payments: PaymentMethod[];
  settings: Settings;
  profile: Profile;

  completeOnboarding: () => void;
  selectVehicle: (id: string) => void;
  addVehicle: (catalogIndex: number) => Vehicle;
  removeVehicle: (id: string) => void;
  setVehicleSoc: (id: string, soc: number) => void;
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  toggleFavorite: (stationId: string) => boolean;
  addBooking: (b: Omit<Booking, 'id' | 'code' | 'createdAt' | 'status'>) => Booking;
  cancelBooking: (id: string) => void;
  startSession: (s: ChargingSession) => void;
  patchSession: (patch: Partial<ChargingSession>) => void;
  tickSession: (dtMin: number) => void;
  finishSession: () => HistoryRecord | null;
  clearSession: () => void;
  setSettings: (patch: Partial<Settings>) => void;
  setNotification: (key: keyof Settings['notifications'], value: boolean) => void;
  setProfile: (patch: Partial<Profile>) => void;
  addDemoPayment: () => void;
  removePayment: (id: string) => void;
  setDefaultPayment: (id: string) => void;
  resetDemo: () => void;
}

const initial = () => ({
  onboarded: false,
  vehicles: DEMO_VEHICLES,
  selectedVehicleId: DEMO_VEHICLES[0].id,
  filters: DEFAULT_FILTERS,
  favorites: ['lavrska', 'khreshchatyk'],
  bookings: [] as Booking[],
  session: null as ChargingSession | null,
  history: seedHistory(),
  payments: [
    { id: 'pm-apple', label: 'Apple Pay · Demo', brand: 'applepay', isDefault: true },
    { id: 'pm-visa', label: 'Visa · Demo', brand: 'visa', last4: '4242', isDefault: false },
  ] as PaymentMethod[],
  settings: {
    language: 'uk',
    reduceMotion: false,
    reduceTransparency: false,
    notifications: { bookings: true, charging: true, promos: false, nearby: true },
  } as Settings,
  profile: { name: 'Олександра Коваль', email: 'demo@plugo.app', phone: '+380 00 000 00 00' } as Profile,
});

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...initial(),

      completeOnboarding: () => set({ onboarded: true }),
      selectVehicle: (id) => set({ selectedVehicleId: id }),
      addVehicle: (i) => {
        const c = VEHICLE_CATALOG[i];
        const v: Vehicle = { ...c, id: uid('car'), soc: 0.5, plate: 'DEMO' };
        set((s) => ({ vehicles: [...s.vehicles, v], selectedVehicleId: v.id }));
        return v;
      },
      removeVehicle: (id) =>
        set((s) => {
          const vehicles = s.vehicles.filter((v) => v.id !== id);
          return { vehicles, selectedVehicleId: s.selectedVehicleId === id ? vehicles[0]?.id ?? '' : s.selectedVehicleId };
        }),
      setVehicleSoc: (id, soc) => set((s) => ({ vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, soc } : v)) })),
      setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),
      toggleFavorite: (stationId) => {
        const has = get().favorites.includes(stationId);
        set((s) => ({ favorites: has ? s.favorites.filter((f) => f !== stationId) : [...s.favorites, stationId] }));
        return !has;
      },
      addBooking: (b) => {
        const booking: Booking = {
          ...b,
          id: uid('bk'),
          code: `PL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          createdAt: new Date().toISOString(),
          status: 'upcoming',
        };
        set((s) => ({ bookings: [booking, ...s.bookings] }));
        return booking;
      },
      cancelBooking: (id) => set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)) })),
      startSession: (session) =>
        set((s) => ({
          session,
          bookings: session.bookingId ? s.bookings.map((b) => (b.id === session.bookingId ? { ...b, status: 'active' } : b)) : s.bookings,
        })),
      patchSession: (patch) => set((s) => (s.session ? { session: { ...s.session, ...patch } } : {})),
      tickSession: (dtMin) => set((s) => (s.session && s.session.phase === 'charging' ? { session: step(s.session, dtMin) } : {})),
      finishSession: () => {
        const s = get().session;
        if (!s) return null;
        const station = DEMO_STATIONS.find((x) => x.id === s.stationId);
        const port = station?.ports.find((p) => p.id === s.portId);
        const peak = s.powerLog.reduce((m, [, p]) => Math.max(m, p), 0);
        const rec: HistoryRecord = {
          id: s.id,
          stationId: s.stationId,
          vehicleId: s.vehicleId,
          portLabel: port?.label ?? '—',
          connector: port?.connector ?? 'CCS2',
          startedAt: s.startedAt,
          durationMin: s.simMinutes,
          energyKwh: s.energyKwh,
          costUah: s.costUah,
          tariff: s.tariff,
          avgPowerKw: s.simMinutes > 0 ? (s.energyKwh / s.simMinutes) * 60 : 0,
          peakPowerKw: peak,
          socFrom: s.socStart,
          socTo: s.soc,
        };
        set((st) => ({
          history: st.history.some((h) => h.id === rec.id) ? st.history : [rec, ...st.history],
          vehicles: st.vehicles.map((v) => (v.id === s.vehicleId ? { ...v, soc: s.soc } : v)),
          bookings: s.bookingId ? st.bookings.map((b) => (b.id === s.bookingId ? { ...b, status: 'completed' } : b)) : st.bookings,
        }));
        return rec;
      },
      clearSession: () => set({ session: null }),
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setNotification: (key, value) => set((s) => ({ settings: { ...s.settings, notifications: { ...s.settings.notifications, [key]: value } } })),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      addDemoPayment: () =>
        set((s) => ({
          payments: [
            ...s.payments,
            {
              id: uid('pm'),
              label: 'Mastercard · Demo',
              brand: 'mastercard',
              last4: String(1000 + Math.floor(Math.random() * 8999)),
              isDefault: s.payments.length === 0,
            },
          ],
        })),
      removePayment: (id) =>
        set((s) => {
          const left = s.payments.filter((p) => p.id !== id);
          if (left.length && !left.some((p) => p.isDefault)) left[0] = { ...left[0], isDefault: true };
          return { payments: left };
        }),
      setDefaultPayment: (id) => set((s) => ({ payments: s.payments.map((p) => ({ ...p, isDefault: p.id === id })) })),
      resetDemo: () => set({ ...initial(), onboarded: true }),
    }),
    {
      name: 'plugo-app-v2',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        onboarded: s.onboarded,
        vehicles: s.vehicles,
        selectedVehicleId: s.selectedVehicleId,
        filters: s.filters,
        favorites: s.favorites,
        bookings: s.bookings,
        session: s.session,
        history: s.history,
        payments: s.payments,
        settings: s.settings,
        profile: s.profile,
      }),
    },
  ),
);

// ── тимчасовий стан інтерфейсу (не зберігається) ──────────────────────────────

export type Screen =
  | { name: 'station'; id: string }
  | { name: 'booking'; stationId: string; portId?: string }
  | { name: 'booking-details'; id: string }
  | { name: 'session'; id: string }
  | { name: 'receipt'; id: string }
  | { name: 'scan' }
  | { name: 'garage' }
  | { name: 'personal' }
  | { name: 'payments' }
  | { name: 'favorites' }
  | { name: 'notifications' }
  | { name: 'language' }
  | { name: 'settings' }
  | { name: 'help' };

interface UiState {
  tab: TabId;
  stack: Screen[];
  selectedStationId: string | null;
  view: 'map' | 'list';
  filtersOpen: boolean;
  route: RouteState;
  mapReady: boolean;
  setTab: (t: TabId) => void;
  push: (s: Screen) => void;
  pop: () => void;
  popTo: (n: number) => void;
  resetStack: () => void;
  select: (id: string | null) => void;
  setView: (v: 'map' | 'list') => void;
  setFiltersOpen: (o: boolean) => void;
  setRoute: (r: RouteState) => void;
  setMapReady: () => void;
}

export const useUi = create<UiState>()((set) => ({
  tab: 'map',
  stack: [],
  selectedStationId: null,
  view: 'map',
  filtersOpen: false,
  route: { status: 'idle' },
  mapReady: false,
  setTab: (tab) => set({ tab, stack: [] }),
  push: (s) => set((st) => ({ stack: [...st.stack, s] })),
  pop: () => set((st) => ({ stack: st.stack.slice(0, -1) })),
  popTo: (n) => set((st) => ({ stack: st.stack.slice(0, n) })),
  resetStack: () => set({ stack: [] }),
  select: (id) => set({ selectedStationId: id }),
  setView: (view) => set({ view }),
  setFiltersOpen: (filtersOpen) => set({ filtersOpen }),
  setRoute: (route) => set({ route }),
  setMapReady: () => set({ mapReady: true }),
}));

// ── похідні дані ─────────────────────────────────────────────────────────────

export const useVehicle = () => useApp((s) => s.vehicles.find((v) => v.id === s.selectedVehicleId) ?? s.vehicles[0]);

export function isCompatible(station: ChargingStation, v: Vehicle | undefined) {
  return !v || station.connectors.some((c) => v.connectors.includes(c));
}
