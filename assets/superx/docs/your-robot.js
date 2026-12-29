/* "Tell us about your robot": builds an email text in the browser. It sends nothing: the visitor's own mail program or the clipboard gets the text. */
(function () {
  var D = document, f = D.getElementById('inq'); if (!f) return;
  var $ = function (i) { return D.getElementById(i); }, msg = $('q-msg'), out = $('q-out'), txt = $('q-txt'), TO = 'shibowing@gmail.com';
  function text() {
    var v = function (i) { return $(i).value.trim() || '-'; };
    return ['Robot: ' + v('q-rob'), 'Sensors: ' + v('q-sen'), 'Team: ' + v('q-org'), '', 'What it should do, and what is difficult:', v('q-dif')].join('\n');
  }
  function show(m) { txt.value = text(); out.hidden = false; msg.textContent = m; }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); show('Your mail program should open now. If it does not, copy the text below.');
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('SuperX on my robot: ' + $('q-rob').value.trim()) + '&body=' + encodeURIComponent(text().replace(/\n/g, '\r\n'));
  });
  $('q-copy').addEventListener('click', function () {
    if (!f.reportValidity()) return;
    show(''); var no = function () { txt.focus(); txt.select(); msg.textContent = 'The text is selected. Press Ctrl+C or Cmd+C to copy it.'; };
    if (navigator.clipboard) navigator.clipboard.writeText('To: ' + TO + '\n\n' + txt.value).then(function () { msg.textContent = 'Copied. Paste it into an email to ' + TO + '.'; }, no); else no();
  });
})();
