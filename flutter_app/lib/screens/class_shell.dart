import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../theme.dart';
import '../widgets.dart';
import 'browse.dart';
import 'notifications.dart';
import 'search.dart';
import 'watch.dart';
import 'web_page.dart';

void _push(BuildContext context, Widget page) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

class ClassShell extends StatefulWidget {
  const ClassShell({super.key});

  @override
  State<ClassShell> createState() => _ClassShellState();
}

class _ClassShellState extends State<ClassShell> {
  int _i = 0;

  @override
  Widget build(BuildContext context) {
    const tabs = [
      (Icons.home_outlined, 'Home'),
      (Icons.play_circle_outline, 'Lectures'),
      (Icons.menu_book_outlined, 'Material'),
      (Icons.quiz_outlined, 'Mock'),
      (Icons.help_outline, 'Doubts'),
    ];
    return PopScope(
      canPop: _i == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) setState(() => _i = 0);
      },
      child: Scaffold(
        backgroundColor: C.bg,
        body: IndexedStack(index: _i, children: const [
          _ClassHome(),
          ExamChooser(page: 'lectures'),
          ExamChooser(page: 'material'),
          ExamChooser(page: 'mock'),
          _ClassDoubts(),
        ]),
        bottomNavigationBar: NavigationBar(
          height: 66,
          backgroundColor: C.surface,
          indicatorColor: C.gold.withAlpha(60),
          selectedIndex: _i,
          onDestinationSelected: (i) => setState(() => _i = i),
          destinations: [for (final t in tabs) NavigationDestination(icon: Icon(t.$1), label: t.$2)],
        ),
      ),
    );
  }
}

List<Widget> _searchAction(BuildContext context) =>
    [IconButton(icon: const Icon(Icons.search), onPressed: () => _push(context, const SearchScreen()))];

class _ClassHome extends StatelessWidget {
  const _ClassHome();

  @override
  Widget build(BuildContext context) {
    const pages = [
      ('Studio', 'emergingstudio/index'), ('Emerging Cut', 'emergingcut/index'), ('Focus', 'focus'), ('Focus guide', 'how-to-use'),
      ('Guide', 'guide'), ('Join', 'join'), ('Support', 'support'), ('About', 'about'), ('Contact', 'contact'), ('Privacy', 'privacy'),
    ];
    return EsPage(
      title: 'Class 12 Entrance',
      actions: [
        IconButton(icon: const Icon(Icons.notifications_none), onPressed: () => _push(context, const NotificationsScreen())),
        ..._searchAction(context),
      ],
      body: ListenableBuilder(
        listenable: appState,
        builder: (context, _) {
          final data = appState.data;
          if (data == null) {
            return CenterMessage(appState.offline ? 'Internet nahi hai. Net on karke dobara kholiye.' : 'Loading…');
          }
          final saved = data.lectures.where((l) => appState.isSaved(l.id)).toList();
          return RefreshIndicator(
            onRefresh: appState.refresh,
            child: ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 24), children: [
              esHeading('Crack your ', 'entrance.'),
              const SizedBox(height: 16),
              if (appState.offline) Text('Internet nahi hai. Saved content dikh raha hai.', style: kSmall),
              for (final c in data.cats)
                PickRow(
                  icon: '${c['icon']}',
                  title: '${c['name']}',
                  lines: ['${c['desc']}'],
                  onTap: () => _push(context, _Category(id: '${c['id']}', name: '${c['name']}')),
                ),
              if (saved.isNotEmpty) const SectionLabel('Saved lectures'),
              for (final l in saved) PickRow(icon: '▶', title: l.t, onTap: () => _push(context, WatchScreen(lectureId: l.id))),
              const SectionLabel('Explore'),
              Wrap(spacing: 8, runSpacing: 8, children: [
                for (final p in pages) Pill(label: p.$1, onTap: () => openSitePage(context, p.$1, '${p.$2}.html')),
              ]),
            ]),
          );
        },
      ),
    );
  }
}

class _Category extends StatelessWidget {
  final String id, name;
  const _Category({required this.id, required this.name});

  void _choose(BuildContext context, String examId) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: C.surface,
      builder: (sheet) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          for (final o in const [('lectures', 'Lectures'), ('material', 'Study Material'), ('mock', 'Mock Tests')])
            ListTile(
              title: Text(o.$2, style: kTitle),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                Navigator.of(sheet).pop();
                pushBrowse(context, o.$1, examId);
              },
            ),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final exams = appState.data?.exams.where((e) => e.cat == id).toList() ?? [];
    return EsPage(
      title: name,
      body: ListView(padding: const EdgeInsets.all(16), children: [
        for (final e in exams) PickRow(icon: e.short, title: e.name, lines: [e.body, e.dateText], onTap: () => _choose(context, e.id)),
      ]),
    );
  }
}

class _ClassDoubts extends StatelessWidget {
  const _ClassDoubts();

  @override
  Widget build(BuildContext context) {
    return EsPage(
      title: 'Doubts',
      actions: _searchAction(context),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        PickRow(icon: '💬', title: 'Ask your doubt', lines: const ['Photo ke saath bhi'], onTap: () => openSitePage(context, 'Doubts', 'doubts.html')),
        PickRow(icon: '👥', title: 'Student discussion', lines: const ['Browser me khulega'], onTap: () => openExternal(context, '${kSiteBase}discuss.html')),
      ]),
    );
  }
}
