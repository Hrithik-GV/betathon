const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Ensure Metro bundles 3D GLB/GLTF models and binary sidecars as static assets.
const extraAssetExts = ['glb', 'gltf', 'bin'];
config.resolver.assetExts = Array.from(
  new Set([...(config.resolver.assetExts || []), ...extraAssetExts])
);
config.resolver.sourceExts = (config.resolver.sourceExts || []).filter(
  (ext) => ext !== 'glb' && ext !== 'gltf'
);

module.exports = config;
