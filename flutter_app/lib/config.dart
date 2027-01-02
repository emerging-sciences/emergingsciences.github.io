// App-wide constants. Change these only if the website address / GitHub repo changes.

/// Live website (GitHub Pages). data.js, sheet-config.js and the web pages come from here.
class Section {
  final String id, base, prefix, snapshot, apiKey, project;
  const Section(this.id, this.base, this.prefix, this.snapshot, this.apiKey, this.project);
}

// The empty prefix keeps the old app's saved data for Higher Entrance.
const Section kHigher = Section('higher', 'https://emerging-sciences.github.io/emergingsciences.github.io/', '', 'assets/snapshot.json',
    'AIzaSyBNnO1fVE_q1RcSu4kfGDdbevZ-bBe_M38', 'emerging-sciences-msc');
const Section kClass12 = Section('c12', 'https://emerging-sciences.github.io/emergingsciences/', 'c12_', 'assets/snapshot-c12.json',
    'AIzaSyBhHFjMW_mfBXx3gItuEsBjMKx_YbdOBA0', 'emergingsciences-22cf5');

Section section = kHigher;
String get kSiteBase => section.base;

/// GitHub repository that builds the APK (owner/name). Used for the in-app "update available" check.
const String kRepo = 'emerging-sciences/emergingsciences.github.io';

const String kApkUrl = 'https://github.com/$kRepo/releases/latest/download/EmergingSciences.apk';
const String kVersionUrl = 'https://github.com/$kRepo/releases/latest/download/version.json';

/// Set by the build workflow (--dart-define=BUILD_NUMBER=...). 1 for local builds.
const int kBuildNumber = int.fromEnvironment('BUILD_NUMBER', defaultValue: 1);


/// REQUIRED for Google sign-in (comments, likes, replies): the "Web client ID" of the Firebase project
/// (Firebase console -> Authentication -> Sign-in method -> Google -> Web SDK configuration -> Web client ID).
/// Looks like 1234567890-abc123def456.apps.googleusercontent.com . It is a public value, safe to keep in the repo.
const String kGoogleWebClientId = '915855745802-d0j685v1i6m7urucrimk2b64atft0ici.apps.googleusercontent.com';

/// While the app is open, content is re-checked this often (so new lectures appear within minutes).
const Duration kRefreshEvery = Duration(minutes: 3);

/// Web pages on these domains (and their sub-domains) stay inside the app; everything else opens in the browser.
const List<String> kInAppDomains = [
  'emerging-sciences.github.io',
  'google.com',
  'googleusercontent.com',
  'gstatic.com',
];

bool isInAppHost(String host) {
  for (final d in kInAppDomains) {
    if (host == d || host.endsWith('.$d')) return true;
  }
  return false;
}
