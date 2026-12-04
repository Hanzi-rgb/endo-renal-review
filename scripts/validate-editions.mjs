import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const directory = new URL('../editions/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, directory), 'utf8'));
const requiredSections = [
  'physiology', 'pathophysiology', 'problem', 'question', 'methods',
  'findings', 'appraisal', 'implications',
];
const nonempty = value => typeof value === 'string' && Boolean(value.trim());
const { editions } = await read('index.json');
assert(Array.isArray(editions) && editions.length, 'List at least one edition');
const dates = new Set();
const ids = new Set();
for (const entry of editions) {
  const name = entry.date;
  assert(/^\d{4}-\d{2}-\d{2}$/.test(name), 'Use YYYY-MM-DD edition dates');
  const date = new Date(name);
  assert(date.getUTCDay() === 5 && date.toISOString().startsWith(name), `${name}: editions must be dated on a Friday`);
  assert(!dates.has(name), `${name}: duplicate manifest date`);
  dates.add(name);
  assert(['published', 'draft'].includes(entry.status), `${name}: expected published or draft status`);
  const issue = await read(`${name}.json`);
  assert.equal(issue.date, name, `${name}: file date does not match manifest`);
  assert(nonempty(issue.number), `${name}: edition number is required`);
  assert(Array.isArray(issue.articles) && issue.articles.length, `${name}: add at least one article`);
  assert(issue.articles.some(article => article.id === issue.featured && article.type === 'research'), `${name}: feature a research article from this edition`);
  for (const article of issue.articles) {
    const id = article.id;
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? '') && !ids.has(id), `${name}: invalid or duplicate article ID ${id}`);
    ids.add(id);
    assert(nonempty(article.title) && nonempty(article.summary), `${id}: add a title and summary`);
    assert(['endocrinology', 'nephrology', 'multidisciplinary'].includes(article.specialty), `${id}: invalid specialty`);
    assert(['research', 'guideline'].includes(article.type), `${id}: invalid type`);
    for (const key of requiredSections) assert(nonempty(article.sections?.[key]), `${id}: missing section ${key}`);
    assert(Array.isArray(article.sections.takeaways) && article.sections.takeaways.length && article.sections.takeaways.every(nonempty),
      `${id}: add practical takeaways`);
    if ('southAfrica' in article) assert(nonempty(article.southAfrica), `${id}: add a South African relevance note or omit the field`);
    assert(Array.isArray(article.references) && article.references.length, `${id}: add references`);
    for (const reference of article.references) {
      assert(nonempty(reference.citation) && /^10\.\d{4,9}\/\S+$/.test(reference.doi ?? ''), `${id}: invalid citation or DOI`);
    }
  }
}
for (const file of await readdir(directory)) {
  if (file.endsWith('.json') && file !== 'index.json') assert(dates.has(file.slice(0, -5)), `${file}: missing from the manifest`);
}
console.log(`Validated ${dates.size} editions and ${ids.size} briefs.`);
