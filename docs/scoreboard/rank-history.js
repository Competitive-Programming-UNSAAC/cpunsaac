// Solo los problemas resueltos cambian el puntaje ICPC.
function buildRankHistory(rows, contest) {
  const [hours, minutes] = (contest.duration || '0:00').split(':').map(Number);
  const duration = hours * 60 + minutes;
  const teams = rows.map(row => ({
    id: row.team_id,
    solves: row.problems.filter(p => p.solved && Number.isFinite(p.time))
      .sort((a, b) => a.time - b.time),
    solved: 0,
    penalty: 0,
  }));
  const lastSolve = Math.max(0, ...teams.map(team => team.solves.at(-1)?.time ?? 0));
  const end = Math.max(duration, lastSolve, 1);
  const history = [];
  let standings = [];

  // En caso de empate se comparan los tiempos de aceptación desde el más reciente.
  function compare(a, b) {
    const score = b.solved - a.solved || a.penalty - b.penalty;
    if (score) return score;
    for (let i = a.solved - 1; i >= 0; i--) {
      const difference = a.solves[i].time - b.solves[i].time;
      if (difference) return difference;
    }
    return 0;
  }

  for (let minute = 0; minute <= end; minute++) {
    let changed = false;
    for (const team of teams) {
      while (team.solves[team.solved]?.time === minute) {
        const problem = team.solves[team.solved++];
        team.penalty += minute + (problem.num_judged - 1) * (contest.penalty_time ?? 20);
        changed = true;
      }
    }
    if (changed || minute === 0) {
      const sorted = teams.sort(compare);
      standings = [];
      let rank = 1;
      for (const [i, team] of sorted.entries()) {
        if (i && compare(team, sorted[i - 1])) rank = i + 1;
        standings.push({ id: team.id, rank, solved: team.solved, penalty: team.penalty });
      }
    }
    history.push(standings);
  }
  return history;
}

function showRankHistory(rows, teamMap, contest) {
  const history = buildRankHistory(rows, contest);
  const end = history.length - 1;
  const modal = document.getElementById('history-modal');
  modal.querySelector('.modal-body').scrollTop = 0;
  const svg = modal.querySelector('svg');
  const tooltip = modal.querySelector('.history-tooltip');
  tooltip.hidden = true;
  const slider = modal.querySelector('input');
  const list = modal.querySelector('ol');
  const paths = new Map();
  const x = minute => 1000 * minute / end;
  const final = history[end];
  const maxSolved = Math.max(1, ...final.map(team => team.solved));
  const maxPenalty = Math.max(1, ...final.map(team => team.penalty));
  const height = Math.min(360, Math.max(120, maxSolved * 32));
  const y = score => height * (maxSolved - score) / maxSolved;
  const teamY = team => y(team.solved - 0.8 * team.penalty / maxPenalty);
  const clock = minute => Math.floor(minute / 60) + ':' + String(minute % 60).padStart(2, '0');

  // La penalización ocupa como máximo el 80 % del espacio entre dos cantidades
  // de problemas resueltos. La escala es la misma durante todo el concurso.
  history.forEach((standings, minute) => {
    if (standings === history[minute - 1]) return;
    for (const team of standings) {
      const position = teamY(team);
      const id = team.id;
      const path = paths.get(id);
      if (!path) {
        const color = `hsl(${Math.round(paths.size * 137.5) % 360}, 70%, 53%)`;
        paths.set(id, { color, position, d: 'M0 ' + position });
      } else if (path.position !== position) {
        path.d += ' H' + x(minute) + ' V' + position;
        path.position = position;
      }
    }
  });

  const axis = modal.querySelector('.history-axis');
  axis.replaceChildren();
  svg.setAttribute('viewBox', '0 0 1000 ' + height);
  svg.style.height = height + 'px';
  let grid = '';
  for (let solved = 0; solved <= maxSolved; solved++) {
    const label = document.createElement('span');
    label.textContent = solved;
    label.style.top = y(solved) + 'px';
    axis.append(label);
    grid += `<path d="M0 ${y(solved)} H1000" stroke="currentColor" opacity=".22"/>`;
  }
  svg.classList.remove('has-selection');
  svg.innerHTML = grid + [...paths.values()].map(path =>
    `<path class="history-line" d="${path.d} H1000" stroke="${path.color}" fill="none" vector-effect="non-scaling-stroke"/>`
  ).join('') + `<line y2="${height}" stroke="currentColor" stroke-dasharray="4 4"/>`;
  const cursor = svg.querySelector('line');
  const lines = svg.querySelectorAll('.history-line');
  const firsts = modal.querySelector('.history-firsts');
  firsts.replaceChildren();
  const markers = new Map();
  let selectedTeam;
  function highlight(id) {
    selectedTeam = selectedTeam === id ? null : id;
    svg.classList.toggle('has-selection', selectedTeam != null);
    for (const [teamId, path] of paths) {
      const active = teamId === selectedTeam;
      path.line.classList.toggle('active', active);
      path.button.setAttribute('aria-pressed', active);
      if (active) svg.insertBefore(path.line, cursor);
    }
    for (const marker of markers.values()) {
      marker.star.classList.toggle('active', marker.entries.some(entry => entry.team.id === selectedTeam));
    }
  }

  list.replaceChildren();
  for (const [i, [id, path]] of [...paths].entries()) {
    path.line = lines[i];
    path.item = document.createElement('li');
    path.item.style.setProperty('--team-color', path.color);
    path.button = document.createElement('button');
    path.button.type = 'button';
    path.button.textContent = teamMap[id]?.display_name || teamMap[id]?.name || id;
    path.button.setAttribute('aria-pressed', 'false');
    path.button.onclick = () => highlight(id);
    path.rankCell = document.createElement('span');
    path.solvedCell = document.createElement('span');
    path.penaltyCell = document.createElement('span');
    path.item.append(path.rankCell, path.button, path.solvedCell, path.penaltyCell);
    list.append(path.item);
  }
  // Dos equipos pueden lograr primeras aceptaciones en el mismo punto del gráfico.
  for (const row of rows) {
    for (const problem of row.problems) {
      if (!problem.first_to_solve || !problem.solved || !Number.isFinite(problem.time)) continue;
      const minute = problem.time;
      const team = history[minute].find(entry => entry.id === row.team_id);
      const top = teamY(team);
      const key = minute + ':' + top;
      if (!markers.has(key)) {
        const star = document.createElement('span');
        star.className = 'history-star';
        star.textContent = '★';
        star.style.left = 100 * minute / end + '%';
        star.style.top = top + 'px';
        firsts.append(star);
        markers.set(key, { minute, top, star, entries: [] });
      }
      const marker = markers.get(key);
      const name = paths.get(team.id).button.textContent;
      marker.entries.push({ team, text: `${problem.label} · ${name} · ${team.rank}º` });
      marker.star.setAttribute('aria-label', `Primero en resolver, minuto ${minute}: ` +
        marker.entries.map(entry => entry.text).join(', '));
    }
  }

  const ticks = modal.querySelector('.history-times');
  ticks.replaceChildren();
  for (let i = 0; i <= 5; i++) {
    const tick = document.createElement('span');
    tick.textContent = clock(Math.round(end * i / 5));
    ticks.append(tick);
  }

  let selectedMinute;
  function selectMinute(minute) {
    if (selectedMinute === minute) return;
    const previous = history[selectedMinute];
    selectedMinute = minute;
    slider.value = minute;
    slider.setAttribute('aria-valuetext', minute + ' minutos');
    cursor.setAttribute('x1', x(minute));
    cursor.setAttribute('x2', x(minute));
    modal.querySelector('#history-time').textContent = 'Minuto ' + minute;
    if (history[minute] === previous) return;
    for (const [i, { id, rank, solved, penalty }] of history[minute].entries()) {
      const team = paths.get(id);
      team.rankCell.textContent = rank + 'º';
      team.solvedCell.textContent = solved;
      team.penaltyCell.textContent = penalty;
      if (list.children[i] !== team.item) list.insertBefore(team.item, list.children[i]);
    }
  }

  slider.max = end;
  let inspectedLine;
  function hideTooltip() {
    tooltip.hidden = true;
    inspectedLine?.classList.remove('inspected');
    inspectedLine = null;
  }

  slider.oninput = () => {
    hideTooltip();
    selectMinute(slider.valueAsNumber);
  };
  function inspect(event) {
    const bounds = svg.getBoundingClientRect();
    const left = event.clientX - bounds.left;
    const top = event.clientY - bounds.top;
    const time = Math.max(0, Math.min(end, end * left / bounds.width));
    let minute = Math.floor(time);

    let marker;
    let radius = event.pointerType === 'touch' ? 14 : 8;
    for (const candidate of markers.values()) {
      const delta = Math.hypot(left - bounds.width * candidate.minute / end, top - candidate.top);
      if (delta < radius) {
        marker = candidate;
        radius = delta;
      }
    }
    if (marker) minute = marker.minute;

    // En pantallas táctiles el dedo puede caer a varios píxeles del trazo.
    const target = document.elementFromPoint(event.clientX, event.clientY);
    let nearest = marker?.entries[0].team;
    let distance = event.pointerType === 'touch' ? 16 : 5;
    for (const team of history[minute]) {
      if (marker) break;
      const line = paths.get(team.id).line;
      if (line === target) {
        nearest = team;
        // Al tocar el salto vertical, mostrar el puesto tras la aceptación.
        const next = history[minute + 1];
        if (next && next !== history[minute] && Math.abs(teamY(team) - top) > 1.5) {
          const updated = next.find(entry => entry.id === team.id);
          if (updated.solved > team.solved && top >= teamY(updated) - 1.5) {
            nearest = updated;
            minute++;
          }
        }
        break;
      }
      const delta = Math.abs(teamY(team) - top);
      if (delta < distance || (delta === distance && team.id === selectedTeam)) {
        nearest = team;
        distance = delta;
      }
    }
    selectMinute(minute);
    hideTooltip();
    if (!nearest) return;
    const path = paths.get(nearest.id);
    inspectedLine = path.line;
    inspectedLine.classList.add('inspected');
    tooltip.style.setProperty('--team-color', path.color);
    tooltip.classList.toggle('is-first', Boolean(marker));
    tooltip.querySelector('strong').textContent = marker
      ? `Primero en resolver · Minuto ${minute}` : path.button.textContent;
    tooltip.querySelector('span').textContent = marker
      ? marker.entries.map(entry => entry.text).join('\n')
      : `Puesto ${nearest.rank}º · Minuto ${minute}`;
    tooltip.hidden = false;
    const width = tooltip.offsetWidth;
    const side = left + width + 12 <= bounds.width ? left + 12 : left - width - 12;
    tooltip.style.left = Math.max(0, Math.min(side, bounds.width - width)) + 'px';
    const available = bounds.height - tooltip.offsetHeight;
    const above = top - tooltip.offsetHeight - 12;
    const offset = above >= 0 ? above : top + 12;
    tooltip.style.top = Math.max(0, Math.min(offset, available)) + 'px';
  }
  svg.onpointermove = inspect;
  svg.onpointerdown = inspect;
  svg.onpointerleave = event => {
    if (event.pointerType !== 'touch') hideTooltip();
  };
  svg.onpointercancel = hideTooltip;
  modal.onpointerdown = event => {
    if (!svg.contains(event.target)) hideTooltip();
  };
  selectMinute(end);
  bootstrap.Modal.getOrCreateInstance(modal).show(document.getElementById('history-btn'));
}
