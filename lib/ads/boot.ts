import { loadAdRemoteConfig } from './remoteConfig';
import { initAds } from './init';
import { setAdContext } from './fullscreen';
import { loadAdSessionState } from './session';

let booted = false;

/**
 * Starts the ad stack (Remote Config -> UMP consent -> ATT -> Mobile Ads init) once the user
 * is past onboarding. Never called during onboarding, so no ATT/UMP prompt or ad request
 * happens before the post-onboarding paywall has been dealt with.
 */
export async function bootAds(): Promise<void> {
  if (booted) return;
  booted = true;
  await loadAdSessionState();
  loadAdRemoteConfig();
  setAdContext({ onboarding: false });
  initAds();
}
