# Builds public/rules.html, privacy.html, safeguarding.html and laureates.html
# from the About page's head, header and footer, so every page shares one look.
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
about = open(os.path.join(PUB, 'about.html')).read()

head = about[:about.index('</style>')]
top = about[about.index('<body>'):about.index('<header class="ahero')]
top = top.replace(' aria-current="page" style="color:var(--acc)"', '')
foot = about[about.index('<footer'):]

EXTRA_CSS = """
.dochero{padding-top:56px;padding-bottom:40px;border-bottom:1px solid var(--line)}
.dochero h1{margin:0;color:var(--fg);font-size:clamp(54px,10vw,150px);line-height:.88}
.dochero h1 span{display:block}
.dochero p{max-width:760px;margin:22px 0 0;color:var(--fg);font-size:17px;line-height:1.6}
.doc{max-width:820px;padding-top:44px;padding-bottom:80px}
.doc h2{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;color:var(--hi);font-size:clamp(26px,3vw,34px);line-height:1;margin:46px 0 14px}
.doc h2:first-child{margin-top:0}
.doc p,.doc li{font-size:17px;line-height:1.65;color:var(--fg)}
.doc p{margin:0 0 14px}
.doc ul,.doc ol{margin:0 0 16px;padding-left:22px}
.doc li{margin:0 0 6px}
.doc a{color:var(--acc)}
.doc .tbl{overflow-x:auto;margin:6px 0 18px;border:1px solid var(--line);border-radius:10px}
.doc table{width:100%;border-collapse:collapse;font-size:15px}
.doc th{text-align:left;font-weight:500;color:var(--dim);font-size:13px;padding:10px 12px;border-bottom:1px solid var(--line)}
.doc td{padding:10px 12px;border-bottom:1px solid var(--line);color:var(--fg);vertical-align:top}
.doc tr:last-child td{border-bottom:0}
.doc .note{border-left:3px solid var(--acc);padding:4px 0 4px 16px;color:var(--hi)}
.toc{display:flex;flex-wrap:wrap;gap:8px;margin:26px 0 0;padding:0;list-style:none}
.toc a{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--fg);text-decoration:none}
.toc a:hover{border-color:var(--acc);color:var(--acc)}
.laur{display:grid;gap:34px}
.laur h3{margin:0 0 10px;font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;color:var(--acc);font-size:26px}
.laur .row{grid-template-columns:minmax(0,.9fr) minmax(0,1.4fr) minmax(0,.8fr)}
"""

def page(slug, title, desc, h1_lines, lead, body, toc=None):
    h = head.replace(re.search(r'<title>.*?</title>', head).group(0), f'<title>{title}</title>')
    h = h.replace(re.search(r'<meta name="description" content="[^"]*">', h).group(0), f'<meta name="description" content="{desc}">')
    hero = '<header class="dochero pad">\n<span class="pill">British Woodwind Music Competition</span>\n<h1 class="cond">' + ''.join(f'<span{" class=\"acc\"" if i == len(h1_lines) - 1 else ""}>{l}</span>' for i, l in enumerate(h1_lines)) + '</h1>\n'
    if lead: hero += f'<p>{lead}</p>\n'
    if toc: hero += '<ul class="toc">' + ''.join(f'<li><a href="#{a}">{t}</a></li>' for a, t in toc) + '</ul>\n'
    hero += '</header>\n'
    html = h + EXTRA_CSS + '</style>\n</head>\n' + top + hero + '<main class="pad">\n<article class="doc">\n' + body + '\n</article>\n</main>\n\n' + foot
    open(os.path.join(PUB, slug + '.html'), 'w').write(html)

def table(head_cells, rows):
    return '<div class="tbl"><table><thead><tr>' + ''.join(f'<th>{c}</th>' for c in head_cells) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>'

MAIL = '<a href="mailto:info@britishwoodwind.com">info@britishwoodwind.com</a>'

# ---------------- rules ----------------
rules = f"""
<h2 id="about">1. About the competition</h2>
<p>The British Woodwind Music Competition is an online competition for flute, clarinet and saxophone players, judged by video. This is its first edition.</p>
<ul>
<li>The organiser is the Classical Saxophone Association, London. The Association has applied to register as a charity (CIO) with the Charity Commission for England and Wales; registration is not yet confirmed.</li>
<li>The competition chair is Denis Patrickson, Chair of the Association. He runs the competition and does not judge. No trustee of the Association sits on the jury.</li>
<li>The aim is to encourage the study and performance of classical woodwind music, and of the classical saxophone in particular, and to give every entrant written feedback from professional teachers.</li>
<li>These rules apply to every entry. By entering, the entrant (or, for an entrant under 18, their parent or guardian) accepts them.</li>
</ul>

<h2 id="who">2. Who can enter, nominations and age groups</h2>
<p>The competition is open to players of any nationality, living anywhere in the world. There are three nominations, each with four age groups. An entrant’s age on the closing date sets their group.</p>
{table(['Group', 'Age on the closing date', 'Programme', 'Length'], [['A', '12 and under', 'One or two pieces', 'Up to 6 minutes'], ['B', '13 to 15', 'Two contrasting pieces', 'Up to 8 minutes'], ['C', '16 to 19', 'Two contrasting pieces', 'Up to 12 minutes'], ['D', '20 and over', 'Free programme', 'Up to 15 minutes']])}
<ul>
<li><b>Saxophone:</b> soprano, alto, tenor or baritone. Several saxophones may be used within one programme.</li>
<li><b>Flute:</b> concert flute; piccolo or alto flute may be used for one piece.</li>
<li><b>Clarinet:</b> clarinet in B-flat or A; E-flat or bass clarinet may be used for one piece.</li>
<li>One entry per person in each nomination. A player may enter more than one nomination, with a separate entry and fee for each.</li>
<li>Pieces may be accompanied by piano, by a recorded accompaniment, or unaccompanied. Original works, transcriptions and arrangements are all accepted.</li>
<li>A First Prize laureate of this competition may not enter the same nomination and age group again in the next edition.</li>
</ul>

<h2 id="video">3. Video requirements</h2>
<p>Each piece must be one continuous take, recorded within the 12 months before the closing date.</p>
<ul>
<li>No editing inside a piece: no cuts, splices or pitch correction. Basic sound balance and reverb are allowed.</li>
<li>The player’s face, hands and instrument must be visible throughout. A phone on a stand is enough.</li>
<li>Pieces may be recorded separately; put them in one video in the order of the programme, or give one link per piece.</li>
<li>Upload to YouTube as <b>Unlisted</b> (not Private) and keep the link working until results are published. Vimeo links are also accepted.</li>
<li>Do not say or show your name, school or teacher in the video or its title. Title it with your programme only.</li>
<li>Videos that do not meet these rules are returned once for correction before judging begins.</li>
</ul>

<h2 id="enter">4. How to enter, fee and refunds</h2>
<p>Entries are made online at <a href="/apply">britishwoodwind.com/apply</a>. The entry fee is £40 per entry. It is waived for entrants in financial hardship or on a low income, for players living in a lower-income country, and for orphans, children in care and care leavers.</p>
<ol>
<li>Fill in the entry form: nomination, date of birth, country, teacher’s name, programme and video link.</li>
<li>Upload proof of age (a passport, birth certificate or school letter showing the date of birth). For an entrant under 18, a parent or guardian completes the form and gives consent.</li>
<li>Pay the fee by card, or ask for it to be waived by choosing the reason on the form. No documents are needed. The organiser reviews each request, replies by email and keeps the reason confidential.</li>
<li>You receive an email with your entry number and a link to your private entry page. Keep the number: the jury sees only this number.</li>
</ol>
<p><b>Refunds.</b> Withdraw before the closing date and the fee is refunded in full. After the closing date the fee is not refunded, unless the organiser cancels the competition, in which case every fee is refunded in full.</p>

<h2 id="timeline">5. Timeline</h2>
<p>Exact dates will be published on this website before entries open. The plan for the first edition:</p>
{table(['Stage', 'When'], [['Announcement and these rules published', 'Early 2027'], ['Entries open', 'September 2027'], ['Closing date', 'To be announced'], ['Judging', 'October 2027'], ['Results, diplomas and jury reports', 'November 2027'], ['Winners’ Gala Concert, London', 'To be announced with the results']])}

<h2 id="judging">6. Jury and judging</h2>
<p>Each nomination is judged by its own jury of at least three teachers or performers of that instrument. Jurors’ names are published before entries open.</p>
<ul>
<li>Each juror marks every entry in their nomination on four criteria, each out of 10 to one decimal place (for example 8.7): sound and intonation; technique; musicianship and style; artistry.</li>
<li>A juror’s mark is the average of the four. The entrant’s result is the average of the jurors’ marks, rounded to two decimal places.</li>
<li>Judging is anonymous. Jurors see the entry number, nomination, age group, programme and video only, never the name, school, teacher or country.</li>
<li>Jurors mark alone, do not confer, and do not see each other’s marks.</li>
<li>Every juror writes a comment for every entry they mark. Each entrant receives the jury’s marks and comments in a written jury report.</li>
<li>The jury’s marks are final. There is no appeal on marks; a mistake in how marks were added up will always be corrected.</li>
</ul>

<h2 id="conflicts">7. Conflicts of interest</h2>
<p>A juror does not mark an entrant they have a personal or teaching connection with. Pupils of jurors may still enter.</p>
<ul>
<li>A connection means: a current pupil, a pupil taught regularly in the last two years, a relative, or anyone the juror recognises and knows personally.</li>
<li>Each entrant names their teacher on the entry form. The organiser checks this against the jury before judging and removes that juror from the entry.</li>
<li>A juror who recognises an entrant while judging declares it in the jury room and does not mark that entry.</li>
<li>That entry’s result is then the average of the other jurors’ marks, so it is neither helped nor harmed.</li>
<li>Entrants, parents and teachers must not contact jurors about the competition. An entry may be withdrawn, without refund, if this rule is broken.</li>
</ul>

<h2 id="deadlines">8. Jury deadlines</h2>
<p>Jurors mark within a set marking period, normally three weeks. The organiser sees each juror’s progress and sends reminders.</p>
<ul>
<li>If a juror cannot finish, the organiser appoints a reserve juror of the same instrument, who marks every entry that juror had not marked.</li>
<li>If no reserve is available, results are worked out from the jurors who did mark, provided every entry has marks from at least two jurors.</li>
<li>Results are published only when every entry has been marked by at least two jurors.</li>
</ul>

<h2 id="small">9. Groups with few entries</h2>
<p>No group is cancelled because it has few entries. Awards go by points, not by places, so a group with two entries is judged exactly like a group with thirty.</p>
<ul>
<li>If a nomination receives fewer than five entries in total, the organiser may judge it with two jurors instead of three.</li>
<li>If a nomination receives no entries, it does not run in this edition.</li>
</ul>

<h2 id="awards">10. Awards and the Gala Concert</h2>
<p>Awards are given by result, in each nomination and age group. Several entrants can receive the same award.</p>
{table(['Award', 'Result out of 10'], [['Laureate, First Prize', '9.00 and above'], ['Laureate, Second Prize', '8.00 to 8.99'], ['Laureate, Third Prize', '7.00 to 7.99'], ['Diploma', '6.00 to 6.99'], ['Certificate of Participation', 'Below 6.00']])}
<ul>
<li>Every entrant receives their diploma or certificate with the jury report, on their private entry page, to save as PDF. Diplomas show the award, not the marks.</li>
<li>Laureates’ names, countries and awards are shown on the <a href="/laureates">laureates page</a> only with consent given on the entry form.</li>
<li>First Prize laureates are invited to perform at the Winners’ Gala Concert in London. The date and venue are announced with the results.</li>
<li>Travel to the Gala Concert is at the performer’s own cost unless the organiser announces support. A laureate who cannot attend keeps their award.</li>
</ul>

<h2 id="safeguarding">11. Safeguarding</h2>
<p>The organiser follows the Classical Saxophone Association’s written <a href="/safeguarding">safeguarding policy</a> for every entrant under 18.</p>
<ul>
<li>A parent or guardian makes the entry, gives consent and receives every message about it.</li>
<li>Videos are seen only by the jury and the organiser, and are never published without written permission.</li>
<li>Jurors never contact entrants; all contact goes through the organiser.</li>
<li>Anyone working with under-18s at the Gala Concert holds an enhanced DBS check.</li>
<li>Concerns go to the Designated Safeguarding Lead at {MAIL}. If a child is in immediate danger, call 999.</li>
</ul>

<h2 id="data">12. Personal data</h2>
<p>The organiser collects only what is needed to run the competition, and the jury never sees an entrant’s name. The <a href="/privacy">privacy notice</a> explains what is kept, why, who sees it and for how long.</p>

<h2 id="changes">13. Recordings, changes and contact</h2>
<ul>
<li>Entrants keep all rights in their recordings. The organiser may show a laureate’s video or the Gala Concert recording only with written permission, from a parent or guardian for an entrant under 18.</li>
<li>The organiser may change these rules before entries open. Once entries open, only changes that do not disadvantage any entrant are made, and they are announced on this website.</li>
<li>If the competition must be cancelled, every entry fee is refunded in full.</li>
<li>Questions: {MAIL}. The version of these rules on britishwoodwind.com is the one that applies.</li>
</ul>
"""
page('rules', 'Rules: British Woodwind Music Competition', 'The rules of the British Woodwind Music Competition: who can enter, age groups, video requirements, fee, judging, conflicts of interest, awards and safeguarding.',
     ['Competition', 'rules'], 'First edition, 2027. These rules apply to every entry. Questions: ' + MAIL + '.', rules,
     [('who', 'Who can enter'), ('video', 'Video'), ('enter', 'Entry and fee'), ('judging', 'Judging'), ('conflicts', 'Conflicts'), ('awards', 'Awards'), ('safeguarding', 'Safeguarding')])

# ---------------- privacy ----------------
privacy = f"""
<h2 id="who">Who we are</h2>
<p>The British Woodwind Music Competition is run by the Classical Saxophone Association, London (“we”). We decide how entrants’ data is used, so we are the data controller under UK data protection law (UK GDPR and the Data Protection Act 2018). Write to us about your data at {MAIL}.</p>

<h2 id="what">What we collect, why and for how long</h2>
{table(['What', 'Why', 'Who sees it', 'Kept for'], [
 ['Entrant’s name, date of birth, country, email, teacher; parent or guardian’s name for under-18s', 'To run the entry, check the age group and conflicts of interest, and send results', 'Organiser only', '12 months after the results'],
 ['Proof of age (photo or PDF)', 'To check the age group', 'Organiser only', 'Deleted as soon as it is checked'],
 ['Programme and video link', 'Judging', 'Organiser and the jury of that nomination, under the entry number only', '12 months after the results'],
 ['Reason for a fee waiver', 'To decide the request', 'Organiser only', 'Deleted with the entry'],
 ['Marks and comments', 'Results, diploma and jury report', 'Organiser and the entrant', '12 months after the results, by entry number'],
 ['Payment records', 'Accounts', 'Organiser and Stripe, our card payment provider', '6 years, as the law requires'],
 ['Laureates’ names, countries and awards', 'The laureates page', 'Public, only with consent given on the entry form', 'Kept as the competition’s record'],
 ['Email addresses on the “notify me” list', 'To tell you when entries open', 'Organiser only', 'Until you ask us to remove it'],
 ['Jurors’ names and emails', 'To run the jury', 'Organiser only; jurors’ names are published', 'Two years after their last edition'],
])}

<h2 id="basis">Our lawful basis</h2>
<ul>
<li><b>To run the entry you made</b> (contract): entry details, marks and comments, payment.</li>
<li><b>Our legitimate interests</b> in running a fair competition: checking age and conflicts of interest, keeping a record of results.</li>
<li><b>Consent</b>: showing a laureate’s name on the laureates page, and the “notify me” list. You can withdraw consent at any time by writing to {MAIL}.</li>
<li><b>Legal obligation</b>: keeping payment records.</li>
</ul>

<h2 id="children">Children</h2>
<p>For an entrant under 18, a parent or guardian makes the entry, gives consent and receives every message about it. Jurors never see a child’s name, school or country, and never contact entrants. Videos are seen only by the jury and the organiser and are never published without written permission. Read our <a href="/safeguarding">safeguarding policy</a>.</p>

<h2 id="processors">Services we use</h2>
<p>The website, database and emails run on Cloudflare, and card payments are taken by Stripe. They process data only on our instructions. Where they process data outside the UK, they do so with the safeguards UK law requires. We never sell data or share it for marketing.</p>

<h2 id="cookies">Cookies</h2>
<p>This website sets no advertising or tracking cookies. Jurors and the organiser get one login cookie when they sign in, which is needed for the jury room to work and ends when they log out or after 12 hours.</p>

<h2 id="rights">Your rights</h2>
<p>You can ask to see the data we hold about you or your child, to correct it, to delete it, to restrict or object to how we use it, or to withdraw consent. Write to {MAIL}; we reply within one month. If you are not happy with our answer, you can complain to the Information Commissioner’s Office at <a href="https://ico.org.uk/make-a-complaint/" rel="noopener">ico.org.uk</a>.</p>

<h2 id="updates">Changes</h2>
<p>We will post any change to this notice on this page. Last updated December 2026.</p>
"""
page('privacy', 'Privacy notice: British Woodwind Music Competition', 'How the British Woodwind Music Competition uses entrants’ personal data: what we collect, why, who sees it, how long we keep it and your rights.',
     ['Privacy', 'notice'], 'How we use the personal data of entrants, parents, jurors and visitors, under UK data protection law.', privacy)

# ---------------- safeguarding ----------------
safeguarding = f"""
<p class="note">If a child or adult is in immediate danger, call 999.</p>

<h2 id="commitment">Our commitment</h2>
<p>The Classical Saxophone Association is committed to safeguarding and promoting the welfare of children, young people and adults at risk who take part in its activities, including this competition. The welfare of children and adults at risk is always the first consideration. Every concern is taken seriously and answered promptly.</p>
<p>This page summarises the Association’s safeguarding policy as it applies to the competition. The policy applies to all trustees, jurors, volunteers and anyone else who helps to run the competition. The full policy is available on request.</p>

<h2 id="lead">Designated Safeguarding Lead</h2>
<p>The Designated Safeguarding Lead is the Chair of Trustees, Denis Patrickson. Contact: {MAIL}. If a concern is about the Designated Safeguarding Lead, it goes to another trustee of the Association through the same address, marked “for the trustees”.</p>

<h2 id="online">How the online competition protects young entrants</h2>
<ul>
<li>A parent or guardian makes the entry for anyone under 18, gives consent and receives every message about it.</li>
<li>Jurors see only an entry number, never a name, school or country, and never contact entrants. All contact goes through the organiser.</li>
<li>Videos are seen only by the jury and the organiser, and are never published or shared without written permission from a parent or guardian.</li>
<li>Photography and filming of under-18s at the Gala Concert take place only with prior written consent from a parent or carer.</li>
<li>Anyone working with under-18s at the Gala Concert holds an enhanced DBS check, and a young performer is not left alone with a single adult.</li>
<li>Jurors and volunteers are briefed on this policy and on expected standards of behaviour before they start.</li>
</ul>

<h2 id="concern">How to raise a concern</h2>
<p>If you are worried about the welfare of a child or adult connected with the competition, or someone tells you something that worries you:</p>
<ol>
<li>If anyone is in immediate danger, call 999 first.</li>
<li>Write down what was said or seen, as soon as you can, with the date and time.</li>
<li>Tell the Designated Safeguarding Lead at {MAIL} without delay, and within 24 hours.</li>
</ol>
<p>The Designated Safeguarding Lead decides whether to refer the concern to children’s social care, adult safeguarding services or the police, and keeps a confidential record. A serious incident is also reported to the Charity Commission. Information is shared only with those who need to know.</p>
<p>You can also get advice from the NSPCC helpline on 0808 800 5000. Children and young people can call Childline on 0800 1111.</p>

<h2 id="review">Review</h2>
<p>The trustees review the safeguarding policy at least once a year, after any change in the law or Charity Commission guidance, and after any safeguarding incident.</p>
"""
page('safeguarding', 'Safeguarding: British Woodwind Music Competition', 'How the British Woodwind Music Competition keeps children and young people safe, and how to raise a concern with the Designated Safeguarding Lead.',
     ['Safeguarding'], 'How the competition keeps children and young people safe, and how to raise a concern.', safeguarding)

# ---------------- laureates ----------------
laureates = """
<div id="lz"><p>Loading…</p></div>
<script>
{
const z = document.getElementById('lz');
fetch('/api/laureates').then(r => r.json()).then(d => {
  if (!d.published) { z.innerHTML = '<h2>Results are not published yet</h2><p>The laureates of the first edition will appear here in November 2027, after the jury has marked every entry. <a href="/#notify">Get notified</a> when entries open.</p>'; return; }
  if (!d.laureates.length) { z.innerHTML = '<p>No laureates to show yet.</p>'; return; }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const by = {};
  for (const l of d.laureates) (by[l.instrument] ||= []).push(l);
  z.className = 'laur';
  z.innerHTML = Object.entries(by).map(([inst, list]) => '<section><h3>' + esc(inst) + '</h3><ul class="rows">' + list.map(l => '<li class="row"><span class="d">Group ' + esc(l.group) + ', ' + esc(l.groupName) + '</span><span class="m">' + esc(l.name) + (l.country ? ', ' + esc(l.country) : '') + '</span><span class="d">' + esc(l.award.replace('Laureate, ', '')) + '</span></li>').join('') + '</ul></section>').join('');
}).catch(() => { z.innerHTML = '<p>The list could not be loaded. Please try again later.</p>'; });
}
</script>
"""
page('laureates', 'Laureates: British Woodwind Music Competition', 'Laureates of the British Woodwind Music Competition: First, Second and Third Prize winners in flute, clarinet and saxophone.',
     ['Laureates'], 'First, Second and Third Prize laureates by instrument and age group. Names are shown only with consent.', laureates)
print('pages written')
