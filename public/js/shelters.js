// Plan2Photo™ For Shelters & Rescues: contact form.
(function () {
  var f = document.getElementById('shelter-form');
  if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('shelter-msg'), btn = f.querySelector('button[type=submit]');
    function show(cls, text) { msg.hidden = false; msg.className = 'form-msg ' + cls; msg.textContent = text; }
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var data = {
      org: f.org.value.trim(), orgType: f.orgType.value, contactName: f.contactName.value.trim(), email: f.email.value.trim(),
      phone: f.phone.value.trim(), orgWebsite: f.orgWebsite.value.trim(), location: f.location.value.trim(), listed: f.listed.value,
      help: f.help.value, message: f.message.value.trim(), confirm: f.confirm.checked, website2: f.website2.value
    };
    msg.hidden = true; btn.disabled = true; btn.textContent = 'Sending…';
    fetch('/api/shelter-inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) { f.reset(); show('ok', 'Thank you. We’ve received your note and will write back soon.'); }
        else show('err', res.j.error || 'Something went wrong. Please try again.');
      })
      .catch(function () { show('err', 'Could not send. Please check your connection and try again.'); })
      .finally(function () { btn.disabled = false; btn.textContent = 'Send'; });
  });
})();
