'use strict';

const one = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));

const header = one('.mast');
const toggle = one('.menu-toggle');
toggle.hidden = false;

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  header.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
window.matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));
function dock() {
  header.classList.toggle('docked', window.scrollY > 48);
}
window.addEventListener('scroll', dock, { passive: true });
dock();

function displayPhoto(images, index) {
  images.forEach((image, i) => {
    image.classList.toggle('active', i === index);
    image.setAttribute('aria-hidden', String(i !== index));
  });
}
const slides = all('.plates img');
const controls = one('.controls');
controls.hidden = false;
let index = 0;
const gallery = one('#gallery');
const captions = [
  ['Kentuck Knob, Pennsylvania', 'A study in stone coursing. Long, narrow stones wrap the corner and catch the light.'],
  ['Curved garden steps', 'The broad arc of the steps meets a tighter curve in the paving below.'],
  ['Garden wall', 'Narrow joints and a continuous cap give the varied stones a level finish.']
];
function showDetail() {
  one('#large').src = slides[index].src;
  one('#large').alt = slides[index].alt;
  one('#study-title').textContent = captions[index][0];
  one('#study-caption').textContent = captions[index][1];
}
one('.enlarge').addEventListener('click', () => {
  showDetail();
  gallery.showModal();
});
all('.credit-link').forEach(link => link.addEventListener('click', () => one('#credits').showModal()));
all('dialog').forEach(dialog => {
  one('.close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
});
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') advance(1);
  if (event.key === 'ArrowLeft') advance(-1);
});

function advance(direction) {
  index = (index + direction + slides.length) % slides.length;
  displayPhoto(slides, index);
  if (gallery.open) showDetail();
  one('.meter span').textContent = String(index + 1).padStart(2, '0');
  one('.meter i').style.setProperty('--slide', index);
  one('#photo-status').textContent = (index + 1) + ' of ' + slides.length + '. ' + slides[index].alt;
}
all('.prev, .next').forEach(button => button.addEventListener('click', () => advance(button.matches('.next') ? 1 : -1)));
let touchStart;
one('.hero').addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
one('.hero').addEventListener('touchend', event => {
  if (!touchStart || event.touches.length) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) advance(dx > 0 ? -1 : 1);
  touchStart = null;
}, {passive:true});

const studies = all('.study img');
const services = all('.work-index details');
const compact = window.matchMedia('(max-width: 767px)');
// Keep the relevant photograph directly below the expanded service on phones.
function placeStudies() {
  studies.forEach((image, i) => {
    if (compact.matches) services[i].append(image);
    else one('.study').append(image);
  });
}
placeStudies();
compact.addEventListener('change', placeStudies);
services.forEach((item, i) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return;
    services.forEach(other => { if (other !== item) other.open = false; });
    displayPhoto(studies, i);
    if (compact.matches && item.getBoundingClientRect().top < 70) {
      item.scrollIntoView({ block: 'start' });
    }
  });
});

const form = one('#estimate');
const fields = form.elements;
const confirmation = one('#confirmation');
const submit = one('button[type=submit]', form);
const failure = one('.send-error');
const demo = !fields.access_key.value.trim();
const inputs = ['work','name','town','phone','email'];
one('#inquiry').hidden = false;
one('.form-note').hidden = !demo;
const submitLabel = demo ? 'Preview Estimate Request' : 'Send Estimate Request';
submit.textContent = submitLabel;
const quickAction = one('.quick .button');
new IntersectionObserver(([entry]) => {
  quickAction.textContent = entry.isIntersecting ? 'Back to Top' : 'Request an Estimate';
  quickAction.href = entry.isIntersecting ? '#top' : '#contact';
}, {rootMargin:'0px 0px -22% 0px'}).observe(one('#inquiry'));

function resetForm() {
  form.reset();
  form.hidden = false;
  confirmation.hidden = true;
  failure.hidden = true;
  inputs.forEach(key => report(key, ''));
}
one('button', confirmation).addEventListener('click', () => {
  resetForm();
  fields.work.focus();
});
all('a[href="#contact"]').forEach(link => link.addEventListener('click', () => {
  if (link.hash !== '#contact') return;
  if (form.hidden) resetForm();
  if (!link.dataset.work) return;
  fields.work.value = link.dataset.work;
  report('work', '');
}));

function report(key, message) {
  fields[key].setAttribute('aria-invalid', String(!!message));
  one('#' + key + '-error').textContent = message;
}
function problem(key) {
  const value = fields[key].value.trim();
  if (key === 'work' && !value) return 'Choose a type of work.';
  if (key === 'name' && !/\p{L}/u.test(value)) return 'Enter your name.';
  if (key === 'town' && !/\p{L}/u.test(value)) return 'Enter the project town.';
  if (key === 'phone') {
    if (!value && !fields.email.value.trim()) return 'Add a phone number or email.';
    if (value && (!/^\+?[\d .()\-]+$/.test(value) || !/^(1)?\d{10}$/.test(value.replace(/\D/g,'')))) return 'Enter a 10-digit phone number.';
  }
  if (key === 'email' && value && (!fields.email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) return 'Enter a complete email address.';
  return '';
}
form.addEventListener('input', event => {
  const key = event.target.name;
  if (!inputs.includes(key)) return;
  if (fields[key].getAttribute('aria-invalid') === 'true') report(key, problem(key));
  if (key === 'email' && !problem('phone')) report('phone', '');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled || fields.botcheck.checked) return;
  failure.hidden = true;
  inputs.forEach(key => report(key, problem(key)));
  const invalid = one('[aria-invalid="true"]', form);
  if (invalid) return invalid.focus();
  submit.disabled = true;
  submit.textContent = demo ? 'Checking…' : 'Sending…';
  const data = new FormData(form);
  data.set('material', data.getAll('material').join(', ') || 'Undecided');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    if (demo) {
      await new Promise(resolve => setTimeout(resolve, 450));
    } else {
      if (!data.get('email')) data.delete('email');
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: {Accept:'application/json'}, body: data, signal: controller.signal
      });
      if (!response.ok || (await response.json()).success !== true) throw new Error('Unconfirmed');
    }
    one('h3', confirmation).textContent = demo ? 'Your request preview' : 'Thank you for your inquiry.';
    one('.recap', confirmation).textContent = [data.get('work'), data.get('material'), data.get('town').trim()].join(' · ');
    one('p', confirmation).textContent = demo
      ? 'This is a demo. No inquiry was sent. To discuss your project with Shumock Masonry, please call us.'
      : 'Your request was sent to Shumock Masonry. We’ll use the contact details you provided to discuss your project.';
    form.reset();
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus({preventScroll:true});
    confirmation.scrollIntoView({block:'center'});
  } catch {
    failure.hidden = false;
  } finally {
    clearTimeout(timer);
    submit.disabled = false;
    submit.textContent = submitLabel;
  }
});
