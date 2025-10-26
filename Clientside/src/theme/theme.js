import { extendTheme } from '@chakra-ui/react';

const config = {
  initialColorMode: 'system',
  useSystemColorMode: true,
};

const fonts = {
  heading: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Noto Sans, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
  body: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Noto Sans, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
};

const colors = {
  brand: {
    50: '#eef2ff',
    100: '#e0e7ff',
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    600: '#5458e6',
    700: '#4649d1',
    800: '#3a3daf',
    900: '#2f338b',
  },
};

const styles = {
  global: ({ colorMode }) => ({
    'html, body, #root': {
      height: '100%'
    },
    body: {
      bg: colorMode === 'dark' ? 'gray.900' : 'gray.50',
      color: colorMode === 'dark' ? 'gray.100' : 'gray.800',
      lineHeight: '1.5',
    },
  }),
};

const components = {
  Button: {
    baseStyle: {
      fontWeight: 600,
      borderRadius: 'md',
    },
    sizes: {
      lg: {
        h: 12,
        px: 8,
      },
    },
    variants: {
      primary: {
        bg: 'brand.600',
        color: 'white',
        _hover: { bg: 'brand.700' },
        _active: { bg: 'brand.800' },
      },
      subtle: {
        bg: 'gray.100',
        _dark: { bg: 'gray.800' },
      },
    },
    defaultProps: {
      colorScheme: 'brand',
    },
  },
  Card: {
    baseStyle: {
      container: {
        borderRadius: 'xl',
        boxShadow: 'sm',
        _dark: { bg: 'gray.800' },
      },
    },
  },
};

const theme = extendTheme({ config, fonts, colors, styles, components });

export default theme;
