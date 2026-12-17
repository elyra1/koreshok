import { Platform } from 'react-native';

export const colors = {
  paper: '#F4F1E8',
  paper2: '#EAE5D8',
  surface: '#FFFDF7',
  ink: '#161A16',
  muted: '#6F7369',
  line: '#DED8CA',
  forest: '#173F35',
  lime: '#D8F36A',
  coral: '#E4654A',
  warmText: '#7C4936',
};

export const fonts = {
  display:
    Platform.select({
      ios: 'Iowan Old Style',
      android: 'serif',
      web: 'Georgia, serif',
    }) ?? 'serif',
};

export const spacing = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
};

export const radius = {
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#161A16',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
};
