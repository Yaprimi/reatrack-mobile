module.exports = {
  root: true,
  extends: ['airbnb', 'airbnb/hooks', 'plugin:react-native/all'],
  plugins: ['react', 'react-native', 'react-hooks'],
  env: {
    browser: false,
    es2021: true,
    'react-native/react-native': true,
  },
  parserOptions: {
    ecmaFeatures: { jsx: true },
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    'react/prop-types': 'warn',
    'react/jsx-filename-extension': ['warn', { extensions: ['.js', '.jsx'] }],
    'import/prefer-default-export': 'off',
    'no-use-before-define': 'off',
    'react-native/no-unused-styles': 'error',
    'react-native/no-color-literals': 'off',
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
  },
};
