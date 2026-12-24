// The GitHub check (and anyone, with `npx eslint js`) lints the game with this: it catches a name used in a file
// that never imports or defines it, which is easy to cause when code moves between files.
import globals from 'globals';
export default [{
  files: ['js/**/*.js'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
  rules: { 'no-undef': 'error', 'no-dupe-class-members': 'error', 'no-unused-vars': 'off' },
}, {
  // three.js looks for its optional browser extension by this name (behind a typeof check)
  files: ['js/lib/**/*.js'],
  languageOptions: { globals: { __THREE_DEVTOOLS__: 'readonly' } },
}];
