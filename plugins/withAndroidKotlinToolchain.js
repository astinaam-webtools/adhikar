const { withProjectBuildGradle } = require('expo/config-plugins');

/**
 * expo-build-properties kotlinVersion updates Expo's version catalog / ext
 * (stdlib, ksp lookup), but Expo 57's root build.gradle still resolves
 * `classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')` without a version,
 * so library modules keep compiling with Kotlin 2.1.x.
 *
 * litertlm-android 0.11.0 ships Kotlin 2.3 metadata, so the Gradle plugin
 * itself must be 2.3.0+. Same approach as OfflineAid's toolchain plugin.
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

module.exports = function withAndroidKotlinToolchain(config) {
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
};
