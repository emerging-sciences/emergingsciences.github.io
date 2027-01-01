/**
 * Emerging Sciences (MSc site): "Send doubt" form -> Telegram.
 * Ye file GitHub Pages par nahi chalti. Ise script.google.com par chalana hai:
 * 1. Telegram me @BotFather -> /newbot -> token lo.
 * 2. Ek PRIVATE channel banao, bot ko usme Admin banao.
 * 3. script.google.com -> New project -> ye poora code paste karo.
 * 4. Project Settings -> Script properties: BOT_TOKEN, CHAT_ID (private channel ki -100... wali id).
 * 5. Deploy -> New deployment -> Web app. Execute as: Me. Who has access: Anyone.
 * 6. Web app URL ko doubt-config.js me DOUBT_URL me paste karo.
 */
function doPost(e) {
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (!body || body.length > 3000000) return reply({ ok: false, error: 'Photo is too large' });
    var d = JSON.parse(body);
    var name = clean(d.name, 60), contact = clean(d.contact, 80), exam = clean(d.exam, 30),
        subject = clean(d.subject, 60), text = clean(d.text, 800);
    if (!name || !contact || !text) return reply({ ok: false, error: 'Please fill all required fields' });

    var cache = CacheService.getScriptCache(), lock = LockService.getScriptLock();
    lock.waitLock(5000);
    var n = Number(cache.get('n') || 0);
    if (n >= 20) { lock.releaseLock(); return reply({ ok: false, error: 'Too many doubts right now, try after 10 minutes' }); }
    cache.put('n', String(n + 1), 600);
    lock.releaseLock();

    var p = PropertiesService.getScriptProperties();
    var token = p.getProperty('BOT_TOKEN'), chat = p.getProperty('CHAT_ID');
    // Public channel (@name) ho to student ka contact post NAHI hota.
    var msg = 'New doubt\nName: ' + name + (chat.charAt(0) === '@' ? '' : '\nReply to: ' + contact) +
              '\nExam: ' + exam + '\nSubject: ' + subject + '\n\n' + text;
    var url = 'https://api.telegram.org/bot' + token + (d.image ? '/sendPhoto' : '/sendMessage');
    var payload = d.image
      ? { chat_id: chat, caption: msg.slice(0, 1024),
          photo: Utilities.newBlob(Utilities.base64Decode(d.image), 'image/jpeg', 'doubt.jpg') }
      : { chat_id: chat, text: msg };
    var res = UrlFetchApp.fetch(url, { method: 'post', payload: payload, muteHttpExceptions: true });
    return reply(res.getResponseCode() === 200 ? { ok: true } : { ok: false, error: 'Telegram error' });
  } catch (err) {
    return reply({ ok: false, error: 'Server error' });
  }
}
function clean(v, max) { return String(v || '').trim().slice(0, max); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
