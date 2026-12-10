import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChoiceRow, FieldError, QuestionFrame } from '../../components/onboarding';
import { usePlan } from '../../context/PlanContext';
import { setPushConsent, setReminderTags } from '../../lib/onesignal';
import { formatTime, nextRoute, REMINDER_OFF, REMINDER_TIMES, stepOf, validateReminder } from '../../lib/onboarding';

/** Reminder time as a tap list (no typing). Choosing a time is the push consent; "No reminders" keeps OneSignal off. */
export default function Reminders() {
  const router = useRouter();
  const plan = usePlan();
  const [choice, setChoice] = useState<string | null>(plan.remindersAsked ? (plan.reminders && plan.reminderTime ? plan.reminderTime : REMINDER_OFF) : null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = (v: string) => {
    setChoice(v);
    setError(null);
  };

  const next = async () => {
    if (busy) return;
    const problem = validateReminder(choice);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    const on = choice !== REMINDER_OFF;
    await plan.setAnswers({ reminders: on, reminderTime: on ? choice : null, remindersAsked: true });
    await setPushConsent(on);
    setReminderTags(on ? choice : null, plan.days);
    setBusy(false);
    router.push(nextRoute('reminders') as never);
  };

  const days = plan.days ? `${plan.days} training days` : 'training days';
  return (
    <QuestionFrame
      step={stepOf('reminders')}
      title={plan.name ? `${plan.name}, when should we remind you?` : 'When should we remind you?'}
      body={`A gentle nudge on your ${days}. You can change this any time in Profile.`}
      onContinue={next}
      busy={busy}
      testID="onboarding-reminders"
    >
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {REMINDER_TIMES.map((t) => (
          <ChoiceRow key={t} label={formatTime(t)} on={choice === t} error={!!error} onPress={() => pick(t)} testID={`reminder-${t}`} />
        ))}
        <ChoiceRow label="No reminders" on={choice === REMINDER_OFF} error={!!error} onPress={() => pick(REMINDER_OFF)} testID="reminder-off" />
      </View>
      <FieldError message={error} testID="onboarding-reminders-error" />
    </QuestionFrame>
  );
}
