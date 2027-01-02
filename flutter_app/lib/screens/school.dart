import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../core/sheet_merge.dart' show parseCsv;
import '../theme.dart';
import '../widgets.dart';
import 'web_page.dart';

const String _base = 'https://emerging-sciences.github.io/emerging-sciences-school/';
const Map<String, String> _kinds = {'lecture': 'Lectures', 'material': 'Study Material', 'mock': 'Mock Tests'};
typedef Row_ = Map<String, String>;

void _push(BuildContext c, Widget w) => Navigator.of(c).push(MaterialPageRoute<void>(builder: (_) => w));
void _site(BuildContext c, String title, String hash) => _push(c, WebPageScreen(title: title, url: '${_base}index.html#/$hash', hideChrome: false));

/// School content: Google Sheet + catalog.json. Live first, then last saved copy, then the APK copy.
class SchoolStore extends ChangeNotifier {
  List<Row_> rows = [];
  Map<String, dynamic> catalog = {};
  Set<String> saved = {};
  bool offline = false, loading = false;

  Future<String?> _get(String url) async {
    try {
      final r = await http.get(Uri.parse(url)).timeout(const Duration(seconds: 15));
      final t = utf8.decode(r.bodyBytes, allowMalformed: true);
      return r.statusCode == 200 && !t.trimLeft().startsWith('<') ? t : null;
    } catch (_) {
      return null;
    }
  }

  void _csv(String t) {
    final all = parseCsv(t);
    if (all.isEmpty) return;
    final head = [for (final h in all.first) h.replaceAll('\uFEFF', '').trim().toLowerCase()];
    rows = [
      for (final r in all.skip(1)) {for (var i = 0; i < head.length; i++) head[i]: i < r.length ? r[i].trim() : ''}
    ];
  }

  void _cat(String t) {
    try {
      final j = jsonDecode(t);
      if (j is Map<String, dynamic> && j['subjects'] is Map) catalog = j;
    } catch (_) {}
  }

  Future<void> load() async {
    if (loading) return;
    loading = true;
    final p = await SharedPreferences.getInstance();
    saved = (p.getStringList('sch_saved') ?? []).toSet();
    Future<void> local(String key, String asset, void Function(String) use) async {
      var t = p.getString(key);
      try {
        t ??= await rootBundle.loadString(asset);
      } catch (_) {}
      if (t != null) use(t);
    }

    await local('sch_catalog_v1', 'assets/school-catalog.json', _cat);
    await local('sch_csv_v1', 'assets/school-sheet.csv', _csv);
    notifyListeners();

    final cat = await _get('${_base}catalog.json');
    if (cat != null) {
      _cat(cat);
      await p.setString('sch_catalog_v1', cat);
    }
    final config = await _get('${_base}config.js');
    final url = RegExp(r'SHEET_CSV\s*=\s*"([^"]+)"').firstMatch(config ?? '')?.group(1);
    final csv = url == null ? null : await _get(url);
    offline = csv == null;
    if (csv != null) {
      _csv(csv);
      await p.setString('sch_csv_v1', csv);
    }
    loading = false;
    notifyListeners();
  }

  Future<void> toggle(String key) async {
    if (!saved.remove(key)) saved.add(key);
    notifyListeners();
    (await SharedPreferences.getInstance()).setStringList('sch_saved', saved.toList());
  }
}

final SchoolStore school = SchoolStore();

String _key(Row_ r) => '${r['class']}|${r['subject']}|${r['title']}|${r['link']}';

void _openLink(BuildContext context, Row_ r) {
  final link = r['link'] ?? '';
  final id = RegExp(r'drive\.google\.com/(?:file/d/|open\?id=)([\w-]+)').firstMatch(link)?.group(1);
  if (id != null) {
    openDrivePdf(context, r['title'] ?? 'PDF', id);
  } else {
    openExternal(context, link);
  }
}

Widget _item(BuildContext context, Row_ r, {bool path = false}) => PickRow(
      icon: school.saved.contains(_key(r)) ? '★' : '▸',
      title: (r['title'] ?? '').isEmpty ? 'Open' : r['title']!,
      lines: [
        if (path) 'Class ${r['class']} · ${r['subject']}',
        if ((r['medium'] ?? '').isNotEmpty) '${r['medium']} medium',
      ],
      onTap: () => _openLink(context, r),
    );

class _Page extends StatelessWidget {
  final String title;
  final List<Widget> Function(BuildContext) build_;
  const _Page(this.title, this.build_);

  @override
  Widget build(BuildContext context) => EsPage(
        title: title,
        actions: [IconButton(icon: const Icon(Icons.search), onPressed: () => _push(context, const _Search()))],
        body: ListenableBuilder(
          listenable: school,
          builder: (context, _) => RefreshIndicator(
            onRefresh: school.load,
            child: ListView(physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.all(16), children: [
              if (school.offline) Text('Internet nahi hai. Saved content dikh raha hai.', style: kSmall),
              ...build_(context),
            ]),
          ),
        ),
      );
}

Widget _classGrid(BuildContext context, String? kind) => GridView.count(
      crossAxisCount: 3,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      children: [
        for (var n = 1; n <= 12; n++)
          EsCard(
            onTap: () => kind == null ? _chooseKind(context, n) : _openClass(context, kind, n),
            child: Center(
              child: FittedBox(
                child: Column(children: [Text('$n', style: kH1), Text('CLASS', style: kSmall)]),
              ),
            ),
          ),
      ],
    );

void _chooseKind(BuildContext context, int n) => _push(
    context,
    _Page('Class $n', (c) => [for (final k in _kinds.entries) PickRow(icon: '▸', title: k.value, onTap: () => _openClass(c, k.key, n))]));

void _openClass(BuildContext context, String kind, int n) {
  if (n > 10) {
    final streams = school.catalog['streams'] as Map? ?? {};
    _push(context, _Page('Class $n · stream', (c) => [for (final s in streams.entries) PickRow(icon: '▸', title: '${s.value}', onTap: () => _subjects(c, kind, n, '${s.key}'))]));
  } else {
    _subjects(context, kind, n, n < 3 ? 'primary' : n < 6 ? 'prep' : n < 9 ? 'middle' : 'secondary');
  }
}

void _subjects(BuildContext context, String kind, int n, String group) {
  final list = '${(school.catalog['subjects'] as Map?)?[group] ?? ''}'.split(',');
  _push(
      context,
      _Page('Class $n · subject', (c) => [
            for (final s in list.where((s) => s.isNotEmpty))
              PickRow(
                icon: s[0],
                title: s.split('|').first,
                lines: [s.split('|').last],
                onTap: () => _push(c, _Page('Class $n ${s.split('|').first}', (x) => _chapters(x, kind, n, s.split('|').first))),
              ),
          ]));
}

List<Widget> _chapters(BuildContext context, String kind, int n, String subject) {
  final re = RegExp(r'^\s*(?:chapter|ch\.?|अध्याय)?\s*(\d+)?\s*[:.\-–]?\s*(.*)$', caseSensitive: false);
  final mine = school.rows.where((r) => int.tryParse(r['class'] ?? '') == n && (r['subject'] ?? '').toLowerCase() == subject.toLowerCase() && (r['type'] ?? '').toLowerCase() == kind);
  final groups = <String, List<Row_>>{};
  final names = <String, String>{};
  for (final r in mine) {
    final m = re.firstMatch(r['chapter'] ?? '');
    final number = m?.group(1), name = (m?.group(2) ?? '').trim();
    final id = number ?? name;
    groups.putIfAbsent(id, () => []).add(r);
    if (name.length > (names[id] ?? '').length) names[id] = name;
  }
  if (groups.isEmpty) {
    return [CenterMessage(school.loading ? 'Loading…' : 'Content jaldi aayega.')];
  }
  final ids = groups.keys.toList()..sort((a, b) => (int.tryParse(a) ?? 999).compareTo(int.tryParse(b) ?? 999));
  final out = <Widget>[];
  for (final id in ids) {
    final number = int.tryParse(id) != null;
    out.add(SectionLabel(number ? 'Chapter $id  ${names[id] ?? ''}' : id));
    final tests = <String, List<Row_>>{};
    for (final r in groups[id]!) {
      if (kind == 'mock' && (r['question'] ?? '').isNotEmpty) {
        tests.putIfAbsent(r['title'] ?? 'Test', () => []).add(r);
      } else if ((r['link'] ?? '').startsWith('https://')) {
        out.add(Row(children: [
          Expanded(child: _item(context, r)),
          IconButton(
            icon: Icon(school.saved.contains(_key(r)) ? Icons.bookmark : Icons.bookmark_border, color: C.blue),
            onPressed: () => school.toggle(_key(r)),
          ),
        ]));
      }
    }
    for (final t in tests.entries) {
      out.add(PickRow(icon: '✓', title: t.key, lines: ['${t.value.length} questions'], onTap: () => _push(context, _Quiz(t.key, t.value))));
    }
  }
  return out;
}

class _Quiz extends StatefulWidget {
  final String title;
  final List<Row_> questions;
  const _Quiz(this.title, this.questions);

  @override
  State<_Quiz> createState() => _QuizState();
}

class _QuizState extends State<_Quiz> {
  final Map<int, String> picked = {};
  bool done = false;

  @override
  Widget build(BuildContext context) {
    final qs = widget.questions;
    var right = 0;
    for (var i = 0; i < qs.length; i++) {
      if (picked[i] == (qs[i]['answer'] ?? '').toLowerCase()) right++;
    }
    return EsPage(
      title: widget.title,
      body: ListView(padding: const EdgeInsets.all(16), children: [
        for (var i = 0; i < qs.length; i++)
          EsCard(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${i + 1}. ${qs[i]['question']}', style: kTitle),
              for (final k in const ['a', 'b', 'c', 'd'])
                if ((qs[i][k] ?? '').isNotEmpty)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Icon(picked[i] == k ? Icons.radio_button_checked : Icons.radio_button_off, color: C.blue),
                    title: Text(qs[i][k]!, style: TextStyle(color: C.text)),
                    onTap: done ? null : () => setState(() => picked[i] = k),
                  ),
            ]),
          ),
        if (done) Text('Score: $right / ${qs.length}', style: kH1),
        const SizedBox(height: 8),
        Pill(
          label: done ? 'Dobara karo' : 'Submit test',
          filled: true,
          onTap: () => setState(() {
            if (done) picked.clear();
            done = !done;
          }),
        ),
      ]),
    );
  }
}

class _Search extends StatefulWidget {
  const _Search();

  @override
  State<_Search> createState() => _SearchState();
}

class _SearchState extends State<_Search> {
  String q = '';

  @override
  Widget build(BuildContext context) {
    final hits = q.length < 2
        ? <Row_>[]
        : school.rows.where((r) => (r['link'] ?? '').startsWith('https://') && '${r['title']} ${r['subject']} ${r['chapter']} class ${r['class']}'.toLowerCase().contains(q)).take(60).toList();
    return EsPage(
      title: 'Search',
      body: ListView(padding: const EdgeInsets.all(16), children: [
        TextField(
          autofocus: true,
          style: TextStyle(color: C.text),
          decoration: const InputDecoration(hintText: 'Chapter, subject ya title'),
          onChanged: (v) => setState(() => q = v.trim().toLowerCase()),
        ),
        const SizedBox(height: 12),
        for (final r in hits) _item(context, r, path: true),
      ]),
    );
  }
}

class SchoolShell extends StatefulWidget {
  const SchoolShell({super.key});

  @override
  State<SchoolShell> createState() => _SchoolShellState();
}

class _SchoolShellState extends State<SchoolShell> {
  int _i = 0;

  @override
  void initState() {
    super.initState();
    school.load();
  }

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
        body: IndexedStack(index: _i, children: [
          _Page('School', (c) {
            final saved = school.rows.where((r) => school.saved.contains(_key(r))).toList();
            return [
              esHeading('Every stage has ', 'a next step.'),
              const SizedBox(height: 16),
              _classGrid(c, null),
              if (saved.isNotEmpty) const SectionLabel('Saved'),
              for (final r in saved) _item(c, r, path: true),
              const SectionLabel('Explore'),
              Wrap(spacing: 8, runSpacing: 8, children: [
                Pill(label: 'Lecture / PDF bhejo', onTap: () => _site(c, 'Teacher guide', 'teacher')),
                Pill(label: 'Apni website banao', onTap: () => _site(c, 'Website guide', 'website')),
                Pill(label: 'About', onTap: () => _site(c, 'About', 'about')),
                Pill(label: 'Contact', onTap: () => _site(c, 'Contact', 'contact')),
              ]),
            ];
          }),
          for (final k in _kinds.entries) _Page(k.value, (c) => [_classGrid(c, k.key)]),
          _Page('Doubts', (c) => [PickRow(icon: '💬', title: 'Ask your doubt', lines: const ['Photo ke saath bhi'], onTap: () => _site(c, 'Doubts', 'doubts'))]),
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
