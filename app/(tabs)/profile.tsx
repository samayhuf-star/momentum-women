import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Switch, Alert, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { usePro } from '../../context/ProContext';
import { useRouter } from 'expo-router';
import { manageSubscription, restore } from '../../lib/purchases';
import { remindersEnabled, setRemindersEnabled } from '../../lib/notifications';
import { APPLE_EULA_URL, PRIVACY_URL, TERMS_URL } from '../../lib/pro';

const TAB_EDGES = ['top', 'left', 'right'] as const;

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { isPro } = usePro();
  const router = useRouter();
  const [reminders, setReminders] = useState(false);
  useEffect(() => {
    void remindersEnabled().then(setReminders);
  }, []);
  const toggleReminders = async (on: boolean) => {
    const result = await setRemindersEnabled(on);
    setReminders(result);
    if (on && !result) {
      Alert.alert('Notifications are off', 'Allow notifications for Womentum in iOS Settings to get reminders.');
    }
  };
  const onRestore = async () => {
    const ok = await restore();
    Alert.alert(ok ? 'Restored' : 'No purchase found', ok ? 'Your Womentum Pro purchase is active.' : 'No Womentum Pro purchase was found for this Apple ID.');
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.safe} edges={TAB_EDGES}>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.card}>
        <Text style={styles.name}>{user?.name || 'Guest'}</Text>
        <Text style={styles.badge}>Guest mode</Text>
        <Text style={styles.email}>Progress is saved on this device. There is no account sign-in.</Text>
      </View>

      <Pressable accessibilityRole="button" style={styles.proButton} onPress={() => (isPro ? undefined : router.push({ pathname: '/paywall', params: { from: 'settings' } }))} disabled={isPro} testID="open-paywall">
        <Text style={styles.proText}>{isPro ? 'Womentum Pro is active' : 'Unlock Womentum Pro'}</Text>
      </Pressable>

      {isPro ? (
        <Pressable accessibilityRole="button" style={styles.manageButton} onPress={() => router.push({ pathname: '/paywall', params: { from: 'settings' } })} testID="upgrade-plan">
          <Text style={styles.manageText}>Change plan or get Lifetime</Text>
        </Pressable>
      ) : null}

      {isPro ? (
        <Pressable accessibilityRole="button" style={styles.manageButton} onPress={manageSubscription} testID="manage-subscription">
          <Text style={styles.manageText}>Manage Subscription</Text>
        </Pressable>
      ) : null}

      <Pressable accessibilityRole="button" style={styles.manageButton} onPress={onRestore} testID="restore-purchases">
        <Text style={styles.manageText}>Restore Purchases</Text>
      </Pressable>

      <View style={styles.reminderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.manageText}>Daily reminders</Text>
          <Text style={styles.email}>Up to 3 helpful nudges a day. Turn off anytime.</Text>
        </View>
        <Switch value={reminders} onValueChange={toggleReminders} trackColor={{ true: '#FF6B9D' }} testID="reminders-switch" accessibilityLabel="Daily reminders" />
      </View>

      <Pressable accessibilityRole="button" style={styles.creditsButton} onPress={() => router.push('/credits')} testID="open-credits">
        <Text style={styles.creditsText}>About and Credits</Text>
      </Pressable>

      {/* Guideline 3.1.2: Terms of Use (EULA) and Privacy Policy reachable from Settings/Profile. */}
      <View style={styles.legalLinks} testID="profile-legal-links">
        <Text accessibilityRole="link" style={styles.legalLink} onPress={() => Linking.openURL(TERMS_URL)}>Terms of Use</Text>
        <Text style={styles.legalSep}> · </Text>
        <Text accessibilityRole="link" style={styles.legalLink} onPress={() => Linking.openURL(APPLE_EULA_URL)}>Apple EULA</Text>
        <Text style={styles.legalSep}> · </Text>
        <Text accessibilityRole="link" style={styles.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)}>Privacy Policy</Text>
      </View>

      <Pressable accessibilityRole="button" style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF5F8' },
  container: { flex: 1, backgroundColor: '#FFF5F8' },
  content: { padding: 24, paddingTop: 16, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 24 },
  name: { fontSize: 22, fontWeight: '700', color: '#1A1A1A' },
  badge: { marginTop: 8, color: '#FF6B9D', fontWeight: '600', fontSize: 14 },
  email: { marginTop: 6, color: '#888', fontSize: 14, lineHeight: 20 },
  proButton: { backgroundColor: '#1A1A1A', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 12, minHeight: 44 },
  proText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  manageButton: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12, minHeight: 44, borderWidth: 2, borderColor: '#FF6B9D' },
  manageText: { color: '#1A1A1A', fontWeight: '700', fontSize: 16 },
  reminderRow: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  creditsButton: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#eee' },
  creditsText: { color: '#1A1A1A', fontWeight: '700', fontSize: 16 },
  logoutButton: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: '#FF6B9D' },
  logoutText: { color: '#FF6B9D', fontWeight: '700', fontSize: 16 },
  legalLinks: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 },
  legalLink: { color: '#C43B6E', fontSize: 14, fontWeight: '600', paddingVertical: 8 },
  legalSep: { color: '#888', fontSize: 14, paddingVertical: 8 },
});
