import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'app_state.dart';
import 'auth_state.dart';
import 'notify_bg.dart';
import 'screens/hub.dart';
import 'theme.dart';
import 'widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await themeState.load(); // saved dark / light choice, so the first frame already has the right colours
  runApp(const EsApp());
}

bool _started = false;

class EsApp extends StatefulWidget {
  const EsApp({super.key});

  @override
  State<EsApp> createState() => _EsAppState();
}

class _EsAppState extends State<EsApp> {
  @override
  void initState() {
    super.initState();
    themeState.addListener(_repaint);
  }

  @override
  void dispose() {
    themeState.removeListener(_repaint);
    super.dispose();
  }

  // Colours are read while building, so rebuild every widget but keep the open screens.
  void _repaint() {
    void visit(Element e) {
      e.markNeedsBuild();
      e.visitChildren(visit);
    }

    setState(() {});
    (context as Element).visitChildren(visit);
  }

  @override
  Widget build(BuildContext context) {
    final light = themeState.light;
    final overlay = (light ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light).copyWith(
      statusBarColor: Colors.transparent,
      systemNavigationBarColor: C.surface,
      systemNavigationBarIconBrightness: light ? Brightness.dark : Brightness.light,
    );
    return MaterialApp(
      title: 'Emerging Sciences',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      builder: (context, child) => AnnotatedRegion<SystemUiOverlayStyle>(value: overlay, child: child ?? const SizedBox.shrink()),
      home: const Boot(),
    );
  }
}

class Boot extends StatefulWidget {
  const Boot({super.key});

  @override
  State<Boot> createState() => _BootState();
}

class _BootState extends State<Boot> with WidgetsBindingObserver {
  bool _waited = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (!_started) {
      _started = true;
      appState.init();
      authState.init();
      setupNotifications();
    }
    Future<void>.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _waited = true);
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      if (appState.ready) appState.refreshIfStale();
      authState.refreshNotifs();
    }
  }

  @override
  Widget build(BuildContext context) => _waited ? const HubScreen() : const _Splash();
}

class _Splash extends StatelessWidget {
  const _Splash();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: C.bg,
      body: SafeArea(
        child: Center(
          child: Column(children: [
            const Spacer(),
            themedLogo(Image.asset('assets/logo-full.png', width: 130, height: 130)),
            const SizedBox(height: 18),
            esHeading('Forging the ', 'Future', size: 22),
            const Spacer(),
            Text('Made for curious minds', style: kSmall),
            const SizedBox(height: 4),
            Text('Made by Piyush Agarwal', style: kSmall),
            const SizedBox(height: 18),
          ]),
        ),
      ),
    );
  }
}
