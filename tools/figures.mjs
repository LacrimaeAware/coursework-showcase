import { readFile } from 'node:fs/promises';
import path from 'node:path';

// These public CSVs have one quoted label or ISO date and numeric columns.
// Refuse a layout change instead of silently plotting a different field.
const tables = {
  funding: ['kickstarter-funding/monthly-rmse.csv', 12, 'month', 'n', 'common', 'varying', 'without_counts', 'no_counts_five'],
  forecasts: ['bitcoin-forecasting/forecast-errors.csv', 459, 'date', 'tcn_up', 'actual_up', 'tcn_minus_zero_absolute_error'],
  sampling: ['systems-biology/late-readings.csv', 120, 'run', 'observations', 'below_10', 'at_least_60']
};

async function readTable(source, kind) {
  const [filename, expected, ...columns] = tables[kind];
  const csv = await readFile(path.join(source, 'assets', filename), 'utf8');
  const [header, ...rows] = csv.trim().split(/\r?\n/).map(line => line.split(',').map(v => v.replace(/^"|"$/g, '')));
  const positions = columns.map(label => header.indexOf(label));
  if (rows.length !== expected || positions.includes(-1)) throw new Error('Unexpected table layout: ' + filename);
  return rows.map(row => {
    const result = positions.map((index, i) => i ? Number(row[index]) : row[index]);
    if (row.length !== header.length || positions.some(i => !row[i]) || !/^[\w-]+$/.test(result[0]) ||
        !result.slice(1).every(Number.isFinite)) throw new Error('Unexpected value: ' + filename);
    return result;
  });
}

export async function withFigures(html, source, prefix) {
  const kind = html.match(/data-demo="(\w+)"/)?.[1];
  if (!kind && !html.includes('data-reading=')) return html;
  const rows = kind && kind !== 'snowflake' ? await readTable(source, kind) : null;
  const data = rows ? '<script type="application/json" id="study-data">' + JSON.stringify(rows) + '</script>' : '';
  return html.replace('</body>', data + '<script src="' + prefix + 'experiments.js" defer></script></body>');
}

// Small versions of the measured patterns in the project list.
export async function projectFigures(source) {
  const months = await readTable(source, 'funding');
  const forecasts = await readTable(source, 'forecasts');
  const survey = JSON.parse(await readFile(path.join(source, 'assets/gss-happiness/model-results.json'), 'utf8'));
  const { true_positive: tp, false_negative: fn, true_negative: tn, false_positive: fp } =
    survey.final_model.logistic_fitting_sample.confusion_matrix;
  const koch = await readFile(path.join(source, 'assets/koch-snowflake/koch-stages.svg'), 'utf8');
  const boundary = [...koch.matchAll(/<path d="([^"]+)"/g)].at(-1)[1];

  const svg = (content, frame = '0 0 150 100') => '<svg aria-hidden="true" class="work-graphic" viewBox="' + frame + '">' + content + '</svg>';
  const color = win => win ? '#1374af' : '#bb511e';
  return {
    'kickstarter-funding': svg('<path d="M2 50H148" stroke="#98adba"/>' + months.map((row, i) => {
      const delta = row[4] - row[5], x = 9 + i * 12, y = (50 - delta * 3000).toFixed(2);
      return '<g stroke="' + color(delta > 0) + '" fill="' + color(delta > 0) + '"><path stroke-width="2" d="M' + x + ' 50V' + y + '"/><circle cx="' + x + '" cy="' + y + '" r="3"/></g>';
    }).join('')),
    'bitcoin-forecasting': svg(forecasts.map(([, predicted, actual], i) =>
      '<rect x="' + (i % 27 * 5 + 7) + '" y="' + (Math.floor(i / 27) * 5 + 8) + '" width="4" height="4" fill="' + color(predicted === actual) + '"/>').join('')),
    'gss-happiness': svg([tp / (tp + fn), tn / (tn + fp)].map((fraction, i) =>
      '<circle cx="' + (39 + i * 72) + '" cy="50" r="27" fill="none" stroke="#dde8ed" stroke-width="10"/>' +
      '<circle cx="' + (39 + i * 72) + '" cy="50" r="27" fill="none" stroke="#1374af" stroke-width="10" stroke-dasharray="' +
      (fraction * 54 * Math.PI).toFixed(2) + ' 170" transform="rotate(-90 ' + (39 + i * 72) + ' 50)"/>').join('')),
    'koch-snowflake': svg('<path fill="#12789b" d="' + boundary + '"/>', '442.5 370 375 250')
  };
}

// The subject selector changes both the short example and the course list.
const dot = (x, y, r = 2.5) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
const line = d => '<path d="' + d + '"/>';
const dots = points => points.map(([x,y]) => dot(x,y)).join('');
const palette = ['#10688e','#275695','#117362','#914823'];
const nodes = line('M7 8L20 6L33 20L20 20L7 32L20 34L33 20L20 6L7 32M7 8L20 20L7 20L20 34') +
  dots([[7,8],[7,20],[7,32],[20,6],[20,20],[20,34],[33,20]]);
const bars = line('M5 8V34H35M10 28V23H15V28ZM21 28V9H26V28ZM31 28V16H36V28Z');
const lens = dot(16,16,10)+line('M23 23L34 34M10 16H22M16 10V22');
const chat = line('M5 6H35V26H17L9 33V26H5ZM11 13H29M11 19H24');
const wave = line('M3 20H37M6 30C9 30 10 7 16 7S24 33 29 33Q33 33 35 21');
const graph = line('M6 5V34H36M10 29Q20 28 23 20T35 6');
const mesh = line('M5 14L20 6L35 14V28L20 36L5 28ZM5 14L20 22L35 14M20 22V36');
const code = line('M13 10L3 20L13 30M27 10L37 20L27 30M24 5L16 35');
const atom = [0,60,120].map(a=>'<ellipse cx="20" cy="20" rx="17" ry="6.7" transform="rotate('+a+' 20 20)"/>').join('')+dot(20,20,1.4);
const axis = line('M8 5V33H36M9 12L27 6L34 23L16 29ZM9 12L34 23');
const helix = line('M10 3C10 20 30 20 30 37M30 3C30 20 10 20 10 37M11 7H29M14 13H26M14 27H26M11 33H29');
const people = dot(20,12,4.5)+dot(7,18,3)+dot(33,18,3)+line('M11 33V29Q11 21 20 21T29 29V33M3 32V29Q3 24 8 24M37 32V29Q37 24 32 24');
const symbols = {
  'deep-learning':nodes, 'dealing-with-data':bars,'systems-biology':helix,'programming-concepts':code,
  java:line('M5 17H29V22Q29 32 17 32T5 22ZM29 19H33Q40 24 28 26M5 36H32M13 13C7 8 17 7 13 3M21 13C15 8 25 7 21 3'),
  'data-structures':line('M20 12V20M6 27V20H34V27M20 20V27M16 4H24V12H16ZM2 27H10V35H2ZM16 27H24V35H16ZM30 27H38V35H30Z'),
  statistics:bars, trigonometry:dot(20,20,15)+line('M20 20L31 10V20ZM3 20H37M20 3V37'),
  'calculus-1':graph+line('M14 33L31 7'), 'calculus-2':graph+line('M14 29V34M19 26V34M24 18V34M29 10V34M34 7V34'),
  'calculus-3':mesh,'discrete-math':line('M19 5L5 16L11 33H30L35 16L19 5L30 33L5 16L35 16L11 33Z')+dots([[19,5],[5,16],[11,33],[30,33],[35,16]]),
  'intro-linear-algebra':line('M12 4H6V36H12M28 4H34V36H28M14 11V17M25 23V29')+dot(25,14,2.6)+dot(15,26,2.6),
  'linear-algebra':axis, 'number-theory':Array.from({length:4},(_,i)=>Array.from({length:i+1},(_,j)=>dot(20+9*j-i*4.5,6+i*9,2.1)).join('')).join(''),
  'math-seminar':[0,60,120].map(a=>'<path transform="rotate('+a+' 20 20)" d="M20 3V37M15 7L20 12L25 7M15 33L20 28L25 33"/>').join(''),
  ode:wave+line('M9 4V36'), 'probability-1':line('M3 33H37M3 30Q10 30 14 16T20 5Q23 5 26 16T37 30'),
  'probability-2':line('M7 9L31 20L7 31M7 6Q19 -2 31 17M7 34Q19 42 31 23')+dots([[7,9],[7,31],[31,20]]),
  'linear-models':line('M4 33L36 7')+dots([[8,24],[18,28],[15,16],[29,19],[26,7]]),
  anatomy:line('M20 35C-12 13 11 -1 20 12C29 -1 52 13 20 35ZM5 19H13L17 13L22 25L26 19H35'),
  'anatomy-lab':lens, chemistry:atom,'chemistry-lab':line('M14 5H26M16 5V16L6 32Q5 35 8 35H32Q35 35 34 32L24 16V5M12 23H28')+dot(17,29,1),
  'human-development':people,anthropology:dot(20,20,16)+line('M4 20H36M8 10Q20 16 32 10M8 30Q20 24 32 30M20 4Q5 20 20 36Q35 20 20 4'),
  'spanish-1':chat, 'spanish-1-lab':wave, 'spanish-2':chat+line('M19 31H30L35 36V30'),
  'spanish-2-lab':wave+line('M8 10V30M32 10V30'), speech:line('M14 10A6 6 0 0 1 26 10V19A6 6 0 0 1 14 19ZM9 17V19A11 11 0 0 0 31 19V17M20 30V36M14 36H26'),
  'philosophical-reasoning':dot(14,20,11)+dot(26,20,11), 'eastern-philosophy':dot(20,20,16)+line('M20 4A8 8 0 0 1 20 20A8 8 0 0 0 20 36')+dot(20,12,1.2)+dot(20,28,1.2)
};
export function courseIcon(id, group) {
  if (!symbols[id]) throw new Error('Missing course illustration for ' + id);
  return '<svg class="course-symbol" aria-hidden="true" viewBox="0 0 40 40" stroke="'+palette[group]+'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none">'+symbols[id]+'</svg>';
}

function duality() {
  const rays = Array.from({length:60},(_,i)=>'<path d="M0 -59V-'+(i%5?63:70)+'" transform="rotate('+i*6+')"/>').join('');
  return '<g transform="translate(100 75)"><g stroke="#bf763f" stroke-width="1.2">'+rays+'</g><g class="turning-ink"><circle r="53" fill="#f4e3cb" stroke="#143749"/><path fill="#143749" d="M0 -53A53 53 0 0 0 0 53A26.5 26.5 0 0 0 0 0A26.5 26.5 0 0 1 0 -53"/><circle cy="-26.5" r="7" fill="#143749"/><circle cy="26.5" r="7" fill="#f4e3cb"/></g></g>';
}
function balance() {
  return '<g stroke="#143749" stroke-width="2" fill="none"><path d="M4 57Q100 97 196 57M100 77L72 120H128Z"/><g class="balance-beam"><path d="M18 36L182 66"/><circle cx="52" cy="25" r="17" fill="#ce783d"/><circle cx="154" cy="46" r="14" fill="#178489"/></g><path d="M36 120H164M66 128H134" stroke="#9ebac0"/></g>';
}
const essayArt = (slug, art) => '<svg class="work-graphic essay-art art-'+slug+'" aria-hidden="true" viewBox="0 0 200 150">'+art+'</svg>';
export const writingFigures = {
  'eastern-philosophy':essayArt('duality',duality()),
  'holism-speech':essayArt('balance',balance())
};
function impulse() {
  const samples = Array.from({length:122},(_,i)=>{
    const x=6+i*3.2, y=104-88*Math.exp(-Math.pow((x-175)/19,2))+22*Math.exp(-Math.pow((x-218)/28,2));
    return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
  }).join('');
  return '<svg viewBox="0 0 400 154" aria-hidden="true" class="impulse"><path d="M4 104H396" stroke="#7da7af" stroke-dasharray="3 5"/><path d="'+samples+'L393 104H6Z" fill="#dff2ec"/><path d="'+samples+'" fill="none" stroke="#15816f" stroke-width="3" class="nerve-wave" pathLength="1"/><circle r="5" cx="175" cy="18" fill="#b95725"/></svg>';
}

export function feature(subject) {
  const stories = [
    ['What does a filter see?', 'Rotate the triangle and watch how two filters pick up different edges.', 'How convolution works', 'courses/deep-learning/03-convolution.html',
      '<div class="edge-study"><canvas width="924" height="284" role="img" aria-label="A triangle and two edge maps. One filter responds to left-to-right changes in brightness, the other to changes from top to bottom."></canvas><label>Rotate <input type="range" min="0" max="120" value="19" aria-label="Triangle rotation in degrees"><output>19°</output></label></div>'],
    ['How long is a snowflake’s edge?', 'Every step replaces a segment with four shorter ones. The area approaches a limit as the perimeter grows.', 'The Koch construction', 'projects/koch-snowflake/index.html','<div data-demo="snowflake" hidden></div>'],
    ['How does a nerve send a signal?', 'A brief change in voltage travels along a nerve cell. In a reflex, that signal can set a muscle in motion.', 'Neurons and reflexes', 'courses/anatomy/index.html#topic-5',impulse()],
    ['Can words capture opposites?', 'An essay on the limits of language, from the interplay of yin and yang to the puzzles of Zen kōans.', 'Read the essay', 'essays/eastern-philosophy/index.html',essayArt('duality',duality())]
  ];
  const [title,body,label,url,art]=stories[subject];
  return '<div class="opening"><div><h2>'+title+'</h2><p>'+body+'</p><a href="'+url+'">'+label+'</a></div><div class="subject-figure">'+art+'</div></div>';
}
