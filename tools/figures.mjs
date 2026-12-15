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
