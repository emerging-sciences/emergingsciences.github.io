import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../section_switch.dart';
import '../theme.dart';
import '../widgets.dart';
import 'class_shell.dart';
import 'shell.dart';
import 'web_page.dart';

const String _org = 'https://emerging-sciences.github.io';

class HubScreen extends StatelessWidget {
  const HubScreen({super.key});

  void _open(BuildContext context, Widget page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

  Future<void> _section(BuildContext context, Section s, Widget page) async {
    enterSection(s);
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
    enterSection(kHigher);
  }

  Widget _pill(BuildContext context, IconData icon, String title, String sub, VoidCallback onTap) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Material(
          color: C.navy,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22), side: const BorderSide(color: Color(0x66D9B96A))),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 22),
              child: Row(children: [
                Icon(icon, color: C.gold, size: 30),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(title, style: const TextStyle(fontFamily: 'Manrope', fontWeight: FontWeight.w800, fontSize: 18, color: Colors.white)),
                    const SizedBox(height: 4),
                    Text(sub, style: const TextStyle(fontSize: 12.5, color: Color(0xFFB9C3D0))),
                  ]),
                ),
                const Icon(Icons.arrow_forward, color: C.gold),
              ]),
            ),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: C.bg,
      body: SafeArea(
        child: ListenableBuilder(
          listenable: appState,
          builder: (context, _) {
            final u = appState.update;
            return ListView(padding: const EdgeInsets.fromLTRB(18, 10, 18, 24), children: [
              Align(
                alignment: Alignment.centerRight,
                child: IconButton(
                  tooltip: 'Theme',
                  icon: Icon(themeState.light ? Icons.dark_mode_outlined : Icons.light_mode_outlined, color: C.text),
                  onPressed: themeState.toggle,
                ),
              ),
              esHeading('Choose your ', 'path.', size: 30),
              const SizedBox(height: 18),
              if (u != null)
                PickRow(icon: '⬆', title: 'Update available', lines: const ['Tap to download'], onTap: () => openExternal(context, u.apk)),
              if (appState.offline)
                Padding(padding: const EdgeInsets.only(bottom: 10), child: Text('Internet nahi hai. Saved content dikh raha hai.', style: kSmall)),
              _pill(context, Icons.school_outlined, 'Higher Entrance', 'IIT JAM · CUET PG · TIFR · GATE · CSIR NET', () => _open(context, const Shell())),
              _pill(context, Icons.flag_outlined, 'Class 12 Level Entrance', 'CUET UG · NDA · JEE · NEET and more',
                  () => _section(context, kClass12, const ClassShell())),
              _pill(context, Icons.menu_book_outlined, 'School: Class 1 to 12', 'Lectures · material · mock tests',
                  () => _open(context, const WebPageScreen(title: 'School', url: '$_org/emerging-sciences-school/', hideChrome: false))),
              const SizedBox(height: 8),
              EsCard(
                child: Row(children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.asset('assets/founder.jpg', width: 72, height: 87, fit: BoxFit.cover),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Piyush Agarwal', style: kTitle),
                      const SizedBox(height: 3),
                      Text('Founder of Emerging Sciences', style: kBody),
                    ]),
                  ),
                ]),
              ),
            ]);
          },
        ),
      ),
    );
  }
}
