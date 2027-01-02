import 'app_state.dart';
import 'auth_state.dart';
import 'config.dart';

final Map<String, AppState> _apps = {kHigher.id: appState};
final Map<String, AuthState> _auths = {kHigher.id: authState};

/// Points every shared screen at one section's data, progress and login.
void enterSection(Section s) {
  section = s;
  appState = _apps.putIfAbsent(s.id, () => AppState(s)..init());
  authState = _auths.putIfAbsent(s.id, () => AuthState(s)..init());
  fbApi = authState.api;
}
