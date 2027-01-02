// Phone notifications without a server: Android wakes the app about every 15 minutes
// and it checks the same inbox the website bell reads.
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:workmanager/workmanager.dart';

import 'config.dart';
import 'core/fb_api.dart';
import 'core/fb_models.dart';
import 'http_send.dart';

const String _task = 'es_check_notifs';

Future<FlutterLocalNotificationsPlugin> _plugin() async {
  final p = FlutterLocalNotificationsPlugin();
  await p.initialize(const InitializationSettings(android: AndroidInitializationSettings('ic_notif')));
  return p;
}

@pragma('vm:entry-point')
void notifyDispatcher() {
  Workmanager().executeTask((task, data) async {
    WidgetsFlutterBinding.ensureInitialized();
    for (final s in const [kHigher, kClass12]) {
      try {
        await _check(s);
      } catch (_) {}
    }
    return true;
  });
}

Future<void> _check(Section s) async {
  final p = await SharedPreferences.getInstance();
  await p.reload();
  final k = s.prefix;
  final uid = p.getString('${k}fb_uid'), rt = p.getString('${k}fb_rt');
  if (uid == null || rt == null || p.getString('${k}fb_project') != s.project) return;
  final api = FbApi(apiKey: s.apiKey, projectId: s.project, send: httpSend, referer: s.base);
  final session = await api.refreshSession(AuthSession(
      uid: uid, name: '', photo: '', idToken: '', refreshToken: rt, expiresAt: DateTime.fromMillisecondsSinceEpoch(0)));
  if (session.refreshToken.isNotEmpty) await p.setString('${k}fb_rt', session.refreshToken);
  final unread = (await api.listNotifs(uid, session.idToken)).where((n) => !n.read).toList();
  final seen = (p.getStringList('${k}notif_seen') ?? []).toSet();
  final fresh = unread.where((n) => !seen.contains('${n.id}|${n.ts}')).take(5).toList();
  if (fresh.isEmpty) return;
  final plugin = await _plugin();
  for (final n in fresh) {
    await plugin.show(
      '${s.id}${n.id}'.hashCode & 0x7fffffff,
      '${n.fromName} ka comment / reply',
      n.text,
      const NotificationDetails(
          android: AndroidNotificationDetails('es_comments', 'Comments and replies', importance: Importance.high, priority: Priority.high)),
    );
  }
  await p.setStringList('${k}notif_seen', [for (final n in unread) '${n.id}|${n.ts}']);
}

Future<void> setupNotifications() async {
  try {
    final plugin = await _plugin();
    await plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()?.requestNotificationsPermission();
    await Workmanager().initialize(notifyDispatcher);
    await Workmanager().registerPeriodicTask(
      _task,
      _task,
      frequency: const Duration(minutes: 15),
      constraints: Constraints(networkType: NetworkType.connected),
      existingWorkPolicy: ExistingPeriodicWorkPolicy.keep,
    );
  } catch (_) {}
}
