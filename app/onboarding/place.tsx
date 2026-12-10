import { ChoiceQuestion } from '../../components/onboarding';
import { PLACES } from '../../lib/onboarding';

export default function Place() {
  return <ChoiceQuestion route="place" field="place" options={PLACES} title="Where will you train?" body="No equipment? We will put bodyweight programmes first." />;
}
