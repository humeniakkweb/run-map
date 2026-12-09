import type { MapEngine } from './MapEngine';

/** Єдиний екземпляр карти для всього застосунку (карта живе під усіма екранами). */
export const mapRef: { current: MapEngine | null } = { current: null };
