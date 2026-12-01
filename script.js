const toggle = document.querySelector('.menu-toggle');
const links = document.querySelector('.nav-links');
const brand = document.querySelector('.brand');
const main = document.querySelector('main');
const panels = Array.from(main.querySelectorAll(':scope > section'));
const navAnchors = Array.from(links.querySelectorAll('a'));

document.getElementById('year').textContent = new Date().getFullYear();

function closeMenu() {
  links.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}

toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});

function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const active = panels.find((p) => p.id === id) || panels[0];

  panels.forEach((p) => p.classList.toggle('active', p === active));
  navAnchors.forEach((a) => {
    const on = a.getAttribute('href') === '#' + active.id;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  return active;
}

function scrollToContent(smooth) {
  const top = main.getBoundingClientRect().top + window.scrollY - 70;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

navAnchors.forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    history.pushState(null, '', a.getAttribute('href'));
    route();
    closeMenu();
    scrollToContent(true);
  });
});

brand.addEventListener('click', (e) => {
  e.preventDefault();
  history.pushState(null, '', location.pathname);
  route();
  closeMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

window.addEventListener('popstate', () => {
  route();
});

route();
if (location.hash && panels.some((p) => '#' + p.id === location.hash)) {
  window.addEventListener('load', () => scrollToContent(false));
}
