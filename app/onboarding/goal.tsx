import { ChoiceQuestion } from '../../components/onboarding';
import { usePlan } from '../../context/PlanContext';
import { GOALS } from '../../lib/onboarding';

export default function Goal() {
  const { name } = usePlan();
  return (
    <ChoiceQuestion
      route="goal"
      field="goal"
      options={GOALS}
      title={name ? `Nice to meet you, ${name}. What is your main goal?` : 'What is your main goal?'}
      body="We use this to match your programme."
    />
  );
}
