// Pure plan for the 3 helpful daily local notifications.
export type ReminderSlot = { id: string; hour: number; minute: number; title: string; body: string };

export const REMINDER_SLOTS: readonly ReminderSlot[] = [
  { id: 'morning', hour: 8, minute: 0, title: 'Your workout is ready', body: "Today's short session takes just a few minutes. Start strong." },
  { id: 'midday', hour: 13, minute: 0, title: 'Posture and water check', body: 'Roll your shoulders back, stand tall and have a glass of water.' },
  { id: 'evening', hour: 19, minute: 30, title: 'Keep your streak alive', body: 'A quick session tonight keeps your streak going. You have got this.' },
];

/** Number of daily notifications scheduled when reminders are on (spec: 2-3 per day). */
export const planReminders = (enabled: boolean): readonly ReminderSlot[] => (enabled ? REMINDER_SLOTS : []);
