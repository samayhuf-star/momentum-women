import { ChoiceQuestion } from '../../components/onboarding';
import { LEVELS } from '../../lib/onboarding';

export default function Level() {
  return <ChoiceQuestion route="level" field="level" options={LEVELS} title="How experienced are you?" body="Be honest. Every programme can be scaled to you." />;
}
