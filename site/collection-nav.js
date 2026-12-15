(() => {
  const mainTabs = [...document.querySelectorAll('.section-tabs [role="tab"]')];
  const subjectTabs = [...document.querySelectorAll('.subject-tab')];
  const panels = mainTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const groups = subjectTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectMain(id, updateHistory = false) {
    const index = mainTabs.findIndex(tab => tab.getAttribute('aria-controls') === id);
    const selected = index < 0 ? 0 : index;
    mainTabs.forEach((tab, position) => {
      tab.setAttribute('aria-selected', String(position === selected));
      tab.tabIndex = position === selected ? 0 : -1;
      panels[position].hidden = position !== selected;
    });
    panels[selected].scrollTop = 0;
    if (updateHistory && location.hash !== '#' + panels[selected].id) {
      history.pushState(null, '', '#' + panels[selected].id);
    }
  }

  function selectSubject(index, remember = false) {
    const selected = Number.isInteger(index) && index >= 0 && index < subjectTabs.length ? index : 0;
    subjectTabs.forEach((tab, position) => {
      tab.setAttribute('aria-selected', String(position === selected));
      tab.tabIndex = position === selected ? 0 : -1;
      groups[position].hidden = position !== selected;
    });
    document.getElementById('courses').scrollTop = 0;
    if (remember) {
      try { sessionStorage.setItem('coursework-subject', String(selected)); } catch { /* Browsing still works without storage. */ }
    }
  }

  function arrowKeys(event, tabs) {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    tabs[next].click();
    tabs[next].focus();
  }

  mainTabs.forEach(tab => {
    tab.addEventListener('click', event => {
      event.preventDefault();
      selectMain(tab.getAttribute('aria-controls'), true);
    });
    tab.addEventListener('keydown', event => {
      if (event.key === ' ') { event.preventDefault(); tab.click(); }
      else arrowKeys(event, mainTabs);
    });
  });
  subjectTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectSubject(index, true));
    tab.addEventListener('keydown', event => arrowKeys(event, subjectTabs));
  });
  const fromLocation = () => {
    const id = location.hash.slice(1);
    if (mainTabs.some(tab => tab.getAttribute('aria-controls') === id)) selectMain(id);
  };
  window.addEventListener('popstate', fromLocation);
  window.addEventListener('hashchange', fromLocation);
  let remembered = 0;
  try { remembered = Number(sessionStorage.getItem('coursework-subject')); } catch { /* Use the first subject. */ }
  selectSubject(remembered);
  selectMain('courses');
  fromLocation();
})();

// Two centered differences on the same binary image. These are illustrative
// filters, not the weights of the course classifier.
(() => {
  const panel = document.querySelector('.edge-study');
  if (!panel) return;
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const slider = panel.querySelector('input');
  const output = panel.querySelector('output');
  const side = 29;
  ctx.scale(2,2);
  function draw() {
    const degrees = Number(slider.value);
    const angles = [0,1,2].map(i => (degrees + 30 + i * 120) * Math.PI / 180);
    const value = (x,y) => Number(angles.every(a => (x-14)*Math.cos(a)+(y-14)*Math.sin(a) <= 6.4));
    ctx.clearRect(0,0,462,142);
    for (let row=0; row<side; row++) for (let col=0; col<side; col++) {
      const x = 19 + col*4, y = 2 + row*4;
      const pixel = value(col,row);
      // Color carries magnitude. A light dot marks a zero sample.
      const dx = Math.abs(value(col+1,row)-value(col-1,row));
      const dy = Math.abs(value(col,row+1)-value(col,row-1));
      [pixel,dx,dy].forEach((v,i) => {
        ctx.fillStyle = v ? ['#134666','#087e80','#bc541f'][i] : '#d4e4e9';
        const inset = v ? 0 : 1;
        ctx.fillRect(x+154*i+inset,y+inset,v?3.8:1.65,v?3.8:1.65);
      });
    }
    ctx.font = (panel.clientWidth < 395 ? '16px' : '14px') + ' "IBM Plex Sans", sans-serif';
    ctx.fillStyle = '#365464';
    ctx.textAlign = 'center';
    ['Input','Vertical edges','Horizontal edges'].forEach((label,i)=>ctx.fillText(label,77+154*i,137));
    output.textContent = degrees + '°';
    slider.setAttribute('aria-valuetext', degrees + ' degrees');
  }
  draw();
  document.fonts.ready.then(draw);
  let frame;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stop = () => cancelAnimationFrame(frame);
  for (const action of ['pointerdown','focus','input']) slider.addEventListener(action,stop);
  slider.addEventListener('input',draw);
  reduced.addEventListener('change',stop);
  if (!reduced.matches && panel.offsetWidth) {
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now-start)/2300);
      slider.value = 19+60*(1-Math.cos(t*Math.PI))/2;
      draw();
      if (t<1 && panel.offsetWidth) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
})();
