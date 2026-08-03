let possessionChart = null;
let shotsChart = null;
let scorersChart = null;
let currentMatchFilter = 'all';
let currentStandingsLeague = 'epl';
let currentScorersLeague = 'epl';
let currentMatchId = 1;

// ── Navigation ──────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    const sec = document.getElementById('section-' + btn.dataset.section);
    if (sec) sec.classList.add('active');
  });
});

// ── Live Scores ──────────────────────────────────────────────
function renderMatches(filter) {
  const container = document.getElementById('matches-container');
  const filtered = filter === 'all'
    ? DATA.matches
    : DATA.matches.filter(m => m.league === filter);

  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">⚽</div>
      <div>해당 리그의 경기가 없습니다</div>
    </div>`;
    return;
  }

  // Group by league
  const groups = {};
  filtered.forEach(m => {
    if (!groups[m.league]) groups[m.league] = [];
    groups[m.league].push(m);
  });

  container.innerHTML = Object.entries(groups).map(([league, matches]) => {
    const leagueInfo = DATA.leagues[league];
    return `
      <div class="league-group">
        <div class="league-label">
          <span class="league-label-dot"></span>
          ${leagueInfo.flag} ${leagueInfo.name}
        </div>
        ${matches.map(renderMatchCard).join('')}
      </div>
    `;
  }).join('');

  // Click handlers for match cards
  container.querySelectorAll('.match-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      openAnalysis(id);
    });
  });
}

function renderMatchCard(m) {
  const isLive = m.status === 'live';
  const isFinished = m.status === 'finished';
  const scoreStr = m.homeScore !== null
    ? `${m.homeScore} - ${m.awayScore}`
    : m.kickoff;

  let statusStr = '';
  let statusClass = '';
  if (isLive) { statusStr = `${m.minute}'`; statusClass = 'status-live'; }
  else if (isFinished) { statusStr = '종료'; statusClass = 'status-finished'; }
  else { statusStr = '예정'; statusClass = 'status-scheduled'; }

  let scoreClass = m.status;

  return `
    <div class="match-card ${m.status}" data-id="${m.id}">
      <div class="team-side home">
        <div class="team-badge">${m.home.badge}</div>
        <div>
          <div class="team-name">${m.home.name}</div>
          <div class="team-record">${m.home.form.slice(-5).join(' ')}</div>
        </div>
      </div>
      <div class="score-center">
        <div class="score-display ${scoreClass}">${scoreStr}</div>
        <div class="match-status ${statusClass}">${statusStr}</div>
        ${isLive ? `<div style="font-size:.7rem;color:var(--text2);margin-top:2px">${m.venue}</div>` : ''}
      </div>
      <div class="team-side away">
        <div class="team-badge">${m.away.badge}</div>
        <div>
          <div class="team-name">${m.away.name}</div>
          <div class="team-record">${m.away.form.slice(-5).join(' ')}</div>
        </div>
      </div>
    </div>
  `;
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMatchFilter = btn.dataset.league;
    renderMatches(currentMatchFilter);
  });
});

// ── Standings ────────────────────────────────────────────────
function renderStandings(league) {
  const rows = DATA.standings[league] || [];
  const tbody = document.getElementById('standings-body');
  tbody.innerHTML = rows.map(r => {
    const gd = r.gf - r.ga;
    const gdStr = gd > 0 ? `+${gd}` : `${gd}`;
    const formDots = r.form.map(f =>
      `<div class="form-dot ${f}">${f}</div>`
    ).join('');
    const zoneClass = r.zone || '';
    const rankClass = r.pos <= 3 ? 'top' : '';
    return `
      <tr class="${zoneClass}">
        <td><span class="rank-num ${rankClass}">${r.pos}</span></td>
        <td>
          <div class="team-cell">
            <span>${r.badge}</span>
            <span>${r.team}</span>
          </div>
        </td>
        <td>${r.p}</td>
        <td>${r.w}</td>
        <td>${r.d}</td>
        <td>${r.l}</td>
        <td>${r.gf}</td>
        <td>${r.ga}</td>
        <td style="color:${gd>=0?'var(--green)':'var(--red)'}">${gdStr}</td>
        <td><span class="pts-cell">${r.pts}</span></td>
        <td><div class="form-dots">${formDots}</div></td>
      </tr>
    `;
  }).join('');
}

document.getElementById('standings-league-select').addEventListener('change', e => {
  currentStandingsLeague = e.target.value;
  renderStandings(currentStandingsLeague);
});

// ── Analysis ─────────────────────────────────────────────────
function populateMatchSelect() {
  const sel = document.getElementById('match-select');
  sel.innerHTML = DATA.matches
    .filter(m => m.status !== 'scheduled')
    .map(m => `<option value="${m.id}">${m.home.name} vs ${m.away.name}</option>`)
    .join('');
  sel.value = currentMatchId;
  sel.addEventListener('change', e => {
    currentMatchId = parseInt(e.target.value);
    renderAnalysis(currentMatchId);
  });
}

function renderAnalysis(matchId) {
  const match = DATA.matches.find(m => m.id === matchId);
  const detail = DATA.matchDetails[matchId];

  if (!match) return;

  // Teams header
  const formHome = match.home.form.map(f => `<div class="form-dot ${f}">${f}</div>`).join('');
  const formAway = match.away.form.map(f => `<div class="form-dot ${f}">${f}</div>`).join('');
  const score = match.homeScore !== null ? `${match.homeScore} - ${match.awayScore}` : 'vs';
  const leagueInfo = DATA.leagues[match.league];

  document.getElementById('analysis-teams').innerHTML = `
    <div class="analysis-team">
      <div class="analysis-badge">${match.home.badge}</div>
      <div class="analysis-team-name">${match.home.name}</div>
      <div class="analysis-team-form">${formHome}</div>
    </div>
    <div>
      <div class="analysis-score">${score}</div>
      <div class="analysis-meta">
        ${leagueInfo.flag} ${leagueInfo.name}
        ${match.status === 'live' ? ` · <span style="color:var(--red)">${match.minute}'</span>` : ''}
        ${match.status === 'finished' ? ' · 종료' : ''}
      </div>
    </div>
    <div class="analysis-team">
      <div class="analysis-badge">${match.away.badge}</div>
      <div class="analysis-team-name">${match.away.name}</div>
      <div class="analysis-team-form">${formAway}</div>
    </div>
  `;

  if (!detail) {
    document.getElementById('stat-bars').innerHTML = '<div style="color:var(--text2);text-align:center;padding:20px">상세 통계 데이터 없음</div>';
    document.getElementById('timeline').innerHTML = '';
    document.getElementById('h2h-list').innerHTML = '';
    renderNoDataCharts();
    return;
  }

  const s = detail.stats;

  // Possession doughnut
  if (possessionChart) possessionChart.destroy();
  possessionChart = new Chart(document.getElementById('possessionChart'), {
    type: 'doughnut',
    data: {
      labels: [match.home.name, match.away.name],
      datasets: [{
        data: [s.possession.home, s.possession.away],
        backgroundColor: ['#58a6ff', '#db6d28'],
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      plugins: {
        legend: { labels: { color: '#e6edf3', font: { size: 12 } } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.parsed}%` } },
      },
      cutout: '65%',
    },
  });

  // Shots bar chart
  if (shotsChart) shotsChart.destroy();
  shotsChart = new Chart(document.getElementById('shotsChart'), {
    type: 'bar',
    data: {
      labels: ['총 슈팅', '유효 슈팅', '코너킥'],
      datasets: [
        {
          label: match.home.name,
          data: [s.shots.home, s.shotsOnTarget.home, s.corners.home],
          backgroundColor: '#58a6ff',
          borderRadius: 4,
        },
        {
          label: match.away.name,
          data: [s.shots.away, s.shotsOnTarget.away, s.corners.away],
          backgroundColor: '#db6d28',
          borderRadius: 4,
        },
      ],
    },
    options: {
      plugins: { legend: { labels: { color: '#e6edf3', font: { size: 12 } } } },
      scales: {
        x: { ticks: { color: '#8b949e' }, grid: { color: '#30363d' } },
        y: { ticks: { color: '#8b949e', stepSize: 2 }, grid: { color: '#30363d' } },
      },
    },
  });

  // Stat bars
  const statDefs = [
    { key: 'passes',        label: '패스 수',   fmt: v => v },
    { key: 'passAccuracy',  label: '패스 정확도', fmt: v => v + '%' },
    { key: 'fouls',         label: '파울',      fmt: v => v },
    { key: 'yellowCards',   label: '옐로카드',  fmt: v => v },
    { key: 'xG',            label: '기대 득점(xG)', fmt: v => v.toFixed(2) },
  ];

  document.getElementById('stat-bars').innerHTML = statDefs.map(def => {
    const hv = s[def.key].home;
    const av = s[def.key].away;
    const total = hv + av || 1;
    const homePct = (hv / total * 100).toFixed(1);
    const awayPct = (av / total * 100).toFixed(1);
    return `
      <div class="stat-bar-row">
        <div class="stat-bar-label">
          <span>${def.fmt(hv)}</span>
          <span class="stat-name">${def.label}</span>
          <span>${def.fmt(av)}</span>
        </div>
        <div class="stat-bar-track">
          <div class="stat-bar-home" style="width:${homePct}%"></div>
          <div class="stat-bar-away" style="width:${awayPct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  // Timeline
  const eventIcon = { goal: '⚽', 'yellow-card': '🟨', 'red-card': '🟥', sub: '🔄' };
  const eventLabel = { goal: '득점', 'yellow-card': '경고', 'red-card': '퇴장', sub: '교체' };

  document.getElementById('timeline').innerHTML = `
    <div class="timeline">
      <div class="timeline-line"></div>
      ${detail.timeline.map(ev => `
        <div class="timeline-event ${ev.team}">
          <div class="event-minute ${ev.type}">${ev.minute}'</div>
          <div class="event-icon">${eventIcon[ev.type] || '·'}</div>
          <div class="event-detail">
            <div class="event-player">${ev.player}</div>
            <div class="event-type">${eventLabel[ev.type] || ''}${ev.detail ? ' · ' + ev.detail : ''}</div>
          </div>
          <div style="flex:1"></div>
        </div>
      `).join('')}
    </div>
  `;

  // H2H
  document.getElementById('h2h-list').innerHTML = detail.h2h.map(h => {
    const homeWin = h.homeScore > h.awayScore;
    const awayWin = h.awayScore > h.homeScore;
    const resultClass = homeWin ? 'home-win' : awayWin ? 'away-win' : 'draw';
    return `
      <div class="h2h-item">
        <div class="h2h-team">${h.homeTeam}</div>
        <div>
          <div class="h2h-result ${resultClass}">${h.homeScore} - ${h.awayScore}</div>
          <div style="font-size:.7rem;color:var(--text2);text-align:center">${h.date.slice(0,7)}</div>
        </div>
        <div class="h2h-team away">${h.awayTeam}</div>
      </div>
    `;
  }).join('');
}

function renderNoDataCharts() {
  if (possessionChart) possessionChart.destroy();
  if (shotsChart) shotsChart.destroy();
}

function openAnalysis(matchId) {
  const match = DATA.matches.find(m => m.id === matchId);
  if (!match || match.status === 'scheduled') return;

  currentMatchId = matchId;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelector('[data-section="analysis"]').classList.add('active');
  document.getElementById('section-analysis').classList.add('active');

  const sel = document.getElementById('match-select');
  sel.value = matchId;
  renderAnalysis(matchId);
}

// ── Scorers ──────────────────────────────────────────────────
function renderScorers(league) {
  const players = DATA.scorers[league] || [];
  const tbody = document.getElementById('scorers-body');
  tbody.innerHTML = players.map(p => {
    const perGame = (p.goals / p.matches).toFixed(2);
    const barWidth = Math.round((p.goals / players[0].goals) * 100);
    return `
      <tr>
        <td style="font-weight:700;color:var(--text2)">${p.rank}</td>
        <td>
          <div class="player-cell">
            <div class="player-avatar">${p.avatar}</div>
            <span>${p.player}</span>
          </div>
        </td>
        <td><div class="team-cell"><span>${p.badge}</span><span>${p.team}</span></div></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="goals-cell">${p.goals}</span>
            <div style="flex:1;height:4px;background:var(--bg3);border-radius:2px;min-width:40px">
              <div style="width:${barWidth}%;height:100%;background:var(--green);border-radius:2px"></div>
            </div>
          </div>
        </td>
        <td style="color:var(--accent)">${p.assists}</td>
        <td style="color:var(--text2)">${p.matches}</td>
        <td style="font-weight:600">${perGame}</td>
      </tr>
    `;
  }).join('');

  // Top 5 chart
  if (scorersChart) scorersChart.destroy();
  const top5 = players.slice(0, 5);
  scorersChart = new Chart(document.getElementById('scorersChart'), {
    type: 'bar',
    data: {
      labels: top5.map(p => p.player.split(' ').pop()),
      datasets: [
        {
          label: '득점',
          data: top5.map(p => p.goals),
          backgroundColor: '#3fb950',
          borderRadius: 6,
        },
        {
          label: '도움',
          data: top5.map(p => p.assists),
          backgroundColor: '#58a6ff',
          borderRadius: 6,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { labels: { color: '#e6edf3', font: { size: 12 } } },
      },
      scales: {
        x: { ticks: { color: '#8b949e', stepSize: 5 }, grid: { color: '#30363d' } },
        y: { ticks: { color: '#e6edf3' }, grid: { display: false } },
      },
    },
  });
}

document.getElementById('scorers-league-select').addEventListener('change', e => {
  currentScorersLeague = e.target.value;
  renderScorers(currentScorersLeague);
});

// ── Live clock update ─────────────────────────────────────────
function tickLiveMinutes() {
  DATA.matches.forEach(m => {
    if (m.status === 'live' && m.minute < 90) m.minute++;
  });
  // Only re-render if live section is active
  if (document.getElementById('section-live').classList.contains('active')) {
    renderMatches(currentMatchFilter);
  }
}

// ── Init ─────────────────────────────────────────────────────
renderMatches('all');
renderStandings('epl');
populateMatchSelect();
renderAnalysis(currentMatchId);
renderScorers('epl');

// Simulate live clock
setInterval(tickLiveMinutes, 5000);
