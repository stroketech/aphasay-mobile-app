import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button, Avatar, HelperText } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useAuthStore } from '../../stores/useAuthStore';

export function LoginScreen() {
  const theme = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const navigation = useNavigation();
  const { signIn, cancel, isLoading, error } = useAuthStore();
  useFocusEffect(React.useCallback(() => cancel, [cancel]));

  const handleSubmit = () => {
    void signIn(email, password);
    setPassword('');
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Avatar.Icon
            icon="message-text"
            size={64}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            color={theme.colors.onPrimaryContainer}
          />
          <Text variant="headlineLarge" style={styles.title}>
            AphaSay
          </Text>
          <Text
            variant="bodyLarge"
            style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            Sign in with HealStroke
          </Text>
          <Text variant="bodyMedium" style={styles.notice}>
            Sign-in keeps your conversations, recordings and practice separate from HealStroke. Guest history stays visible to anyone using guest mode.
          </Text>
          <Text variant="bodyMedium" style={styles.notice}>
            Your session ends after up to one hour, on restart or if verification fails. Voice features may use separate services.
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            mode="outlined"
            label="Email"
            editable={!isLoading}
            autoComplete="email"
            maxLength={254}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            left={<TextInput.Icon icon="email-outline" />}
          />
          <TextInput
            mode="outlined"
            label="Password"
            editable={!isLoading}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect={false}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={secure}
            left={<TextInput.Icon icon="lock-outline" />}
            right={
              <TextInput.Icon
                accessibilityLabel={secure ? 'Show password' : 'Hide password'}
                icon={secure ? 'eye-off-outline' : 'eye-outline'}
                onPress={() => setSecure((s) => !s)}
              />
            }
          />

          {!!error && (
            <HelperText type="error" accessibilityRole="alert" visible>
              {error}
            </HelperText>
          )}

          <Button
            mode="contained"
            icon="login"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={isLoading || !email.trim() || !password}
            style={{ marginTop: Spacing.md }}
            contentStyle={{ minHeight: 52 }}
          >
            Sign in
          </Button>

          <Button mode="text" onPress={() => { cancel(); navigation.goBack(); }} contentStyle={{ minHeight: 48 }}>
            Continue as guest
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: { marginTop: Spacing.md },
  notice: { marginTop: Spacing.md, lineHeight: 21 },
  subtitle: { marginTop: Spacing.xs },
  form: {
    width: '100%',
    gap: Spacing.sm,
  },
});
