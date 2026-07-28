const { getDefaultConfig } = require('expo/metro-config');

/** Ensure platform extensions resolve (slm.web.ts on web). */
const config = getDefaultConfig(__dirname);

module.exports = config;
