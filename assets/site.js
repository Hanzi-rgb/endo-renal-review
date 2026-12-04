const main = document.querySelector('main');
const theme = document.querySelector('#theme');
const titles = {
  endocrinology: 'Endocrinology', nephrology: 'Nephrology', paper: 'Paper of the Week',
  guidelines: 'Clinical guidelines', 'south-africa': 'South African clinical relevance',
  archive: 'Research archive', about: 'About the journal',
};
const sectionTitles = {
  physiology: 'Normal physiology', pathophysiology: 'Pathophysiology', problem: 'Clinical problem',
  question: 'Research question', methods: 'Study design and methodology', findings: 'Main findings',
  appraisal: 'Critical appraisal and limitations', implications: 'Clinical implications',
  takeaways: 'Practical take-home messages',
};
const descriptions = {
  endocrinology: 'Research on diabetes, metabolism and endocrine disease.',
  nephrology: 'Research on chronic kidney disease, kidney outcomes and renal care.',
  guidelines: 'Summaries of published guidance and the context in which it applies.',
  'south-africa': 'Considerations for applying international research in South African practice.',
};
const formatDate = new Intl.DateTimeFormat('en-ZA', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const date = value => `<time datetime="${escape(value)}">${formatDate.format(new Date(value))}</time>`;
const articleLink = article => `#article/${encodeURIComponent(article.id)}`;
const labels = { endocrinology: 'Endocrinology', nephrology: 'Nephrology', multidisciplinary: 'Endocrinology & Nephrology' };

theme.addEventListener('click', () => {
  const next = getComputedStyle(document.documentElement).colorScheme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('err-theme', next); } catch { /* Storage may be unavailable. */ }
  theme.setAttribute('aria-label', `Switch to ${next === 'dark' ? 'light' : 'dark'} mode`);
});

async function readJSON(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

function card(article) {
  return `<article class="card">
    <span class="tag">${escape(labels[article.specialty])}</span>
    <h3><a href="${articleLink(article)}">${escape(article.title)}</a></h3>
    <p>${escape(article.summary)}</p>
    <span class="date">${date(article.published)}</span>
  </article>`;
}
const cards = articles => `<div class="cards">${articles.map(card).join('')}</div>`;
const intro = (title, description = '') => `<div class="page-intro"><h1>${escape(title)}</h1>${description ? `<p>${escape(description)}</p>` : ''}</div>`;

function home(edition) {
  const featured = edition.articles.find(article => article.id === edition.featured);
  main.innerHTML = `
    <div class="issue-line"><span class="eyebrow">Latest weekly edition · ${escape(edition.number)}</span><span class="date">${date(edition.date)}</span></div>
    <section class="hero"><div class="hero-copy">
      <span class="eyebrow">Paper of the Week</span>
      <h1>${escape(featured.title)}</h1>
      <p>${escape(featured.summary)}</p>
      <a class="button" href="${articleLink(featured)}">Read the research brief <span aria-hidden="true">→</span></a>
    </div></section>
    <section><div class="section-heading"><h2>In this edition</h2><a class="text-link" href="#archive">Explore the archive →</a></div>
    ${cards(edition.articles)}</section>`;
}

function showArticle(article, section = '') {
  const headings = Object.entries(sectionTitles);
  main.innerHTML = `<article class="article">
    <a class="text-link" href="#archive">← Research archive</a>
    <div class="page-intro"><span class="eyebrow">${escape(section || labels[article.specialty])} · ${date(article.published)}</span>
    <h1>${escape(article.title)}</h1><p>${escape(article.summary)}</p></div>
    ${headings.map(([key, title]) => `<section><h2>${title}</h2>${
      key === 'takeaways'
        ? `<ul>${article.sections[key].map(item => `<li>${escape(item)}</li>`).join('')}</ul>`
        : `<p>${escape(article.sections[key])}</p>`
    }</section>`).join('')}
    ${article.southAfrica ? `<section><h2>South African clinical relevance</h2><p>${escape(article.southAfrica)}</p></section>` : ''}
    <section><h2>References</h2><ol>${article.references.map(reference => `<li>${escape(reference.citation)}
      <a class="text-link" href="https://doi.org/${escape(encodeURI(reference.doi))}">DOI ${escape(reference.doi)}</a></li>`).join('')}</ol></section>
  </article>`;
}

function archive(editions) {
  main.innerHTML = intro(titles.archive, 'Search research briefs across all published weekly editions.') + `
    <form class="filters" role="search">
      <label>Search <input type="search" name="q" placeholder="Try semaglutide or CKD"></label>
      <label>Specialty <select name="specialty"><option value="">All specialties</option>
        <option value="endocrinology">Endocrinology</option><option value="nephrology">Nephrology</option></select></label>
      <label>Edition <select name="edition"><option value="">All editions</option>
        ${editions.map(edition => `<option value="${escape(edition.date)}">${formatDate.format(new Date(edition.date))}</option>`).join('')}</select></label>
    </form><p class="muted" role="status" id="count"></p><div id="results"></div>`;
  const form = main.querySelector('form');
  const params = new URLSearchParams(location.hash.split('?')[1]);
  for (const name of ['q', 'specialty', 'edition']) {
    const field = form.elements.namedItem(name);
    field.value = params.get(name) || '';
    if (field.selectedIndex === -1) field.selectedIndex = 0;
  }
  function filter() {
    const values = new URLSearchParams(new FormData(form));
    for (const [key, value] of [...values]) if (!value) values.delete(key);
    const query = values.toString();
    history.replaceState(null, '', `#archive${query ? `?${query}` : ''}`);
    const terms = (values.get('q') || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    const specialty = values.get('specialty');
    const selectedEdition = values.get('edition');
    const groups = editions.filter(edition => !selectedEdition || edition.date === selectedEdition).map(edition => ({
      ...edition,
      articles: edition.articles.filter(article => {
        const searchable = [article.title, article.summary, labels[article.specialty], ...Object.values(article.sections),
          article.southAfrica, ...article.references.map(ref => `${ref.citation} ${ref.doi}`)].join(' ').toLowerCase();
        return (!specialty || article.specialty === specialty || article.specialty === 'multidisciplinary')
          && terms.every(term => searchable.includes(term));
      }),
    })).filter(edition => edition.articles.length);
    const count = groups.reduce((total, group) => total + group.articles.length, 0);
    main.querySelector('#count').textContent = count ? `${count} ${count === 1 ? 'brief' : 'briefs'}` : 'No briefs match your search.';
    main.querySelector('#results').innerHTML = groups.map(edition =>
      `<section class="issue"><h2>${date(edition.date)}</h2>${cards(edition.articles)}</section>`).join('');
  }
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  form.addEventListener('input', filter);
  filter();
}

function about() {
  main.innerHTML = `<div class="article">${intro(titles.about, 'The Endocrine & Renal Review is an independent educational publication covering endocrinology and nephrology.')}
    <section><h2>Editorial approach</h2><p>Friday editions summarise published research and guidelines. Briefs explain physiology, study methods, findings and limitations, and link back to the original sources. AI may assist with drafting. The homepage artwork is a generated illustration. Consult the cited publication to verify claims before relying on them.</p></section>
    <section><h2>South African context</h2><p>Clinical relevance notes consider local care pathways, access to medicines and monitoring, and the applicability of international evidence.</p></section>
    <section><h2>Educational medical disclaimer</h2><p>Content is intended for education. Patient care requires clinical judgment, current guidelines and local protocols.</p></section></div>`;
}

try {
  const manifest = await readJSON('../editions/index.json');
  const localDate = Object.fromEntries(new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
  const today = `${localDate.year}-${localDate.month}-${localDate.day}`;
  const editions = await Promise.all(manifest.editions
    .filter(entry => entry.status === 'published' && entry.date <= today)
    .sort((first, second) => second.date.localeCompare(first.date))
    .map(entry => readJSON(`../editions/${encodeURIComponent(entry.date)}.json`)));
  const articles = editions.flatMap(edition => edition.articles.map(article => {
    article.published = edition.date;
    return article;
  }));
  function render(event) {
    if (location.hash === '#main-content') {
      main.focus();
      return;
    }
    const [page = 'home', slug] = (location.hash.slice(1).split('?')[0] || 'home').split('/');
    document.title = `${titles[page] ? `${titles[page]} | ` : ''}The Endocrine & Renal Review`;
    document.querySelectorAll('nav a').forEach(link => {
      if (link.getAttribute('href') === `#${page}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (page === 'about') about();
    else if (page === 'archive') archive(editions);
    else if (page === 'home' && editions.length) home(editions[0]);
    else if (page === 'paper' && editions.length) showArticle(articles.find(article => article.id === editions[0].featured), titles.paper);
    else if (page === 'article') {
      const article = articles.find(entry => encodeURIComponent(entry.id) === slug);
      if (article) {
        showArticle(article);
        document.title = `${article.title} | The Endocrine & Renal Review`;
      } else main.innerHTML = intro('Brief unavailable', 'Browse the archive to find published briefs.');
    } else if (Object.hasOwn(descriptions, page)) {
      const matching = articles.filter(article => {
        if (page === 'guidelines') return article.type === 'guideline';
        if (page === 'south-africa') return Boolean(article.southAfrica);
        return article.specialty === page || article.specialty === 'multidisciplinary';
      });
      main.innerHTML = intro(titles[page], descriptions[page]) + (matching.length ? cards(matching) : '<p>No briefs have been published in this section yet.</p>');
    } else if (page === 'home' || page === 'paper') main.innerHTML = intro('No edition published yet');
    else main.innerHTML = intro('Page unavailable', 'Choose a section from the journal navigation.');
    if (event) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }
  window.addEventListener('hashchange', render);
  if (location.hash === '#main-content') history.replaceState(null, '', '#home');
  render();
} catch (error) {
  console.error(error);
  main.innerHTML = '<p role="alert">The journal could not load. Refresh the page to try again.</p>';
}
