import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChoiceRow, FieldError, QuestionFrame, QuestionSection } from '../../components/onboarding';
import { usePlan } from '../../context/PlanContext';
import { DAYS, MINUTES, MINUTES_LABEL, nextRoute, stepOf, validateChoice } from '../../lib/onboarding';

/** Workout length and days a week: two questions on one screen, each with its own error. */
export default function Schedule() {
  const router = useRouter();
  const plan = usePlan();
  const [minutes, setMinutes] = useState<string | null>(plan.minutes);
  const [days, setDays] = useState<number | null>(plan.days);
  const [minutesError, setMinutesError] = useState<string | null>(null);
  const [daysError, setDaysError] = useState<string | null>(null);

  const next = async () => {
    const m = validateChoice(minutes, MINUTES);
    const d = validateChoice(days, DAYS);
    setMinutesError(m);
    setDaysError(d);
    if (m || d) return;
    await plan.setAnswers({ minutes, days });
    router.push(nextRoute('schedule') as never);
  };

  return (
    <QuestionFrame step={stepOf('schedule')} title="How long, how often?" body="Pick what fits a normal week. Consistency beats intensity." onContinue={next} testID="onboarding-schedule">
      <QuestionSection title="Workout length" hint="select 1" />
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {MINUTES.map((m) => (
          <ChoiceRow key={m} label={MINUTES_LABEL[m]} on={minutes === m} error={!!minutesError} onPress={() => { setMinutes(m); setMinutesError(null); }} testID={`minutes-${m}`} />
        ))}
      </View>
      <FieldError message={minutesError} testID="onboarding-minutes-error" />
      <View style={{ height: 12 }} />
      <QuestionSection title="Days a week" hint="select 1" />
      <View style={{ gap: 10 }} accessibilityRole="radiogroup">
        {DAYS.map((d) => (
          <ChoiceRow key={d} label={`${d} days`} on={days === d} error={!!daysError} onPress={() => { setDays(d); setDaysError(null); }} testID={`days-${d}`} />
        ))}
      </View>
      <FieldError message={daysError} testID="onboarding-days-error" />
    </QuestionFrame>
  );
}
