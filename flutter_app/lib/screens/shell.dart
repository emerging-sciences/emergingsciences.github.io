import 'package:flutter/material.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets.dart';
import 'browse.dart';
import 'home.dart';
import 'search.dart';
import 'web_page.dart';

int _lastTab = 0;

class Shell extends StatefulWidget {
  const Shell({super.key});

  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _index = _lastTab;

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _index == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) setState(() => _index = _lastTab = 0);
      },
      child: Scaffold(
      backgroundColor: C.bg,
      body: Column(
        children: [
          Expanded(
            child: IndexedStack(
              index: _index,
              children: const [
                HomeScreen(),
                ExamChooser(page: 'lectures'),
                ExamChooser(page: 'material'),
                ExamChooser(page: 'mock'),
                DoubtsScreen(),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        height: 66,
        backgroundColor: C.surface,
        indicatorColor: C.gold.withAlpha(60),
        selectedIndex: _index,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        onDestinationSelected: (i) => setState(() => _index = _lastTab = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.play_circle_outline), selectedIcon: Icon(Icons.play_circle), label: 'Lectures'),
          NavigationDestination(icon: Icon(Icons.menu_book_outlined), selectedIcon: Icon(Icons.menu_book), label: 'Material'),
          NavigationDestination(icon: Icon(Icons.quiz_outlined), selectedIcon: Icon(Icons.quiz), label: 'Mock Test'),
          NavigationDestination(icon: Icon(Icons.help_outline), selectedIcon: Icon(Icons.help), label: 'Doubts'),
        ],
      ),
    ));
  }
}

class DoubtsScreen extends StatelessWidget {
  const DoubtsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return EsPage(
      title: 'Doubts',
      actions: [
        IconButton(icon: const Icon(Icons.search), onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SearchScreen()))),
      ],
      body: ListView(padding: const EdgeInsets.all(16), children: [
        PickRow(icon: '💬', title: 'Ask your doubt', lines: const ['Photo ke saath bhi'], onTap: () => openSitePage(context, 'Doubts', 'doubts.html')),
        PickRow(icon: '👥', title: 'Student discussion', lines: const ['Google login ke liye browser me khulega'], onTap: () => openExternal(context, '${kSiteBase}discuss.html')),
      ]),
    );
  }
}
