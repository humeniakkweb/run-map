import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { GlassFilters } from '@/components/ui/LiquidGlass';
import { GlassTabBar } from '@/components/ui/GlassTabBar';
import { AppToaster } from '@/components/ui/Toast';
import { SIM_SPEED } from '@/sim/charging';
import { useApp, useUi, type Screen } from '@/state/store';
import { MapLayer } from './MapLayer';
import { ActivityScreen } from '@/screens/ActivityScreen';
import { BookingDetails, BookingsScreen } from '@/screens/BookingsScreen';
import { BookingFlow } from '@/screens/BookingFlow';
import { ChargeScreen } from '@/screens/ChargeScreen';
import { MapScreen } from '@/screens/MapScreen';
import { Onboarding, Splash } from '@/screens/Onboarding';
import { FavoritesScreen, GarageScreen, HelpScreen, LanguageScreen, NotificationsScreen, PaymentsScreen, PersonalScreen, ProfileScreen, SettingsScreen } from '@/screens/ProfileScreens';
import { ReceiptScreen } from '@/screens/ReceiptScreen';
import { ScanScreen } from '@/screens/ScanScreen';
import { StationDetails } from '@/screens/StationDetails';

/** Тік симуляції заряджання: працює на будь-якій вкладці, наздоганяє час після паузи сторінки. */
function useChargingTicker() {
  const phase = useApp((s) => s.session?.phase);
  const last = useRef(performance.now());
  useEffect(() => {
    if (phase !== 'charging') return;
    last.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dtSec = Math.min(600, (now - last.current) / 1000);
      last.current = now;
      useApp.getState().tickSession((dtSec * SIM_SPEED) / 60);
    }, 500);
    return () => window.clearInterval(id);
  }, [phase]);
}

function renderScreen(s: Screen) {
  switch (s.name) {
    case 'station':
      return <StationDetails id={s.id} />;
    case 'booking':
      return <BookingFlow stationId={s.stationId} portId={s.portId} />;
    case 'booking-details':
      return <BookingDetails id={s.id} />;
    case 'session':
      return <ReceiptScreen id={s.id} title="Деталі сесії" />;
    case 'receipt':
      return <ReceiptScreen id={s.id} />;
    case 'scan':
      return <ScanScreen />;
    case 'garage':
      return <GarageScreen />;
    case 'personal':
      return <PersonalScreen />;
    case 'payments':
      return <PaymentsScreen />;
    case 'favorites':
      return <FavoritesScreen />;
    case 'notifications':
      return <NotificationsScreen />;
    case 'language':
      return <LanguageScreen />;
    case 'settings':
      return <SettingsScreen />;
    case 'help':
      return <HelpScreen />;
  }
}

export function App() {
  const onboarded = useApp((s) => s.onboarded);
  const settings = useApp((s) => s.settings);
  const charging = useApp((s) => s.session?.phase === 'charging');
  const { tab, setTab, stack, filtersOpen } = useUi();
  const [splash, setSplash] = useState(true);
  useChargingTicker();

  useEffect(() => {
    const t = window.setTimeout(() => setSplash(false), 1700);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.classList.toggle('reduce-transparency', settings.reduceTransparency);
    root.lang = settings.language === 'uk' ? 'uk' : 'en';
  }, [settings.reduceMotion, settings.reduceTransparency, settings.language]);

  const top = stack[stack.length - 1];

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <GlassFilters />
      <div className="relative h-full w-full overflow-hidden bg-bg">
        <MapLayer />

        {/* вкладки */}
        {tab === 'map' && <MapScreen />}
        <AnimatePresence mode="wait">
          {tab !== 'map' && (
            <motion.main key={tab} className="absolute inset-0 z-20 bg-bg" initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.985 }} transition={{ duration: 0.22 }}>
              <div className="mx-auto h-full max-w-[640px]">
                {tab === 'bookings' && <BookingsScreen />}
                {tab === 'charge' && <ChargeScreen />}
                {tab === 'activity' && <ActivityScreen />}
                {tab === 'profile' && <ProfileScreen />}
              </div>
            </motion.main>
          )}
        </AnimatePresence>

        {/* екрани над вкладками (деталі, сценарії) */}
        <AnimatePresence>
          {top && (
            <motion.div
              key={`${stack.length}-${top.name}`}
              className="absolute inset-0 z-[60] bg-bg"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 38 }}
            >
              <div className="relative mx-auto h-full max-w-[640px]">{renderScreen(top)}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {!top && !filtersOpen && <GlassTabBar tab={tab} onTab={setTab} charging={charging} />}

        <AnimatePresence>
          {splash && <Splash key="splash" />}
          {!splash && !onboarded && <Onboarding key="onboarding" />}
        </AnimatePresence>
        <AppToaster />
      </div>
    </MotionConfig>
  );
}
