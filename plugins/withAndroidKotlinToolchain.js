const {
  withProjectBuildGradle,
  withGradleProperties,
} = require('expo/config-plugins');

/**
 * litertlm-android 0.11.0 needs Kotlin 2.3 metadata + matching Gradle plugin.
 * expo-build-properties kotlinVersion alone leaves an unversioned classpath on 2.1.x.
 */
const KOTLIN_CLASSPATH =
  "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin:2.3.0')";

function replaceOnce(contents, pattern, replacement) {
  if (!pattern.test(contents)) {
    throw new Error(
      `withAndroidKotlinToolchain: could not find pattern ${pattern}`
    );
  }
  return contents.replace(pattern, replacement);
}

function withKotlinClasspath(config) {
  return withProjectBuildGradle(config, (config) => {
    let contents = config.modResults.contents;
    contents = replaceOnce(
      contents,
      /classpath\(['"]org\.jetbrains\.kotlin:kotlin-gradle-plugin[^'"]*['"]\)/,
      KOTLIN_CLASSPATH
    );
    config.modResults.contents = contents;
    return config;
  });
}

/** LiteRT-LM native libs are arm64-only for this integration. */
function withArm64Only(config) {
  return withGradleProperties(config, (config) => {
    const key = 'reactNativeArchitectures';
    const value = 'arm64-v8a';
    const existing = config.modResults.find((item) => item.type === 'property' && item.key === key);
    if (existing) {
      existing.value = value;
    } else {
      config.modResults.push({ type: 'property', key, value });
    }
    return config;
  });
}

module.exports = function withAndroidKotlinToolchain(config) {
  config = withKotlinClasspath(config);
  config = withArm64Only(config);
  return config;
};
