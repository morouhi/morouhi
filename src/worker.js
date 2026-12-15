/**
 * Mohamed Rouhi — edge routes for the NFC business card.
 *
 *   /mohamed-rouhi.vcf  (alias /contact.vcf)  → vCard that phones open as "Add to Contacts"
 *   /card                                      → portfolio with the digital card sheet open
 *
 * Everything else is served from ./public by the static assets binding.
 */

const CONTACT = {
  first: 'Mohamed',
  last: 'Rouhi',
  title: 'Software Engineer & Full-Stack Developer',
  phone: '+212621070690',
  // Add your public email here to include it on the saved contact, e.g. 'hello@example.com'.
  email: '',
  city: 'Casablanca',
  country: 'Morocco',
  note: 'Custom web apps, iOS & Android apps, SaaS platforms and business automation. Laravel · Vue · Nuxt · SQL.',
  socials: [
    { type: 'linkedin', url: 'https://linkedin.com/in/morouhi', user: 'morouhi' },
    { type: 'github', url: 'https://github.com/morouhi', user: 'morouhi' },
    { type: 'instagram', url: 'https://instagram.com/morouhi', user: 'morouhi' },
  ],
};

// vCard text values must escape backslash, comma, semicolon and newlines (RFC 6350 §3.4).
const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

// vCard lines longer than 75 octets must be folded: CRLF + one space (RFC 2425 §5.8.1).
const fold = (line) => line.match(/.{1,74}/g).join('\r\n ');

async function loadPhoto(request, env) {
  try {
    const res = await env.ASSETS.fetch(new URL('/img/contact-photo.jpg', request.url));
    if (!res.ok) return '';
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  } catch {
    return '';
  }
}

function buildVCard(siteUrl, photo) {
  const c = CONTACT;
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(c.last)};${esc(c.first)};;;`,
    `FN:${esc(`${c.first} ${c.last}`)}`,
    `TITLE:${esc(c.title)}`,
    `TEL;TYPE=CELL,VOICE,pref:${c.phone}`,
    c.email && `EMAIL;TYPE=INTERNET,pref:${c.email}`,
    `ADR;TYPE=WORK:;;;${esc(c.city)};;;${esc(c.country)}`,
    `item1.URL:${siteUrl}`,
    'item1.X-ABLabel:Portfolio',
    `item2.URL:https://wa.me/${c.phone.replace(/\D/g, '')}`,
    'item2.X-ABLabel:WhatsApp',
    ...c.socials.flatMap((s) => [
      `X-SOCIALPROFILE;TYPE=${s.type};x-user=${s.user}:${s.url}`,
    ]),
    photo && `PHOTO;ENCODING=b;TYPE=JPEG:${photo}`,
    `NOTE:${esc(c.note)}`,
    `REV:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    'END:VCARD',
  ].filter(Boolean);
  return lines.map(fold).join('\r\n') + '\r\n';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/mohamed-rouhi.vcf' || url.pathname === '/contact.vcf') {
      const photo = await loadPhoto(request, env);
      return new Response(buildVCard(`${url.origin}/`, photo), {
        headers: {
          // text/x-vcard is the type Android contact apps register for; iOS accepts it too.
          // inline (not attachment) lets the phone hand the file straight to its Contacts app.
          'Content-Type': 'text/x-vcard; charset=utf-8',
          'Content-Disposition': 'inline; filename="Mohamed-Rouhi.vcf"',
          'Cache-Control': 'public, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    if (url.pathname === '/card' || url.pathname === '/card/') {
      return Response.redirect(`${url.origin}/?card`, 302);
    }

    return env.ASSETS.fetch(request);
  },
};
