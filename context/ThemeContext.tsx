import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme, View, ActivityIndicator, StyleSheet } from 'react-native';
import { getAppSettings, saveAppSettings } from '../services/storageService';

type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  colors: typeof lightColors;
}

const lightColors = {
  background: '#f5f6fa',
  card: '#ffffff',
  text: '#1a1a2e',
  textSecondary: '#636e72',
  textMuted: '#a0a0a0',
  border: '#e9ecef',
  primary: '#0984e3',
  success: '#00b894',
  warning: '#fdcb6e',
  danger: '#e74c3c',
  inputBg: '#f8f9fa',
};

const darkColors = {
  background: '#121212',
  card: '#1e1e1e',
  text: '#ffffff',
  textSecondary: '#b0b0b0',
  textMuted: '#666666',
  border: '#3d3d3d',
  primary: '#74b9ff',
  success: '#55efc4',
  warning: '#ffeaa7',
  danger: '#ff7675',
  inputBg: '#2d2d2d',
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await getAppSettings();
      if (settings?.darkMode) {
        setThemeModeState(settings.darkMode);
      }
    } catch (e) {
      console.error('Failed to load theme settings:', e);
    } finally {
      setLoaded(true);
    }
  };

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      const settings = await getAppSettings();
      await saveAppSettings({ ...settings, darkMode: mode });
    } catch (e) {
      console.error('Failed to save theme settings:', e);
    }
  };

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemColorScheme === 'dark');

  const colors = isDark ? darkColors : lightColors;

  // Show loading screen instead of null
  if (!loaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0984e3" />
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={{ isDark, themeMode, setThemeMode, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    // Return default values instead of throwing error during initial render
    return {
      isDark: false,
      themeMode: 'system',
      setThemeMode: () => {},
      colors: lightColors,
    };
  }
  return context;
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
});
