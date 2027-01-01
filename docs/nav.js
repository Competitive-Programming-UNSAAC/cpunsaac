function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const darkCss = document.getElementById('theme-dark-css');
  if (darkCss) darkCss.disabled = theme === 'light';

  const button = document.getElementById('theme-toggle');
  if (!button) return;
  const label = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = theme === 'dark'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 15A9.5 9.5 0 0 1 9 3a9.5 9.5 0 1 0 12 12Z"/></svg>';
}

function savedTheme() {
  try {
    return localStorage.getItem('scoreboard-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return document.documentElement.dataset.theme || 'dark';
  }
}

function renderNav() {
  const header = document.querySelector('.org-header-inner');
  if (!header) return;

  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  const pagesHtml = siteConfig.pages.map(p => {
    if (p.dropdown) {
      const items = p.dropdown.map(d => 
        `<a href="${d.url}" target="_blank" rel="noopener noreferrer" class="dropdown-item">${d.name}</a>`
      ).join('');
      return `<div class="nav-dropdown">
        <button class="nav-link dropdown-toggle">${p.name}</button>
        <div class="dropdown-menu">${items}</div>
      </div>`;
    }
    return `<a href="${p.url}" class="nav-link${currentPage === p.url.replace('./', '') ? ' active' : ''}">${p.name}</a>`;
  }).join('');

  header.innerHTML = `
    <a href="${siteConfig.org.url}" class="org-brand">
      <img src="${siteConfig.org.logo}" alt="${siteConfig.org.name}" class="org-logo">
      <span>${siteConfig.org.name}</span>
    </a>
    <button class="nav-toggle" aria-label="Abrir menú" aria-expanded="false">☰</button>
    <div class="nav-content">
      <nav class="nav">${pagesHtml}</nav>
      <div class="social-links">
        ${siteConfig.social.map(s => 
          `<a href="${s.url}" target="_blank" rel="noopener noreferrer" class="social-icon" title="${s.name}">${s.icon}</a>`
        ).join('')}
      </div>
    </div>
    <button type="button" id="theme-toggle" class="social-icon"></button>
  `;

  const themeButton = header.querySelector('#theme-toggle');
  applyTheme(savedTheme());
  themeButton.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try {
      localStorage.setItem('scoreboard-theme', theme);
    } catch {
      // Con el almacenamiento bloqueado, el tema se aplica durante esta visita.
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) applyTheme(savedTheme());
  });

  const toggle = header.querySelector('.nav-toggle');
  const content = header.querySelector('.nav-content');

  function closeMenu() {
    content.classList.remove('open');
    toggle.textContent = '☰';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  }

  toggle.addEventListener('click', () => {
    const isOpen = content.classList.toggle('open');
    toggle.textContent = isOpen ? '✕' : '☰';
    toggle.setAttribute('aria-expanded', isOpen);
    toggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  });

  content.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', (e) => {
    if (content.classList.contains('open') && !content.contains(e.target) && !toggle.contains(e.target)) {
      closeMenu();
    }
  });

  header.querySelectorAll('.dropdown-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.nav-dropdown').classList.toggle('open');
    });
  });
}

renderNav();
