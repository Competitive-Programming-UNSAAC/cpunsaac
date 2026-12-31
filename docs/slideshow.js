async function listBackgrounds() {
  // GitHub Pages procesa fondos.json con Jekyll.
  const manifest = await fetch('./fondos.json');
  const content = await manifest.text();
  if (manifest.ok && !content.startsWith('---')) {
    return JSON.parse(content).map(path => path.slice('/img/fondo/'.length));
  }

  // python -m http.server sirve la plantilla sin procesar y lista el directorio.
  const listing = await fetch('./img/fondo/');
  if (!listing.ok) return [];
  const doc = new DOMParser().parseFromString(await listing.text(), 'text/html');
  return Array.from(doc.querySelectorAll('a[href]'), link => link.textContent);
}

async function startSlideshow() {
  const bg = document.getElementById('bg-slideshow');
  const files = await listBackgrounds();
  const images = files
    .filter(name => /^[^/]+\.(webp|avif|jpe?g|png|gif|svg)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    .map(name => `./img/fondo/${encodeURIComponent(name)}`);
  if (!images.length) return;

  const { slideshowInterval, fadeDuration } = siteConfig.scoreboardGrid;
  let current = null;
  let index = 0;
  while (images.length) {
    const next = new Image();
    next.alt = '';
    next.src = images[index];
    try {
      await next.decode();
    } catch {
      images.splice(index, 1);
      if (index === images.length) index = 0;
      continue;
    }

    bg.append(next);
    const delay = new Promise(resolve => setTimeout(resolve, slideshowInterval));
    if (current) {
      await next.animate({ opacity: [0, 1] }, {
        duration: fadeDuration,
        easing: 'ease-in-out',
      }).finished;
      current.remove();
    }
    if (images.length === 1) return;
    current = next;
    index = (index + 1) % images.length;
    await delay;
  }
}

startSlideshow().catch(error => console.error('Error al cargar los fondos', error));
