import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { children: React.ReactNode };
type State = { error: Error | null };

/** Top-level render guard so a native/module failure shows Retry instead of a blank crash. */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error): void {
    console.log('[womentum] root render failed', error?.message);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <View style={styles.wrap} testID="error-boundary">
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.body}>Womentum hit a startup error. You can retry without reinstalling.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry"
            onPress={this.reset}
            style={styles.button}
            testID="error-boundary-retry"
          >
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#FFF5F8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1A1A1A', textAlign: 'center' },
  body: { marginTop: 8, fontSize: 15, color: '#5C5560', textAlign: 'center', lineHeight: 22 },
  button: {
    marginTop: 20,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#FF6B9D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
