import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// The versioned Capacitor CLI provides the native template and Gradle wrapper.
const main = 'android/app/src/main';
const file = main + '/AndroidManifest.xml';
let manifest = await readFile(file, 'utf8');
assert.match(manifest, /<application\b/);
const permissions = ['INTERNET','ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION']
  .filter(name => !manifest.includes('android.permission.' + name))
  .map(name => '    <uses-permission android:name="android.permission.' + name + '" />');
manifest = manifest.replace('</manifest>', permissions.join('\n') + '\n</manifest>');
if (!manifest.includes('android:hardwareAccelerated=')) {
  manifest = manifest.replace('<application', '<application android:hardwareAccelerated="true"');
}
assert.doesNotMatch(manifest, /ACCESS_BACKGROUND_LOCATION/);
const config = JSON.parse(await readFile('capacitor.config.json', 'utf8'));
const strings = await readFile(main + '/res/values/strings.xml', 'utf8');
assert.ok(strings.includes(config.appName), 'Capacitor did not apply the Persian app name');
const gradle = await readFile('android/app/build.gradle','utf8');
assert.ok(gradle.includes(config.appId), 'Unexpected Android package');
await writeFile(file, manifest);
