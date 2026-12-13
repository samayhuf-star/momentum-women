const fs = require('fs');
const path = require('path');
const { withEntitlementsPlist, withDangerousMod } = require('@expo/config-plugins');

const KEY = 'com.apple.security.application-groups';

/**
 * Strips com.apple.security.application-groups from every iOS target
 * (main app + OneSignalNotificationServiceExtension). The Apple bundle IDs
 * have no App Group assigned, so signing fails if any target requests one.
 * Register this plugin FIRST in the plugins list, BEFORE onesignal-expo-plugin: Expo mods run in reverse
 * registration order, so the first-listed plugin's mods run last (after onesignal writes its files).
 */
function stripFromNseFiles(iosRoot) {
  if (!fs.existsSync(iosRoot)) return;
  for (const dir of fs.readdirSync(iosRoot)) {
    const full = path.join(iosRoot, dir);
    if (!fs.statSync(full).isDirectory()) continue;
    for (const f of fs.readdirSync(full)) {
      if (!f.endsWith('.entitlements')) continue;
      const p = path.join(full, f);
      const src = fs.readFileSync(p, 'utf8');
      if (!src.includes(KEY)) continue;
      fs.writeFileSync(
        p,
        src.replace(new RegExp(`\\s*<key>${KEY}</key>\\s*<array>[\\s\\S]*?</array>`, 'g'), '')
      );
    }
  }
}

module.exports = function withNoAppGroups(config) {
  config = withEntitlementsPlist(config, (c) => {
    delete c.modResults[KEY];
    return c;
  });
  return withDangerousMod(config, [
    'ios',
    async (c) => {
      stripFromNseFiles(c.modRequest.platformProjectRoot);
      return c;
    },
  ]);
};
