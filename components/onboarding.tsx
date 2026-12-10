import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Body, Heading, IconButton, PrimaryButton, Tick } from './ui';
import { usePlan } from '../context/PlanContext';
import { nextRoute, ONBOARDING_SCREENS, stepOf, validateChoice, validateMulti, type OnboardingRoute } from '../lib/onboarding';
import { color, font } from '../lib/theme';

/** Thin segmented bar: one segment per onboarding screen before the paywall. */
export function OnboardingProgress({ step }: { step: number }) {
  return (
    <View accessibilityLabel={`Step ${step} of ${ONBOARDING_SCREENS}`} style={{ flexDirection: 'row', gap: 4, alignSelf: 'stretch' }}>
      {Array.from({ length: ONBOARDING_SCREENS }).map((_, n) => (
        <View key={n} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: n < step ? color.accent : color.line }} />
      ))}
    </View>
  );
}

/** Red message under a field. Read out by screen readers when it appears. */
export function FieldError({ message, testID }: { message: string | null; testID?: string }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" testID={testID} style={{ fontFamily: font.semi, fontSize: 14, color: color.error, marginTop: 8 }}>
      {message}
    </Text>
  );
}

/** One tappable answer, styled like the filter rows. Turns red when the question has an error. */
export function ChoiceRow({ label, on, onPress, testID, multi, error }: { label: string; on: boolean; onPress: () => void; testID: string; multi?: boolean; error?: boolean }) {
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: on } : { selected: on }}
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        borderRadius: 14,
        paddingHorizontal: 16,
        backgroundColor: on ? color.raised : color.card,
        borderWidth: 1.5,
        borderColor: error ? color.error : on ? color.accent : 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ flex: 1, fontFamily: font.medium, fontSize: 16, color: color.text }}>{label}</Text>
      <Tick on={on} />
    </Pressable>
  );
}

/** Section title inside a question screen, as on the filter screen. */
export function QuestionSection({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingTop: 8 }}>
      <Text style={{ fontFamily: font.semi, fontSize: 17, color: color.text }}>{title}</Text>
      {hint ? <Text style={{ fontFamily: font.body, fontSize: 12, color: color.muted }}>{hint}</Text> : null}
    </View>
  );
}

type FrameProps = {
  step: number;
  title: string;
  body?: string;
  children: React.ReactNode;
  onContinue: () => void;
  continueLabel?: string;
  busy?: boolean;
  testID: string;
};

/** Layout for every question screen: back, progress, title, answers, then a Continue button that is never disabled. */
export function QuestionFrame({ step, title, body, children, onContinue, continueLabel = 'Continue', busy, testID }: FrameProps) {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 4 }}>
        <IconButton name="chevron-back" label="Back" bg="transparent" onPress={() => router.back()} testID={`${testID}-back`} />
        <View style={{ flex: 1 }}>
          <OnboardingProgress step={step} />
        </View>
        <View style={{ width: 8 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24, gap: 10 }}>
        <Heading size={28} upper={false}>{title}</Heading>
        {body ? <Body size={15}>{body}</Body> : null}
        <View style={{ height: 8 }} />
        {children}
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingBottom: 12, paddingTop: 8 }}>
        <PrimaryButton label={continueLabel} onPress={onContinue} testID={`${testID}-continue`} style={busy ? { opacity: 0.85 } : undefined} />
      </View>
    </SafeAreaView>
  );
}

type ChoiceField = 'goal' | 'level' | 'place' | 'focus';

/** A question answered by tapping one option (or several, with `multi`). Saves to the plan, then moves on. */
export function ChoiceQuestion({
  route,
  field,
  options,
  title,
  body,
  multi,
  max,
}: {
  route: OnboardingRoute;
  field: ChoiceField;
  options: readonly string[];
  title: string;
  body?: string;
  multi?: boolean;
  max?: number;
}) {
  const router = useRouter();
  const plan = usePlan();
  const saved = plan[field];
  const [picked, setPicked] = useState<string[]>(Array.isArray(saved) ? saved : saved ? [saved] : []);
  const [error, setError] = useState<string | null>(null);

  const toggle = (opt: string) => {
    setError(null);
    setPicked((cur) => {
      if (!multi) return [opt];
      if (cur.includes(opt)) return cur.filter((o) => o !== opt);
      return max && cur.length >= max ? cur : [...cur, opt];
    });
  };

  const next = async () => {
    const problem = multi ? validateMulti(picked, options) : validateChoice(picked[0], options);
    if (problem) {
      setError(problem);
      return;
    }
    await plan.setAnswers(multi ? { [field]: picked } : { [field]: picked[0] });
    router.push(nextRoute(route) as never);
  };

  return (
    <QuestionFrame step={stepOf(route)} title={title} body={body} onContinue={next} testID={`onboarding-${route}`}>
      <View style={{ gap: 10 }} accessibilityRole={multi ? undefined : 'radiogroup'}>
        {options.map((opt) => (
          <ChoiceRow key={opt} label={opt} on={picked.includes(opt)} multi={multi} error={!!error} onPress={() => toggle(opt)} testID={`${route}-${opt}`} />
        ))}
      </View>
      <FieldError message={error} testID={`onboarding-${route}-error`} />
    </QuestionFrame>
  );
}
