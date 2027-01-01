// Para desactivar el filtro, quita el script level-filter.js de index.html.
window.initLevelFilter = function (rows, teamMap, onFilter) {
  const levelOf = row => teamMap[row.team_id]?.affiliation?.trim() || '';
  const counts = new Map();
  for (const row of rows) {
    const level = levelOf(row);
    if (level) counts.set(level, (counts.get(level) || 0) + 1);
  }
  if (counts.size < 2) return;

  const order = ['Principiante', 'Intermedio', 'Avanzado', 'Elite'];
  const levels = [...new Set([...order, ...counts.keys()])].filter(level => counts.has(level));
  const group = document.createElement('div');
  group.className = 'level-filter d-flex flex-wrap justify-content-center';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Filtrar equipos por nivel');
  group.innerHTML = `<style>
    .level-filter { gap: .4rem; margin-top: .9rem; }
    .level-filter .stats-btn {
      margin: 0;
      border-radius: 2rem;
      font-size: .78rem;
      font-weight: 500;
      padding: .38rem .8rem;
    }
    .level-filter .stats-btn[aria-pressed="true"] {
      background: #2563eb;
      border-color: #2563eb;
      color: white;
    }
    .level-filter button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .level-filter span { margin-left: .4rem; opacity: .8; font-variant-numeric: tabular-nums; }
    @media (prefers-reduced-motion: no-preference) {
      .level-filter .stats-btn:active { transform: scale(.96); }
      .level-filter .stats-btn[aria-pressed="true"] { transform: translateY(-2px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .level-filter .stats-btn { transition: none; }
    }
    @media (max-width: 576px) {
      .level-filter .stats-btn { font-size: .72rem; padding: .4rem .6rem; }
    }
  </style>`;

  for (const level of ['', ...levels]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'stats-btn';
    button.textContent = level || 'Todos';
    button.setAttribute('aria-pressed', String(!level));
    const count = document.createElement('span');
    count.textContent = level ? counts.get(level) : rows.length;
    button.append(count);
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      group.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      onFilter(level ? rows.filter(row => levelOf(row) === level) : rows);
    });
    group.append(button);
  }
  document.querySelector('.card-header .legend-inline').before(group);
};
