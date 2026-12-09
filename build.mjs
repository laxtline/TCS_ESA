import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false, linkify: true });
const root = 'https://github.com/Arjunpolen/TCS-NQT-PYQ-QUESTIONS';
const commit = fs.readFileSync('content/SOURCE-COMMIT', 'utf8').trim();
const papers = 'Full Length NQT Question Papers';
const coding = 'Programming-PYQs';
const sources = [
  ['papers', 'morning-2024', '2024 Morning Shift', papers + '/2024-MorningShift.md'],
  ...Array.from({ length: 10 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0');
    return ['papers', 'paper-' + number, 'Practice Paper ' + number, papers + '/paper-' + number + '.md'];
  }),
  ['coding', 'verified', 'Verified Programming PYQs', coding + '/Verified-Programming-PYQs.md'],
  ['coding', 'dsa-easy', 'Easy DSA Patterns', coding + '/DSA-Patterns(EASY).md'],
  ['coding', 'dsa-hard', 'Advanced DSA Patterns', coding + '/Dsa-Patterns(HARD).md'],
  ['aptitude', 'fundamentals', 'Aptitude & CS Fundamentals', 'Aptitude-CS-Fundamentals.md'],
  ['interview', 'hr', 'HR Interview Questions', 'HR-Questions.md'],
  ['about', 'repository', 'About the Repository', 'README.md'],
];

function splitDocument(text, id, category) {
  const lines = text.split(/\r?\n/);
  const tokens = markdown.parse(text, {});
  const boundaries = [{ start: 0, end: 0, heading: '', type: 'intro' }];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== 'heading_open' || token.level !== 0) continue;
    const heading = tokens[index + 1].content.trim();
    const isQuestion = category === 'coding' || category === 'interview'
      ? /^(?:Q)?\d+[.:)]\s/i.test(heading) && (id === 'dsa-hard' ? token.tag === 'h3' : token.tag === 'h2')
      : /^Question\s+\d+/i.test(heading) && token.tag === 'h3';
    const isSection = token.tag === 'h2' && ['papers', 'aptitude'].includes(category);
    if (isQuestion || isSection) {
      boundaries.push({ start: token.map[0], end: token.map[1], heading, type: isQuestion ? 'question' : 'section' });
    }
  }

  let section = '';
  return boundaries.flatMap((boundary, index) => {
    const body = lines.slice(boundary.end, boundaries[index + 1]?.start ?? lines.length).join('\n').trim();
    if (boundary.type === 'section') section = boundary.heading;
    if (!body && !boundary.heading) return [];
    return [{ ...boundary, body, section }];
  });
}

function displaySection(section) {
  return section.replace(/^SECTION \d+:\s*/i, '').replace(/[A-Z]{2,}/g, word =>
    ['AI', 'ML', 'CS'].includes(word) ? word : word[0] + word.slice(1).toLowerCase()
  ).trim();
}

function displayQuestion(heading, body) {
  if (!/^Question\s+\d+$/i.test(heading)) return heading.replace(/\s*■\s*VERIFIED PYQ/i, '');
  const firstLine = body.split('\n').find(line => line.trim())?.trim();
  if (!firstLine) return heading;
  const preview = firstLine.replace(/^#+\s*/, '').replace(/\*\*/g, '');
  return preview.length > 106 ? preview.slice(0, 103).trimEnd() + '…' : preview;
}

function renderQuestion(body, category, id) {
  const lines = body.split('\n');
  const tokens = markdown.parse(body, {});
  const solutionMarker = /^\s*(?:(?:\*\*|__|#{2,6}\s+)(?:Answer|Solution|Explanation|Hint)(?:s)?\b|(?:Answer|Solution|Explanation|Hint)\s*:|FUB\s*[–—-]\s*Answer\b)/i;
  const codeBlocks = tokens.filter(token => token.type === 'fence' || token.type === 'code_block');
  const markedSolution = lines.findIndex((line, index) => solutionMarker.test(line) &&
    !codeBlocks.some(token => index >= token.map[0] && index < token.map[1]));
  const codingSolution = id === 'dsa-easy' ? codeBlocks[0]?.map[0] :
    id === 'dsa-hard' ? tokens.find(token => token.type === 'heading_open' &&
      /^###\s*(?:Java|C\+\+|Python|JavaScript)\s*$/i.test(lines[token.map[0]]))?.map[0] : undefined;
  const cut = category === 'interview' ? 0 :
    Math.min(markedSolution < 0 ? lines.length : markedSolution, codingSolution ?? lines.length);
  const prompt = markdown.render(lines.slice(0, cut).join('\n')).replace(/✓/g, '<span class="answer-tick">✓</span>');
  const answer = markdown.render(lines.slice(cut).join('\n'));
  const marked = prompt.includes('answer-tick');
  const label = category === 'interview' ? 'Show sample answer' : category === 'coding' ? 'Show hints or solutions' : 'Show answer';
  return prompt + (answer || marked ? '<details class="answer"><summary>' + label + '</summary>' +
    (answer || '<p>Look for the check mark beside the correct choice.</p>') + '</details>' : '');
}

const documents = sources.map(([category, id, title, file]) => {
  const original = fs.readFileSync(path.join('content', file), 'utf8').replaceAll('\r\n', '\n');
  const blocks = splitDocument(original, id, category).map(({ type, heading, body, section }, index) => ({
    id: id + '-' + (index + 1),
    type,
    heading,
    title: type === 'question' ? displayQuestion(heading, body) : displaySection(heading),
    section: displaySection(section),
    text: type === 'question' ? (heading + ' ' + body).replace(/\s+/g, ' ') : '',
    html: type === 'question' ? renderQuestion(body, category, id) : markdown.render(body),
  }));
  return { id, title, category, source: root + '/blob/' + commit + '/' + file.split('/').map(encodeURIComponent).join('/'), blocks };
});

const tracked = fs.readdirSync('content', { recursive: true }).filter(file => file.endsWith('.md'));
if (tracked.length !== documents.length) throw new Error('Every source Markdown file must be registered.');
if (documents.some(doc => doc.category !== 'about' && !doc.blocks.some(block => block.type === 'question'))) {
  throw new Error('A collection has no detected questions.');
}
fs.writeFileSync('dist/library.js', 'window.NQT_LIBRARY = ' + JSON.stringify(documents) + ';\n');
console.log(documents.length + ' documents and ' + documents.flatMap(doc => doc.blocks).filter(block => block.type === 'question').length + ' question entries.');
