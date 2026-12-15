(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Each project section has its own shareable URL. With scripts disabled or
  // when printed, the original article is available from beginning to end.
  function sections() {
    const chapters = [...document.querySelectorAll('[data-reading]')];
    if (!chapters.length) return;
    const bar = document.createElement('nav');
    bar.className = 'reading-nav';
    bar.setAttribute('aria-label', 'Study sections');
    const parts = chapters.map(chapter => {
      const id = chapter.id || chapter.getAttribute('aria-labelledby');
      const link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = chapter.dataset.reading;
      bar.append(link);
      const nodes = [chapter];
      let next = chapter.nextElementSibling;
      while (next && !next.hasAttribute('data-reading') && !next.matches('.analysis-note')) {
        nodes.push(next);
        next = next.nextElementSibling;
      }
      return { id, link, nodes };
    });
    chapters[0].before(bar);
    const next = document.createElement('a');
    next.className = 'continue-study';
    parts.at(-1).nodes.at(-1).after(next);
    function activate() {
      const target = document.getElementById(location.hash.slice(1));
      const selected = parts.find(part => part.nodes.some(node => target && node.contains(target))) || parts[0];
      const following = parts[parts.indexOf(selected) + 1];
      next.hidden = !following;
      if (following) {
        next.href = '#' + following.id;
        next.textContent = 'Next · ' + following.link.textContent;
      }
      for (const part of parts) {
        if (part === selected) part.link.setAttribute('aria-current', 'location');
        else part.link.removeAttribute('aria-current');
        for (const node of part.nodes) node.toggleAttribute('data-inactive', part !== selected);
      }
      if (target && selected.nodes.some(node => node.contains(target))) {
        requestAnimationFrame(() => {
          if (target.id === selected.id) bar.scrollIntoView({ block: 'start', behavior: 'instant' });
          else target.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
      }
    }
    activate();
    window.addEventListener('hashchange', activate);
  }

  function snowflake(container) {
    container.innerHTML = `
      <svg class="koch" role="img" viewBox="-166 -146 332 292" aria-label="Koch snowflake construction">
        <g fill="none" stroke="#9db6cb" stroke-width="0.75" stroke-dasharray="2.5 4">
          <circle r="136"/><path d="M0 -145 V145 M-126 72.75 126 -72.75 M126 72.75 -126 -72.75"/>
        </g>
        <g class="layers" stroke-linejoin="round"></g>
      </svg>
      <div class="construction">
        <button type="button" class="play-build">Replay</button>
        <input type="range" aria-label="Number of refinements" min="0" max="5" step="1" value="4">
        <output></output>
      </div>`;
    const slider = container.querySelector('input');
    const replay = container.querySelector('button');
    const label = container.querySelector('output');
    const layers = container.querySelector('.layers');
    const points = [[[0, -136], [68 * Math.sqrt(3), 68], [-68 * Math.sqrt(3), 68]]];
    const colors = ['#113e63', '#106b91', '#148ba1', '#32afbc', '#7bd3cf', '#b6e7dd'];
    const edges = [];
    function refine(vertices, phase) {
      return vertices.flatMap(([x, y], i) => {
        const [endX, endY] = vertices[(i + 1) % vertices.length];
        const dx = (endX - x) / 3, dy = (endY - y) / 3;
        const height = Math.sqrt(3) * phase / 2;
        return [[x, y], [x + dx, y + dy],
          [x + dx * 1.5 + dy * height, y + dy * 1.5 - dx * height],
          [x + dx * 2, y + dy * 2]];
      });
    }
    const outline = vertices => vertices.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
    for (let step = 0; step <= 5; step++) {
      if (step) points.push(refine(points[step - 1], 1));
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      shape.setAttribute('points', outline(points[step]));
      shape.setAttribute('fill', colors[step]);
      shape.setAttribute('stroke', '#fff');
      shape.setAttribute('stroke-width', step < 3 ? '1.3' : '0.6');
      layers.prepend(shape);
      edges.push(shape);
    }

    let frame;
    function stage(n, phase = 1) {
      edges.forEach((edge, i) => {
        edge.style.display = i <= n ? '' : 'none';
        if (i === n && n > 0) edge.setAttribute('points', outline(phase < 1 ? refine(points[n - 1], phase) : points[n]));
      });
      slider.value = n;
      label.textContent = 'Step ' + n + ' · ' + points[n].length.toLocaleString('en-US') + ' edges';
      slider.setAttribute('aria-valuetext', label.textContent);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = null;
      replay.textContent = 'Replay';
      stage(Number(slider.value));
    }
    function play() {
      if (frame) { stop(); return; }
      replay.textContent = 'Pause';
      const then = performance.now();
      function tick(now) {
        const time = Math.max(0, (now - then) / 790);
        const current = Math.min(4, Math.floor(time + .65));
        const t = Math.min(1, (time + .65 - current) * 1.8);
        stage(current, reduced.matches ? 1 : 1 - (1 - t) ** 3);
        if (time < 4) frame = requestAnimationFrame(tick);
        else stop();
      }
      frame = requestAnimationFrame(tick);
    }
    slider.addEventListener('input', stop);
    replay.addEventListener('click', play);
    stage(4);
    if (!reduced.matches && !location.hash && !container.closest('.course-group')) play();
    reduced.addEventListener('change', stop);
    container.hidden = false;
  }

  // Buttons in plots use one tab stop. Arrow keys move among individual
  // records; pointer users can inspect a record by hovering or tapping it.
  function pointPicker(plot, points, inspect, cols) {
    let current = 0;
    function show(i) {
      points[current].tabIndex = -1;
      points[current].classList.remove('chosen');
      current = i;
      points[i].tabIndex = 0;
      points[i].classList.add('chosen');
      inspect(i);
    }
    points.forEach((point, i) => {
      point.type = 'button';
      point.tabIndex = -1;
      point.addEventListener('click', () => show(i));
      point.addEventListener('pointerenter', () => { if (!plot.contains(document.activeElement)) show(i); });
      point.addEventListener('focus', () => show(i));
    });
    plot.addEventListener('keydown', event => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: cols, ArrowUp: -cols }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      points[Math.min(points.length - 1, Math.max(0, current + step))].focus();
    });
    show(0);
    return () => show(current);
  }

  function chart(container, title, note, options, prompt) {
    container.innerHTML = `
      <div class="chart-area"><strong class="chart-title"></strong>
        <div class="plot" role="group"></div>
        <div class="point-reading" aria-live="polite" aria-atomic="true"></div>
      </div>
      <div class="chart-side">
        <div class="chart-prompt"></div>
        <div class="chart-options" role="group"></div>
        <div class="chart-answer" aria-live="polite" aria-atomic="true"></div>
        <div class="chart-hint"></div>
      </div>`;
    const get = name => container.querySelector('.' + name);
    get('chart-title').textContent = title;
    get('chart-prompt').textContent = prompt;
    get('chart-hint').textContent = note;
    get('plot').setAttribute('aria-label', title + '. Use the arrow keys to inspect each observation.');
    get('chart-options').setAttribute('aria-label', prompt);
    const buttons = options.map(label => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      get('chart-options').append(button);
      return button;
    });
    function start(render) {
      function choose(i) {
        buttons.forEach((b, index) => b.setAttribute('aria-pressed', String(index === i)));
        render(i);
      }
      buttons.forEach((button, i) => button.addEventListener('click', () => choose(i)));
      choose(0);
      container.hidden = false;
    }
    return { plot: get('plot'), detail: get('point-reading'), answer: get('chart-answer'), start };
  }
  function funding(container, rows) {
    const { plot, detail, answer, start } = chart(container, 'Reduction in error from fitting five slopes',
      'Select a month to compare RMSE. A point above zero means five slopes reduced error.',
      ['Include', 'Withhold'], 'Final backer and update counts');
    let active = 0;
    const gain = row => row[2 + active * 2] - row[3 + active * 2];
    const bars = rows.map(([month]) => {
      const button = document.createElement('button');
      button.innerHTML = '<span class="stem"></span><span class="month">' + month + '</span>';
      plot.append(button);
      return button;
    });
    const refresh = pointPicker(plot, bars, i => {
      const row = rows[i];
      detail.innerHTML = '<b>' + row[0] + ' · ' + row[1] + ' campaigns</b><br>One slope ' +
        row[2 + active * 2].toFixed(4) + ' &nbsp; Five slopes ' + row[3 + active * 2].toFixed(4);
    }, 1);
    start(index => {
      active = index;
      let helped = 0;
      bars.forEach((b, i) => {
        const diff = gain(rows[i]);
        if (diff > 0) helped++;
        b.classList.toggle('negative', diff < 0);
        b.style.setProperty('--gain', (diff / .018 * 50) + '%');
        b.setAttribute('aria-label', rows[i][0] + ', five slopes ' + (diff > 0 ? 'lower' : 'higher') + ' by ' + Math.abs(diff).toFixed(5));
      });
      const prefix = index ? 'Without the final counts' : 'With the final counts';
      answer.innerHTML = prefix + ', fitting a slope for each category reduced error in <strong>' + helped + ' of ' + rows.length + ' months.</strong>';
      refresh();
    });
  }

  function matrix(plot, count) {
    return Array.from({ length: count }, () => {
      const mark = document.createElement('button');
      plot.append(mark);
      return mark;
    });
  }

  function forecasts(container, rows) {
    const { plot, detail, answer, start } = chart(container, 'Seven-day forecasts in date order',
      'Pick a date. Read across each row, starting on January 22, 2025. The outcomes are only known after the forecast.',
      ['Direction', 'Absolute error'], 'How should the forecast be scored?');
    const marks = matrix(plot, rows.length);
    const dateText = date => new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric', day: 'numeric' });
    const change = flag => flag ? 'rise' : 'fall';
    const info = ([date, forecast, actual, diff]) => [
      dateText(date) + ' · Predicted ' + change(forecast) + ', observed ' + change(actual),
      (diff < 0 ? 'TCN' : 'Zero') + ' closer by ' + Math.abs(diff).toFixed(5) + ' log-return units'
    ];
    marks.forEach((mark, i) => mark.setAttribute('aria-label', info(rows[i]).join('. ')));
    pointPicker(plot, marks, i => {
      const [first, second] = info(rows[i]);
      detail.innerHTML = '<b>' + first + '</b><br>' + second;
    }, 27);
    start(index => {
      let wins = 0;
      marks.forEach((button, i) => {
        const [, forecast, actual, diff] = rows[i];
        const win = index ? diff < 0 : forecast === actual;
        wins += Number(win);
        button.className = (button.classList.contains('chosen') ? 'chosen ' : '') + (win ? 'wins' : 'misses');
      });
      const labels = index ? ['TCN closer', 'Zero closer'] : ['Right direction', 'Wrong direction'];
      answer.innerHTML = '<span class="wins">' + labels[0] + ' <b>' + wins + '</b></span>' +
        '<span class="misses">' + labels[1] + ' <b>' + (rows.length - wins) + '</b></span>' +
        (index ? 'A correct sign can still come with a large error.' : 'The network predicted a rise on ' + rows.filter(row => row[1]).length + ' dates.');
    });
  }

  function sampling(container, rows) {
    const { plot, detail, answer, start } = chart(container, 'One dot for each simulated path',
      'Low means below 10. High means 60 or more. Select a path to see how many readings fell in between.',
      ['All', 'Both', 'Low only', 'High only'], 'Which ranges did a path visit?');
    const labels = ['', 'Both ranges', 'Low range only', 'High range only'];
    const groups = rows.map(([, , low, high]) => low && high ? 1 : low ? 2 : 3);
    const marks = matrix(plot, rows.length);
    const describe = ([run, n, low, high]) => [
      'Path ' + run + ' · ' + n + ' readings',
      low + ' below 10, ' + (n - low - high) + ' from 10 to 59, ' + high + ' at 60 or more'
    ];
    marks.forEach((mark, i) => {
      mark.className = 'group-' + groups[i];
      mark.setAttribute('aria-label', describe(rows[i]).join('. '));
    });
    const refresh = pointPicker(plot, marks, i => {
      const [first, second] = describe(rows[i]);
      detail.innerHTML = '<b>' + first + '</b><br>' + second;
    }, 15);
    start(filter => {
      marks.forEach((mark, i) => mark.classList.toggle('muted', !!filter && groups[i] !== filter));
      answer.innerHTML = labels.map((label, group) => group && (!filter || group === filter)
        ? '<span class="group-' + group + '">' + label + '<b>' + groups.filter(g => g === group).length + '</b></span>' : '').join('');
      if (filter) marks[groups.indexOf(filter)].click();
      else refresh();
    });
  }

  sections();
  const demo = document.querySelector('[data-demo]');
  if (demo) {
    const data = document.getElementById('study-data');
    const draw = { snowflake, funding, forecasts, sampling }[demo.dataset.demo];
    draw(demo, data ? JSON.parse(data.textContent) : []);
  }
})();
