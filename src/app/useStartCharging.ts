import { notify } from '@/components/ui/Toast';
import { stationById } from '@/data/stations';
import { uid } from '@/lib/format';
import { useApp, useUi } from '@/state/store';

/** Починає демо-сесію заряджання: обирає сумісний порт, переводить на вкладку Charge. */
export function useStartCharging() {
  return ({ stationId, portId, bookingId }: { stationId: string; portId?: string; bookingId?: string }) => {
    const app = useApp.getState();
    if (app.session && app.session.phase !== 'completed') {
      notify.warning('Сесія вже триває', 'Завершіть поточне заряджання');
      useUi.getState().setTab('charge');
      return false;
    }
    const station = stationById(stationId);
    const vehicle = app.vehicles.find((v) => v.id === app.selectedVehicleId) ?? app.vehicles[0];
    if (!station || !vehicle) return false;
    if (station.status === 'offline') {
      notify.error('Станція не працює', station.name);
      return false;
    }
    const port =
      station.ports.find((p) => p.id === portId) ??
      station.ports.find((p) => p.status === 'available' && vehicle.connectors.includes(p.connector)) ??
      station.ports.find((p) => vehicle.connectors.includes(p.connector));
    if (!port) {
      notify.error('Немає сумісного порту', `${vehicle.make} ${vehicle.model}: ${vehicle.connectors.join(', ')}`);
      return false;
    }
    const ac = port.connector === 'Type 2';
    app.clearSession();
    app.startSession({
      id: uid('ses'),
      stationId: station.id,
      portId: port.id,
      vehicleId: vehicle.id,
      bookingId,
      phase: 'connect',
      startedAt: new Date().toISOString(),
      simMinutes: 0,
      socStart: vehicle.soc,
      soc: vehicle.soc,
      targetSoc: Math.max(0.8, Math.min(1, Math.ceil((vehicle.soc + 0.1) * 10) / 10)),
      energyKwh: 0,
      powerKw: 0,
      costUah: 0,
      tariff: station.pricePerKwh,
      limitKw: Math.min(port.powerKw, ac ? vehicle.maxAcKw : vehicle.maxDcKw),
      batteryKwh: vehicle.batteryKwh,
      powerLog: [],
    });
    useUi.getState().setTab('charge');
    return true;
  };
}
