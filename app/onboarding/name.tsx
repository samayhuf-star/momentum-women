import { useState } from 'react';
import { TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { FieldError, QuestionFrame } from '../../components/onboarding';
import { usePlan } from '../../context/PlanContext';
import { nextRoute, stepOf, validateName } from '../../lib/onboarding';
import { color, font } from '../../lib/theme';

export default function Name() {
  const router = useRouter();
  const plan = usePlan();
  const [name, setName] = useState(plan.name);
  const [error, setError] = useState<string | null>(null);

  const next = async () => {
    const problem = validateName(name);
    if (problem) {
      setError(problem);
      return;
    }
    await plan.setAnswers({ name: name.trim() });
    router.push(nextRoute('name') as never);
  };

  return (
    <QuestionFrame step={stepOf('name')} title="What should we call you?" body="Your first name makes your plan feel like yours. It stays on this device." onContinue={next} testID="onboarding-name">
      <TextInput
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError(null);
        }}
        onSubmitEditing={next}
        placeholder="First name"
        placeholderTextColor={color.ring}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="given-name"
        textContentType="givenName"
        maxLength={30}
        returnKeyType="done"
        accessibilityLabel="First name"
        testID="onboarding-name-input"
        style={{
          minHeight: 56,
          borderRadius: 14,
          paddingHorizontal: 16,
          backgroundColor: color.card,
          borderWidth: 1.5,
          borderColor: error ? color.error : color.line,
          fontFamily: font.medium,
          fontSize: 17,
          color: color.text,
        }}
      />
      <FieldError message={error} testID="onboarding-name-error" />
    </QuestionFrame>
  );
}
