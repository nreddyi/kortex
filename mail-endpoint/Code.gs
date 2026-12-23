/**
 * Kortex Data Park - website form mailer (Google Apps Script)
 * Sends every website lead to info@kortexdata.in through your Google account (Gmail / Google Workspace),
 * and sends the visitor an automatic "thank you" email.
 */
const TO = 'info@kortexdata.in';

function doPost(e) {
  try {
    const p = e.parameter || {};
    if (p._honey) return out_({ ok: true });                       // spam trap
    const fields = JSON.parse(p.fields || '{}');
    const subject = String(p.subject || 'Website enquiry').slice(0, 200);
    const replyTo = /^\S+@\S+\.\S+$/.test(p.replyTo || '') ? p.replyTo : '';

    const rows = Object.keys(fields).map(function (k) {
      return '<tr><td style="padding:10px 14px;background:#f3f5fb;font-weight:600;color:#0b1430;width:170px;vertical-align:top">' + esc_(k) +
             '</td><td style="padding:10px 14px;color:#222">' + esc_(String(fields[k])).replace(/\n/g, '<br>') + '</td></tr>';
    }).join('');
    const html = '<div style="font-family:Arial,sans-serif;max-width:640px">' +
      '<h2 style="color:#0b1430;margin:0 0 12px">' + esc_(subject) + '</h2>' +
      '<table style="border-collapse:collapse;width:100%;border:1px solid #e3e8f4">' + rows + '</table>' +
      '<p style="color:#66718a;font-size:12px;margin-top:14px">Sent from ' + esc_(p.page || 'kortexdata website') + '</p></div>';

    MailApp.sendEmail({ to: TO, subject: subject, htmlBody: html, replyTo: replyTo, name: 'Kortex Website' });

    if (replyTo) {                                                  // automatic reply to the visitor
      const news = p.kind === 'newsletter';
      MailApp.sendEmail({
        to: replyTo,
        subject: news ? 'You are subscribed - Kortex Data Park' : 'Thank you for contacting Kortex Data Park',
        htmlBody: '<div style="font-family:Arial,sans-serif;color:#222;max-width:560px"><p>Thank you for ' +
          (news ? 'subscribing to Kortex Data Park updates.' : 'contacting Kortex Data Park. We have received your message and our team will get back to you within 24 hours.') +
          '</p><p>For anything urgent, call +91 87124 71666 or write to info@kortexdata.in.</p><p>- Team Kortex Data Park</p></div>',
        replyTo: TO, name: 'Kortex Data Park'
      });
    }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doGet() { return ContentService.createTextOutput('Kortex mail endpoint is running.'); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc_(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
