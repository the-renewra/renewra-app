// Load .env for all Jest tests
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

// Extend expect with Testing Library matchers
require('@testing-library/jest-dom');
