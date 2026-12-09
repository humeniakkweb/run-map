import { useState } from 'react';
import { Bell, Car, CircleHelp, CreditCard, Globe, Heart, Mail, Phone, Plus, RotateCcw, Settings as SettingsIcon, Trash2, User } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion';
import Checkbox from '@/components/liquid-glass/controls/Checkbox';
import RangeSlider from '@/components/liquid-glass/controls/RangeSlider';
import Switch from '@/components/liquid-glass/controls/Switch';
import { GlassConfirm, GlassModal } from '@/components/ui/GlassModal';
import { notify } from '@/components/ui/Toast';
import { StationCard, VehicleCard } from '@/components/ui/cards';
import { DemoBadge, EmptyState, ListRow, PrimaryButton, ScreenHeader, Section, TabTitle } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { VEHICLE_CATALOG, vehicleName } from '@/data/vehicles';
import { useT } from '@/lib/i18n';
import { useApp, useUi, useVehicle } from '@/state/store';

const MINT = '#00F5B5';

export function ProfileScreen() {
  const t = useT();
  const profile = useApp((s) => s.profile);
  const vehicles = useApp((s) => s.vehicles);
  const payments = useApp((s) => s.payments);
  const favorites = useApp((s) => s.favorites);
  const lang = useApp((s) => s.settings.language);
  const vehicle = useVehicle();
  const push = useUi((s) => s.push);
  const initials = profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('');

  return (
    <div className="scroll-y h-full bg-bg pb-[calc(var(--tabbar-h)+48px+var(--safe-b))]">
      <TabTitle title={t('profile')} />
      <div className="mx-4 mb-5 flex items-center gap-4 rounded-[26px] border border-white/[0.06] bg-[radial-gradient(120%_120%_at_0%_0%,rgba(0,245,181,0.12),transparent_55%),#111313] p-4">
        <div className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-mint/60 bg-black text-[22px] font-extrabold text-mint">{initials}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[19px] font-extrabold text-ink">{profile.name}</div>
          <div className="truncate text-[13px] text-muted">{profile.email}</div>
          <div className="mt-1.5 flex items-center gap-2 text-[12px] text-muted">
            <DemoBadge /> {vehicleName(vehicle)}
          </div>
        </div>
      </div>
      <Section title={t('account')}>
        <ListRow icon={User} title={t('personal')} detail={profile.phone} onClick={() => push({ name: 'personal' })} />
        <ListRow icon={Car} title={t('garage')} detail={`${vehicles.length} авто · обрано ${vehicle.model}`} onClick={() => push({ name: 'garage' })} />
        <ListRow icon={CreditCard} title={t('payments')} detail={`${payments.length} · Demo`} onClick={() => push({ name: 'payments' })} />
        <ListRow icon={Heart} title={t('favorites')} detail={`${favorites.length} станцій`} onClick={() => push({ name: 'favorites' })} />
      </Section>
      <Section title={t('app')}>
        <ListRow icon={Bell} title={t('notifications')} onClick={() => push({ name: 'notifications' })} />
        <ListRow icon={Globe} title={t('language')} detail={lang === 'uk' ? 'Українська' : 'English'} onClick={() => push({ name: 'language' })} />
        <ListRow icon={SettingsIcon} title={t('settings')} onClick={() => push({ name: 'settings' })} />
      </Section>
      <Section title={t('support')}>
        <ListRow icon={CircleHelp} title={t('help')} onClick={() => push({ name: 'help' })} />
      </Section>
      <p className="px-6 text-center text-[11.5px] leading-relaxed text-faint">PLUGO · прототип Stage 02. Усі бронювання, платежі й показники — демонстраційні.</p>
    </div>
  );
}

export function GarageScreen() {
  const vehicles = useApp((s) => s.vehicles);
  const selected = useApp((s) => s.selectedVehicleId);
  const { selectVehicle, addVehicle, removeVehicle, setVehicleSoc } = useApp();
  const pop = useUi((s) => s.pop);
  const [adding, setAdding] = useState(false);
  const current = vehicles.find((v) => v.id === selected);

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Мій гараж" subtitle="Обране авто впливає на сумісні станції" onBack={pop} right={<GlassButton size="md" className="w-10 !px-0" aria-label="Додати автомобіль" onClick={() => setAdding(true)} icon={<Plus />} iconPosition="start" />} />
      <div className="scroll-y min-h-0 flex-1 space-y-3 px-4 pb-10">
        {vehicles.map((v) => (
          <div key={v.id}>
            <VehicleCard vehicle={v} selected={v.id === selected} onSelect={() => { selectVehicle(v.id); notify.info('Автомобіль обрано', `${vehicleName(v)} · фільтр сумісності оновлено`); }} />
            {!v.builtIn && (
              <button type="button" onClick={() => removeVehicle(v.id)} className="mt-1.5 ml-2 inline-flex items-center gap-1 text-[12px] font-semibold text-error">
                <Trash2 size={13} /> Прибрати
              </button>
            )}
          </div>
        ))}
        {current && (
          <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4">
            <RangeSlider label={`Демо-рівень заряду · ${current.model}`} value={Math.round(current.soc * 100)} min={5} max={100} onChange={(v) => setVehicleSoc(current.id, v / 100)} color={MINT} theme="dark" size="sm" />
          </div>
        )}
      </div>
      <GlassModal open={adding} onOpenChange={setAdding} title="Додати автомобіль" description="Демо-каталог: характеристики приблизні">
        <div className="space-y-2">
          {VEHICLE_CATALOG.map((c, i) => (
            <button
              key={c.model}
              type="button"
              onClick={() => {
                const v = addVehicle(i);
                setAdding(false);
                notify.success('Автомобіль додано', `${vehicleName(v)} · ${v.connectors.join(', ')}`);
              }}
              className="flex w-full items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 text-left"
            >
              <span>
                <span className="block text-[15px] font-bold">{vehicleName(c)}</span>
                <span className="block text-[12px] opacity-70">{c.trim} · {c.connectors.join(', ')}</span>
              </span>
              <Plus size={18} />
            </button>
          ))}
        </div>
      </GlassModal>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', icon: Icon }: { label: string; value: string; onChange: (v: string) => void; type?: string; icon: typeof Mail }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-semibold text-muted">{label}</span>
      <span className="flex h-12 items-center gap-2 rounded-2xl border border-white/[0.08] bg-surface px-3.5 focus-within:border-mint/60">
        <Icon size={17} className="text-faint" />
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none" />
      </span>
    </label>
  );
}

export function PersonalScreen() {
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  const pop = useUi((s) => s.pop);
  const [draft, setDraft] = useState(profile);
  const valid = draft.name.trim().length > 1 && /.+@.+\..+/.test(draft.email);
  const save = () => {
    if (!valid) return;
    setProfile(draft);
    notify.success('Збережено');
    pop();
  };
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Персональні дані" subtitle="Демо-профіль, зберігається лише на цьому пристрої" onBack={pop} />
      <form
        className="scroll-y min-h-0 flex-1 space-y-4 px-5 pb-10"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Ім’я" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} icon={User} />
        <Field label="Email" type="email" value={draft.email} onChange={(email) => setDraft({ ...draft, email })} icon={Mail} />
        <Field label="Телефон" type="tel" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} icon={Phone} />
        {!valid && <p className="text-[12.5px] text-warning">Вкажіть ім’я та коректний email.</p>}
        <PrimaryButton className="w-full" disabled={!valid} onClick={save}>
          Зберегти
        </PrimaryButton>
      </form>
    </div>
  );
}

export function PaymentsScreen() {
  const { payments, addDemoPayment, removePayment, setDefaultPayment } = useApp();
  const pop = useUi((s) => s.pop);
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Способи оплати" subtitle="Лише демо — реквізити не збираються" onBack={pop} />
      <div className="scroll-y min-h-0 flex-1 pb-10">
        {payments.length === 0 ? (
          <EmptyState icon={CreditCard} title="Немає способів оплати" text="Додайте демо-картку, щоб завершувати демо-бронювання." />
        ) : (
          <Section title="Ваші методи">
            {payments.map((p) => (
              <ListRow
                key={p.id}
                icon={CreditCard}
                title={p.label}
                detail={`${p.last4 ? `•••• ${p.last4}` : 'Гаманець пристрою'}${p.isDefault ? ' · за замовчуванням' : ''}`}
                trailing={
                  <span className="flex items-center gap-1">
                    {!p.isDefault && (
                      <button type="button" className="rounded-full px-2.5 py-1 text-[12px] font-bold text-mint" onClick={() => setDefaultPayment(p.id)}>
                        Основна
                      </button>
                    )}
                    <button type="button" aria-label={`Видалити ${p.label}`} className="grid size-9 place-items-center rounded-full text-error" onClick={() => removePayment(p.id)}>
                      <Trash2 size={16} />
                    </button>
                  </span>
                }
              />
            ))}
          </Section>
        )}
        <div className="px-5">
          <PrimaryButton className="w-full" icon={<Plus />} onClick={() => { addDemoPayment(); notify.success('Додано демо-картку', 'Справжні дані картки не потрібні'); }}>
            Додати демо-картку
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export function FavoritesScreen() {
  const favorites = useApp((s) => s.favorites);
  const { pop, setTab, select, setView } = useUi();
  const list = favorites.map(stationById).filter((s): s is NonNullable<typeof s> => !!s);
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Улюблені станції" onBack={pop} />
      <div className="scroll-y min-h-0 flex-1 space-y-2.5 px-4 pb-10">
        {list.length === 0 ? (
          <EmptyState icon={Heart} title="Поки порожньо" text="Додавайте станції в улюблені сердечком у картці станції." />
        ) : (
          list.map((s) => <StationCard key={s.id} station={s} compact onClick={() => { setTab('map'); setView('map'); select(s.id); }} />)
        )}
      </div>
    </div>
  );
}

export function NotificationsScreen() {
  const n = useApp((s) => s.settings.notifications);
  const set = useApp((s) => s.setNotification);
  const pop = useUi((s) => s.pop);
  const rows: [keyof typeof n, string, string][] = [
    ['bookings', 'Бронювання', 'Нагадування за 15 хв до початку'],
    ['charging', 'Заряджання', 'Завершення й досягнення цілі'],
    ['nearby', 'Вільні станції поруч', 'Коли звільняється порт поблизу'],
    ['promos', 'Пропозиції', 'Знижки та нові станції'],
  ];
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Сповіщення" subtitle="У прототипі — лише внутрішні повідомлення" onBack={pop} />
      <div className="scroll-y min-h-0 flex-1 px-5 pb-10">
        <div className="space-y-5 rounded-[22px] border border-white/[0.06] bg-surface p-5">
          {rows.map(([k, label, desc]) => (
            <Switch key={k} checked={n[k]} onChange={(v) => set(k, v)} label={label} description={desc} color={MINT} theme="dark" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LanguageScreen() {
  const lang = useApp((s) => s.settings.language);
  const setSettings = useApp((s) => s.setSettings);
  const pop = useUi((s) => s.pop);
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Мова · Language" onBack={pop} />
      <div className="px-5">
        <div className="space-y-4 rounded-[22px] border border-white/[0.06] bg-surface p-5">
          <Checkbox shape="circle" checked={lang === 'uk'} onChange={() => setSettings({ language: 'uk' })} label="Українська" color={MINT} theme="dark" />
          <Checkbox shape="circle" checked={lang === 'en'} onChange={() => setSettings({ language: 'en' })} label="English" description="Navigation and section titles (beta)" color={MINT} theme="dark" />
        </div>
      </div>
    </div>
  );
}

export function SettingsScreen() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const resetDemo = useApp((s) => s.resetDemo);
  const { pop, resetStack, setTab } = useUi();
  const [ask, setAsk] = useState(false);
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Налаштування" onBack={pop} />
      <div className="scroll-y min-h-0 flex-1 px-5 pb-10">
        <h2 className="mb-2 px-1 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Доступність</h2>
        <div className="space-y-5 rounded-[22px] border border-white/[0.06] bg-surface p-5">
          <Switch checked={settings.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} label="Менше руху" description="Без анімацій переходів і кінорежиму" color={MINT} theme="dark" />
          <Switch checked={settings.reduceTransparency} onChange={(v) => setSettings({ reduceTransparency: v })} label="Менше прозорості" description="Щільні панелі замість скла" color={MINT} theme="dark" />
        </div>
        <h2 className="mt-6 mb-2 px-1 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Дані</h2>
        <div className="overflow-hidden rounded-[22px] border border-white/[0.06] bg-surface">
          <ListRow icon={RotateCcw} title="Скинути демо-дані" detail="Бронювання, історія, гараж, налаштування" danger onClick={() => setAsk(true)} />
        </div>
      </div>
      <GlassConfirm
        open={ask}
        onOpenChange={setAsk}
        title="Скинути демо-дані?"
        description="Усі ваші демо-бронювання, сесії та зміни буде видалено з цього пристрою."
        confirmLabel="Скинути дані"
        onConfirm={() => {
          resetDemo();
          resetStack();
          setTab('map');
          notify.success('Демо-дані скинуто');
        }}
      />
    </div>
  );
}

const FAQ: [string, string][] = [
  ['Чи справжні ці станції?', 'Ні. Це демонстраційні станції на реальних вулицях Києва. Тарифи, порти й статуси вигадані.'],
  ['Чи списуються кошти?', 'Ні. Бронювання та оплата в прототипі демонстраційні: реквізити не збираються, платежі не проводяться.'],
  ['Як рахується вартість?', 'Енергія (кВт·год) × тариф станції. Під час симуляції 1 секунда = 1 хвилина заряджання.'],
  ['Як працюють маршрути?', 'Маршрути будуються реальними автомобільними дорогами через відкритий сервіс OSRM. Якщо він недоступний, ми не малюємо пряму лінію.'],
];

export function HelpScreen() {
  const pop = useUi((s) => s.pop);
  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Допомога та підтримка" onBack={pop} />
      <div className="scroll-y min-h-0 flex-1 px-4 pb-10">
        <div className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_20%_0%,rgba(0,245,181,0.22),transparent_60%),radial-gradient(90%_80%_at_100%_100%,rgba(196,255,235,0.12),transparent_60%),#0c0f0f] p-3">
          <GlassAccordion variant="tiles">
            {FAQ.map(([q, a]) => (
              <GlassAccordionItem key={q} value={q}>
                <GlassAccordionTrigger>{q}</GlassAccordionTrigger>
                <GlassAccordionContent>{a}</GlassAccordionContent>
              </GlassAccordionItem>
            ))}
          </GlassAccordion>
        </div>
        <Section title="Зв’язатися" className="mx-0 mt-5">
          <ListRow icon={Mail} title="support@plugo.demo" detail="Демо-адреса · відповідь не надходить" />
          <ListRow icon={Phone} title="0 800 000 000" detail="Демо-номер" />
        </Section>
      </div>
    </div>
  );
}
