import { ChoiceQuestion } from '../../components/onboarding';
import { FOCUS } from '../../lib/onboarding';

export default function Focus() {
  return <ChoiceQuestion route="focus" field="focus" options={FOCUS} multi max={3} title="Which areas do you want to focus on?" body="Choose up to 3." />;
}
