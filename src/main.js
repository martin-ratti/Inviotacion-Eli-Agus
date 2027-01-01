// Configuración editable (mantener PRICE_ADULT / PRICE_CHILD sincronizados con apps-script/Code.gs)
const PRICE_ADULT = 90000;
const PRICE_CHILD = 45000;
const RSVP_STORAGE_KEY = 'rsvp_eli_agus_confirmed_v2';
const LEGACY_RSVP_STORAGE_KEY = 'rsvp_eli_agus_confirmed_v1';

// Limpiar datos guardados de la versión anterior (precios viejos)
try {
  localStorage.removeItem(LEGACY_RSVP_STORAGE_KEY);
} catch (_) {}
const RSVP_FETCH_TIMEOUT_MS = 15000;

// TODO(provisional): Reemplazar por las fotos definitivas en public/fotos/ (mantener formato .webp y ajustar heroPos si cambia el encuadre)
// Fuente única de fotos optimizadas (WebP en public/fotos/)
const PHOTOS = [
  {
    src: '/fotos/01-mirada-campo.webp',
    alt: 'Eliana y Agustín mirándose en el campo al atardecer',
    heroPos: '50% 28%',
  },
  {
    src: '/fotos/02-risa-atardecer.webp',
    alt: 'Eliana y Agustín riendo en el campo con el sol de atardecer',
    heroPos: '50% 42%',
  },
  {
    src: '/fotos/03-brindis-picnic.webp',
    alt: 'Eliana y Agustín brindando con copas de vino en un picnic',
    heroPos: '50% 52%',
  },
  {
    src: '/fotos/04-abrazo-bosque.webp',
    alt: 'Eliana y Agustín abrazados en un claro del bosque',
    heroPos: '50% 48%',
  },
  {
    src: '/fotos/05-beso-campo.webp',
    alt: 'Beso entre Eliana y Agustín al atardecer en el campo',
    heroPos: '50% 48%',
  },
  {
    src: '/fotos/06-silueta-atardecer.webp',
    alt: 'Silueta a contraluz de Eliana y Agustín con un ramo de flores',
    heroPos: '50% 30%',
  },
];

// Preferencia de movimiento reducido del sistema
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function applyReducedMotionPreference() {
  const petalsContainer = document.getElementById('petals-container');
  if (petalsContainer) {
    petalsContainer.classList.toggle('hidden', reducedMotionQuery.matches);
  }
}

applyReducedMotionPreference();
if (typeof reducedMotionQuery.addEventListener === 'function') {
  reducedMotionQuery.addEventListener('change', applyReducedMotionPreference);
}

// Configuración de la cuenta regresiva
const targetDate = new Date('2027-03-06T21:00:00-03:00').getTime();
let countdownInterval = null;

function updateCountdown() {
  const now = Date.now();
  const rawDiff = targetDate - now;
  const diff = Math.max(0, rawDiff);

  const daysEls = document.querySelectorAll('[data-cd="days"]');
  const hoursEls = document.querySelectorAll('[data-cd="hours"]');
  const minsEls = document.querySelectorAll('[data-cd="mins"]');
  const secsEls = document.querySelectorAll('[data-cd="secs"]');
  const gridEls = document.querySelectorAll('[data-cd-grid]');
  const arrivedEls = document.querySelectorAll('[data-cd-arrived]');
  const subtitleEls = document.querySelectorAll('[data-cd-subtitle]');

  if (rawDiff <= 0) {
    daysEls.forEach((el) => { el.textContent = '00'; });
    hoursEls.forEach((el) => { el.textContent = '00'; });
    minsEls.forEach((el) => { el.textContent = '00'; });
    secsEls.forEach((el) => { el.textContent = '00'; });

    gridEls.forEach((el) => el.classList.add('hidden'));
    subtitleEls.forEach((el) => el.classList.add('hidden'));
    arrivedEls.forEach((el) => el.classList.remove('hidden'));

    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    return;
  }

  const d = String(Math.floor(diff / 86400000)).padStart(2, '0');
  const h = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');

  daysEls.forEach((el) => { el.textContent = d; });
  hoursEls.forEach((el) => { el.textContent = h; });
  minsEls.forEach((el) => { el.textContent = m; });
  secsEls.forEach((el) => { el.textContent = s; });
}

// Iniciar cuenta regresiva
countdownInterval = setInterval(updateCountdown, 1000);
updateCountdown();

// Feedback háptico global por delegación para botones estáticos y dinámicos
document.addEventListener('click', (event) => {
  const btn = event.target.closest('.btn-boho, .btn-outline');
  if (btn && navigator.vibrate) {
    try { navigator.vibrate(25); } catch (_) {}
  }
});

// Observador para animaciones al hacer scroll (Fade-in)
const observerOptions = {
  threshold: 0.15,
};

const fadeInObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      fadeInObserver.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll('.fade-in').forEach((el) => {
  if (reducedMotionQuery.matches) {
    el.classList.add('visible');
  } else {
    fadeInObserver.observe(el);
  }
});

// Helpers para persistencia local y sección de transferencia
function readStoredConfirmation() {
  try {
    const raw = localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function saveStoredConfirmation(data) {
  try {
    localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(data));
  } catch (_) {}
}

function clearStoredConfirmation() {
  try {
    localStorage.removeItem(RSVP_STORAGE_KEY);
  } catch (_) {}
}

function getStoredTotal(saved) {
  if (!saved || typeof saved !== 'object') return 0;
  if (typeof saved.adults === 'number' || typeof saved.kids === 'number') {
    return ((Number(saved.adults) || 0) * PRICE_ADULT) + ((Number(saved.kids) || 0) * PRICE_CHILD);
  }
  return Number(saved.total) || 0;
}

function revealTransferSection({ total = 0, scroll = true } = {}) {
  const transferSection = document.getElementById('transfer-section');
  const btnShowTransfer = document.getElementById('btn-show-transfer');
  const paymentAmountEl = document.getElementById('payment-total-amount');
  const paymentSecEl = document.getElementById('payment-total-section');

  if (!transferSection) return;

  transferSection.classList.remove('hidden');

  if (paymentAmountEl && paymentSecEl) {
    if (Number(total) > 0) {
      paymentAmountEl.textContent = `$ ${Number(total).toLocaleString('es-AR')}`;
      paymentSecEl.classList.remove('hidden');
    } else {
      paymentSecEl.classList.add('hidden');
    }
  }

  if (btnShowTransfer) {
    btnShowTransfer.setAttribute('aria-expanded', 'true');
  }

  if (scroll) {
    setTimeout(() => {
      transferSection.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth', block: 'start' });
      transferSection.classList.remove('opacity-0', 'translate-y-10');
      transferSection.classList.add('opacity-100', 'translate-y-0');
    }, 100);
  } else {
    transferSection.classList.remove('opacity-0', 'translate-y-10');
    transferSection.classList.add('opacity-100', 'translate-y-0');
  }
}

function createTimeoutSignal(ms) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return { signal: AbortSignal.timeout(ms), cleanup: () => {} };
  }
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort(new DOMException('Timeout', 'TimeoutError'));
  }, ms);
  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timerId),
  };
}

// Manejo del Formulario de RSVP
const rsvpForm = document.getElementById('rsvp-form');
const guestNameInput = document.getElementById('guest-name');
const attendanceRadios = document.querySelectorAll('input[name="attendance"]');
const rsvpDetails = document.getElementById('rsvp-details');

if (guestNameInput) {
  guestNameInput.addEventListener('input', () => {
    guestNameInput.removeAttribute('aria-invalid');
  });
}

// Opciones disponibles de menú
const MENU_OPTIONS = [
  { value: 'normal', label: 'Sin restricciones' },
  { value: 'celiaco', label: 'Menú Celíaco' },
  { value: 'vegetariano', label: 'Menú Vegetariano' },
  { value: 'vegano', label: 'Menú Vegano' }
];

// Estado de filas de menú
let menuRowIdCounter = 1;
let menuRows = [
  { id: 1, value: 'normal', count: 1 }
];
let renderedStructureKey = '';

function getTotalGuests() {
  const adults = parseInt(document.getElementById('adults-count')?.value, 10) || 0;
  const kids = parseInt(document.getElementById('kids-count')?.value, 10) || 0;
  return adults + kids;
}

function hasAnyGuestInputValue() {
  const adultsRaw = document.getElementById('adults-count')?.value.trim() ?? '';
  const kidsRaw = document.getElementById('kids-count')?.value.trim() ?? '';
  return adultsRaw !== '' || kidsRaw !== '';
}

function updateMenuValidation() {
  const totalGuests = getTotalGuests();
  const summaryEl = document.getElementById('menu-count-summary');
  const errorMsg = document.getElementById('menu-error-message');
  const errorText = document.getElementById('menu-error-text');
  const addContainer = document.getElementById('add-menu-container');

  if (!summaryEl || !errorMsg || !errorText) return;

  if (totalGuests <= 1 && menuRows.length <= 1) {
    summaryEl.classList.add('hidden');
    errorMsg.classList.add('hidden');
    if (addContainer) addContainer.classList.add('hidden');
    return;
  }

  const assignedSum = menuRows.reduce((sum, r) => sum + (parseInt(r.count, 10) || 0), 0);
  const remaining = totalGuests - assignedSum;

  summaryEl.classList.remove('hidden');

  // El botón "Agregar otro menú" aparece si hay más de 1 persona y quedan opciones de menú libres
  if (addContainer) {
    if (totalGuests > 1 && menuRows.length < Math.min(totalGuests, MENU_OPTIONS.length)) {
      addContainer.classList.remove('hidden');
    } else {
      addContainer.classList.add('hidden');
    }
  }

  // Estado del resumen visual y mensajes de error
  if (assignedSum === totalGuests) {
    summaryEl.textContent = `✓ ${totalGuests} de ${totalGuests} menús`;
    summaryEl.className = 'font-sans text-[11px] font-medium text-sagedark';
    errorMsg.classList.add('hidden');
    errorText.textContent = '';
  } else if (assignedSum > totalGuests) {
    const excess = assignedSum - totalGuests;
    summaryEl.textContent = `(${assignedSum} de ${totalGuests} menús)`;
    summaryEl.className = 'font-sans text-[11px] font-semibold text-terradark';
    errorMsg.classList.remove('hidden');
    errorText.textContent = `Asignaste ${assignedSum} menús en total para ${totalGuests} personas (${excess} de más). Por favor ajustá las cantidades para poder enviar tu respuesta.`;
  } else {
    summaryEl.textContent = `(Faltan ${remaining} de ${totalGuests})`;
    summaryEl.className = 'font-sans text-[11px] font-medium text-terradark';
    errorMsg.classList.add('hidden');
    errorText.textContent = '';
  }
}

function syncSelectOptions(select, row) {
  const selectedInOtherRows = menuRows
    .filter(r => r.id !== row.id)
    .map(r => r.value);

  if (selectedInOtherRows.includes(row.value)) {
    const firstFree = MENU_OPTIONS.find(opt => !selectedInOtherRows.includes(opt.value));
    if (firstFree) row.value = firstFree.value;
  }

  const allowedOptions = MENU_OPTIONS.filter(
    opt => opt.value === row.value || !selectedInOtherRows.includes(opt.value)
  );

  select.replaceChildren();
  allowedOptions.forEach(opt => {
    const option = document.createElement('option');
    option.value = opt.value;
    option.textContent = opt.label;
    if (opt.value === row.value) option.selected = true;
    select.appendChild(option);
  });
}

function renderMenuRows({ pruneRows = false } = {}) {
  const container = document.getElementById('menu-rows-container');
  if (!container) return;

  const totalGuests = getTotalGuests();
  const maxAllowedRows = Math.max(1, Math.min(totalGuests, MENU_OPTIONS.length));

  // Recortar filas extra solo al confirmar edición (change/blur), nunca mientras se borra un input en móvil
  if (pruneRows && totalGuests > 0 && menuRows.length > maxAllowedRows) {
    menuRows = menuRows.slice(0, maxAllowedRows);
  }

  if (menuRows.length === 0) {
    menuRows.push({ id: ++menuRowIdCounter, value: 'normal', count: Math.max(1, totalGuests) });
  }

  // Cuando hay una única fila de menú y al menos 1 invitado, sincronizar su cantidad con totalGuests
  if (menuRows.length === 1 && totalGuests > 0) {
    menuRows[0].count = totalGuests;
  }

  const showQtyAndRemove = totalGuests > 1 || menuRows.length > 1;
  const structureKey = `${showQtyAndRemove ? '1' : '0'}:${menuRows.map(r => r.id).join(',')}`;

  // Actualización in-place cuando la estructura de filas no cambió (conserva foco y scroll)
  if (structureKey === renderedStructureKey && container.children.length === menuRows.length) {
    menuRows.forEach((row, index) => {
      const rowEl = container.children[index];
      const select = rowEl?.querySelector('.menu-type-select');
      if (select) {
        select.setAttribute('aria-label', `Tipo de menú (preferencia ${index + 1})`);
        syncSelectOptions(select, row);
      }

      if (showQtyAndRemove) {
        const qtyInput = rowEl?.querySelector('.menu-qty-input');
        if (qtyInput) {
          qtyInput.setAttribute('aria-label', `Cantidad de personas para preferencia ${index + 1}`);
          qtyInput.max = String(Math.max(1, totalGuests));
          if (document.activeElement !== qtyInput) {
            qtyInput.value = row.count === '' ? '' : String(row.count);
          }
        }
        const btnRemove = rowEl?.querySelector('.btn-remove-menu');
        if (btnRemove) {
          btnRemove.setAttribute('aria-label', `Eliminar preferencia de menú ${index + 1}`);
        }
      }
    });

    updateMenuValidation();
    return;
  }

  const activeId = document.activeElement?.id || '';
  renderedStructureKey = structureKey;
  container.replaceChildren();

  menuRows.forEach((row, index) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'menu-row flex items-center gap-2 animate-dropdown';
    rowEl.dataset.rowId = row.id;

    // Selector de tipo de menú
    const selectWrapper = document.createElement('div');
    selectWrapper.className = 'flex-1';

    const select = document.createElement('select');
    select.id = `menu-type-${row.id}`;
    select.name = `menu-type-${row.id}`;
    select.setAttribute('aria-label', `Tipo de menú (preferencia ${index + 1})`);
    select.className = 'input-boho menu-type-select w-full cursor-pointer h-[48px]';
    select.required = true;

    syncSelectOptions(select, row);

    select.addEventListener('change', (e) => {
      row.value = e.target.value;
      renderMenuRows();
    });

    selectWrapper.appendChild(select);
    rowEl.appendChild(selectWrapper);

    // Si es más de 1 persona (o hay múltiples filas), mostrar selector de cantidad y botón de quitar
    if (showQtyAndRemove) {
      const qtyWrapper = document.createElement('div');
      qtyWrapper.className = 'w-[74px] shrink-0';

      const qtyInput = document.createElement('input');
      qtyInput.type = 'number';
      qtyInput.inputMode = 'numeric';
      qtyInput.id = `menu-qty-${row.id}`;
      qtyInput.name = `menu-qty-${row.id}`;
      qtyInput.setAttribute('aria-label', `Cantidad de personas para preferencia ${index + 1}`);
      qtyInput.className = 'input-boho menu-qty-input text-center h-[48px] px-2 font-medium';
      qtyInput.min = '1';
      qtyInput.max = String(Math.max(1, totalGuests));
      qtyInput.value = row.count === '' ? '' : String(row.count);
      qtyInput.required = true;

      qtyInput.addEventListener('input', (e) => {
        const rawVal = e.target.value.trim();
        row.count = rawVal === '' ? '' : Math.max(0, parseInt(rawVal, 10) || 0);
        updateMenuValidation();
      });

      qtyWrapper.appendChild(qtyInput);
      rowEl.appendChild(qtyWrapper);

      // Botón para eliminar fila si hay más de 1 fila
      if (menuRows.length > 1) {
        const btnRemove = document.createElement('button');
        btnRemove.type = 'button';
        btnRemove.className = 'btn-remove-menu shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-terradark hover:bg-sand/40 transition-colors';
        btnRemove.title = 'Eliminar este menú';
        btnRemove.setAttribute('aria-label', `Eliminar preferencia de menú ${index + 1}`);
        btnRemove.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        `;

        btnRemove.addEventListener('click', () => {
          menuRows = menuRows.filter(r => r.id !== row.id);
          renderMenuRows();
        });

        rowEl.appendChild(btnRemove);
      }
    }

    container.appendChild(rowEl);
  });

  if (activeId) {
    const focusTarget = document.getElementById(activeId);
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus({ preventScroll: true });
    }
  }

  updateMenuValidation();
}

const btnAddMenu = document.getElementById('btn-add-menu');
if (btnAddMenu) {
  btnAddMenu.addEventListener('click', () => {
    const totalGuests = getTotalGuests();
    const takenValues = menuRows.map(r => r.value);
    const nextFree = MENU_OPTIONS.find(opt => !takenValues.includes(opt.value));

    if (nextFree && menuRows.length < Math.min(totalGuests, MENU_OPTIONS.length)) {
      // Si había 1 sola fila con el total de invitados, descontamos 1 para que la suma siga coincidiendo con totalGuests
      if (menuRows.length === 1 && (parseInt(menuRows[0].count, 10) || 0) > 1) {
        menuRows[0].count = (parseInt(menuRows[0].count, 10) || 1) - 1;
      }
      menuRows.push({
        id: ++menuRowIdCounter,
        value: nextFree.value,
        count: 1
      });
      renderMenuRows();
    }
  });
}

// Inicializar filas de menú en carga
renderMenuRows();

if (attendanceRadios.length > 0) {
  attendanceRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (e.target.value === 'yes') {
        const adultsEl = document.getElementById('adults-count');
        const kidsEl = document.getElementById('kids-count');
        const currentAdults = parseInt(adultsEl?.value, 10) || 0;
        const currentKids = parseInt(kidsEl?.value, 10) || 0;

        if (currentAdults === 0 && currentKids === 0 && adultsEl) {
          adultsEl.value = '1';
        }

        if (rsvpDetails) {
          rsvpDetails.disabled = false;
          rsvpDetails.classList.remove('hidden');
        }
        updateTotal({ pruneRows: false });
      } else {
        if (rsvpDetails) {
          rsvpDetails.classList.add('hidden');
          rsvpDetails.disabled = true;
        }
        const transferSection = document.getElementById('transfer-section');
        if (paymentTotalSection && transferSection?.classList.contains('hidden')) {
          paymentTotalSection.classList.add('hidden');
        }
      }
    });
  });
}

if (rsvpForm) {
  rsvpForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const btnSubmit = document.getElementById('btn-submit-rsvp');
    const originalText = btnSubmit ? btnSubmit.textContent : 'Enviar respuesta';

    const nombreInput = guestNameInput?.value.trim() || '';
    if (!nombreInput) {
      if (guestNameInput) {
        guestNameInput.setAttribute('aria-invalid', 'true');
        guestNameInput.focus();
      }
      showToast('Ingresá tu nombre', 'Por favor completá tu nombre y apellido.', 'error');
      return;
    }

    const asisteVal = document.querySelector('input[name="attendance"]:checked')?.value;
    const asiste = asisteVal === 'yes' ? 'Sí' : 'No';
    const mayores = parseInt(document.getElementById('adults-count')?.value, 10) || 0;
    const menores = parseInt(document.getElementById('kids-count')?.value, 10) || 0;
    const total = (mayores * PRICE_ADULT) + (menores * PRICE_CHILD);

    // Validación de asistencia
    if (asisteVal === 'yes') {
      const totalGuests = mayores + menores;
      if (totalGuests < 1) {
        showToast('Indicá la cantidad', 'Seleccioná al menos 1 persona (mayores o menores).', 'error');
        return;
      }

      if (menuRows.length > 1 && menuRows.some(r => (parseInt(r.count, 10) || 0) < 1)) {
        showToast('Revisá los menús', 'Cada preferencia de menú debe tener al menos 1 persona asignada.', 'error');
        return;
      }

      const assignedSum = menuRows.reduce((sum, r) => sum + (parseInt(r.count, 10) || 0), 0);
      if (assignedSum !== totalGuests) {
        const errorMsg = document.getElementById('menu-error-message');
        const errorText = document.getElementById('menu-error-text');
        if (errorMsg && errorText) {
          errorMsg.classList.remove('hidden');
          if (assignedSum > totalGuests) {
            errorText.textContent = `Asignaste ${assignedSum} menús en total para ${totalGuests} personas (${assignedSum - totalGuests} de más). Ajustá las cantidades para poder enviar tu respuesta.`;
          } else {
            errorText.textContent = `Indicaste que asisten ${totalGuests} personas pero solo asignaste ${assignedSum} menús (faltan ${totalGuests - assignedSum}). Ajustá las cantidades o agregá otra preferencia para continuar.`;
          }
          errorMsg.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth', block: 'center' });
        }
        showToast('Verificá los menús', `La cantidad de menús (${assignedSum}) debe coincidir con las personas (${totalGuests}).`, 'error');
        return;
      }
    }

    if (btnSubmit) {
      btnSubmit.textContent = 'Enviando...';
      btnSubmit.disabled = true;
    }

    const menuCounts = { normal: 0, celiaco: 0, vegetariano: 0, vegano: 0 };

    if (asisteVal === 'yes') {
      const totalGuests = mayores + menores;
      menuRows.forEach(r => {
        const count = menuRows.length === 1 ? totalGuests : (parseInt(r.count, 10) || 0);
        if (r.value in menuCounts) menuCounts[r.value] += count;
      });
    }

    const aclaracionesInput = document.getElementById('rsvp-notes')?.value.trim();
    const aclaraciones = aclaracionesInput ? aclaracionesInput : '-';

    const payload = {
      nombre: nombreInput,
      asiste,
      mayores: asisteVal === 'yes' ? mayores : 0,
      menores: asisteVal === 'yes' ? menores : 0,
      total: asisteVal === 'yes' ? total : 0,
      sinRestricciones: menuCounts.normal,
      celiaco: menuCounts.celiaco,
      vegetariano: menuCounts.vegetariano,
      vegano: menuCounts.vegano,
      aclaraciones
    };

    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxprt3uP2Psq6DfIo0K9gdoiqQW33SD4CeFLqvnqkLkjKsWGoI7MUPpUpfw6mjrGdw/exec';
    const { signal, cleanup } = createTimeoutSignal(RSVP_FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        body: JSON.stringify(payload),
        signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const result = await response.json();
      if (!result || result.status !== 'success') {
        throw new Error(result?.message || 'La planilla no pudo registrar la confirmación.');
      }

      if (asisteVal === 'no') {
        showToast('¡Qué pena!', 'Gracias por avisar.');
      } else {
        showToast('¡Respuesta enviada!', 'Te esperamos.');

        // Lanzar confetti si asiste y no tiene movimiento reducido activado
        if (typeof confetti === 'function' && !reducedMotionQuery.matches) {
          confetti({
            particleCount: 120,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#9caa8b', '#cfd7c4', '#c97a51', '#e4c4ad']
          });
        }
      }

      const finalTotal = total;

      rsvpForm.reset();
      menuRows = [{ id: ++menuRowIdCounter, value: 'normal', count: 1 }];
      renderedStructureKey = '';
      renderMenuRows();

      if (rsvpDetails) {
        rsvpDetails.classList.add('hidden');
        rsvpDetails.disabled = true;
      }

      const transferSection = document.getElementById('transfer-section');
      if (asisteVal === 'yes' && finalTotal > 0) {
        saveStoredConfirmation({
          confirmed: true,
          adults: mayores,
          kids: menores,
          total: finalTotal,
          timestamp: Date.now()
        });
        revealTransferSection({ total: finalTotal, scroll: true });
      } else {
        clearStoredConfirmation();
        if (transferSection) {
          transferSection.classList.add('hidden', 'opacity-0', 'translate-y-10');
          transferSection.classList.remove('opacity-100', 'translate-y-0');
          const btnShowTransfer = document.getElementById('btn-show-transfer');
          if (btnShowTransfer) btnShowTransfer.setAttribute('aria-expanded', 'false');
        }
      }
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        showToast('La solicitud tardó demasiado', 'Verificá tu conexión e intentá enviar de nuevo.', 'error');
      } else {
        showToast('No se pudo guardar tu respuesta', 'Por favor verificá tu conexión e intentá enviar de nuevo.', 'error');
      }
      console.error('Error enviando RSVP:', error);
    } finally {
      cleanup();
      if (btnSubmit) {
        btnSubmit.textContent = originalText;
        btnSubmit.disabled = false;
      }
    }
  });
}

// Acceso directo a datos bancarios para quienes ya confirmaron
const btnShowTransfer = document.getElementById('btn-show-transfer');
if (btnShowTransfer) {
  btnShowTransfer.addEventListener('click', () => {
    const saved = readStoredConfirmation();
    const isAttending = document.querySelector('input[name="attendance"]:checked')?.value === 'yes';
    const currentTotal = isAttending
      ? ((parseInt(document.getElementById('adults-count')?.value, 10) || 0) * PRICE_ADULT) +
        ((parseInt(document.getElementById('kids-count')?.value, 10) || 0) * PRICE_CHILD)
      : 0;
    const savedTotal = getStoredTotal(saved);
    const totalToShow = savedTotal > 0 ? savedTotal : currentTotal;

    revealTransferSection({ total: totalToShow, scroll: true });
  });
}

// Función para mostrar el toast estandarizado
function showToast(title, subtitle = '', type = 'success') {
  const toast = document.getElementById('toast-success');
  const toastTitle = document.getElementById('toast-title');
  const toastSubtitle = document.getElementById('toast-subtitle');
  const iconSuccess = document.getElementById('toast-icon-success');
  const iconError = document.getElementById('toast-icon-error');

  if (!toast) return;

  let mainTitle = title;
  let subText = subtitle;

  // Soporte para paso de string único con salto de línea (\n)
  if (typeof title === 'string' && !subtitle) {
    if (title.includes('\n')) {
      const parts = title.split('\n');
      mainTitle = parts[0];
      subText = parts.slice(1).join('\n');
    }
  }

  if (toastTitle) {
    toastTitle.textContent = mainTitle || '';
  }
  if (toastSubtitle) {
    if (subText) {
      toastSubtitle.textContent = subText;
      toastSubtitle.classList.remove('hidden');
    } else {
      toastSubtitle.textContent = '';
      toastSubtitle.classList.add('hidden');
    }
  }

  // Manejo de iconos según el tipo (éxito o error)
  if (iconSuccess && iconError) {
    if (type === 'error') {
      iconSuccess.classList.add('hidden');
      iconError.classList.remove('hidden');
    } else {
      iconSuccess.classList.remove('hidden');
      iconError.classList.add('hidden');
    }
  }

  toast.classList.remove('-translate-y-24', 'opacity-0');
  toast.classList.add('translate-y-0', 'opacity-100');

  if (toast.hideTimeout) clearTimeout(toast.hideTimeout);

  toast.hideTimeout = setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('-translate-y-24', 'opacity-0');
  }, 4000);
}

// Copiar alias y CVU al portapapeles con microinteracción visual y háptica
const copyAliasBtn = document.getElementById('copy-alias-btn');
const copyCvuBtn = document.getElementById('copy-cvu-btn');

function triggerButtonFeedback(btn, successLabel) {
  if (!btn || btn.dataset.isCopying === 'true') return;
  btn.dataset.isCopying = 'true';

  const originalContent = btn.innerHTML;
  btn.classList.add('btn-copied');
  btn.innerHTML = `
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block shrink-0" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
    <span>${successLabel}</span>
  `;

  if (navigator.vibrate) {
    try { navigator.vibrate(35); } catch (_) {}
  }

  setTimeout(() => {
    btn.classList.remove('btn-copied');
    btn.innerHTML = originalContent;
    delete btn.dataset.isCopying;
  }, 2200);
}

function copyToClipboard(text, toastTitle, toastSubtitle, btn, successBtnLabel = '¡Copiado!') {
  const onSuccess = () => {
    showToast(toastTitle, toastSubtitle);
    if (btn) triggerButtonFeedback(btn, successBtnLabel);
  };
  const onError = () => {
    showToast('No se pudo copiar', 'Podés seleccionarlo y copiarlo manualmente.', 'error');
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(onSuccess)
      .catch(() => fallbackCopy(text, onSuccess, onError));
  } else {
    fallbackCopy(text, onSuccess, onError);
  }
}

function fallbackCopy(text, onSuccess, onError) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    const copied = document.execCommand('copy');
    if (copied) {
      if (onSuccess) onSuccess();
    } else if (onError) {
      onError();
    }
  } catch (err) {
    console.error('Error al copiar: ', err);
    if (onError) onError();
  } finally {
    document.body.removeChild(textarea);
  }
}

// TODO(provisional): Mantener sincronizado con Alias/CVU definitivos en index.html
if (copyAliasBtn) {
  copyAliasBtn.addEventListener('click', () => {
    const aliasEl = document.getElementById('account-alias');
    const aliasText = aliasEl ? aliasEl.textContent.trim() : 'noscasamos.eliyagus';
    copyToClipboard(aliasText, 'Alias copiado:', aliasText, copyAliasBtn, '¡Copiado!');
  });
}

if (copyCvuBtn) {
  copyCvuBtn.addEventListener('click', () => {
    const cvuEl = document.getElementById('account-cvu');
    const cvuText = cvuEl ? cvuEl.textContent.trim() : '0000003100001253125432';
    copyToClipboard(cvuText, 'CVU copiado:', cvuText, copyCvuBtn, '¡Copiado!');
  });
}

// Lógica de Precios y Total
const priceAdultDisplay = document.getElementById('price-adult-display');
const priceChildDisplay = document.getElementById('price-child-display');
const adultsInput = document.getElementById('adults-count');
const kidsInput = document.getElementById('kids-count');
const paymentTotalSection = document.getElementById('payment-total-section');
const paymentTotalAmount = document.getElementById('payment-total-amount');

// Actualizar textos de precios
if (priceAdultDisplay) priceAdultDisplay.textContent = `$ ${PRICE_ADULT.toLocaleString('es-AR')}`;
if (priceChildDisplay) priceChildDisplay.textContent = `$ ${PRICE_CHILD.toLocaleString('es-AR')}`;

function updateTotal({ pruneRows = false } = {}) {
  if (!adultsInput || !kidsInput || !paymentTotalAmount) return;

  const isAttending = document.querySelector('input[name="attendance"]:checked')?.value === 'yes';
  if (!isAttending) {
    const transferSection = document.getElementById('transfer-section');
    if (paymentTotalSection && transferSection?.classList.contains('hidden')) {
      paymentTotalSection.classList.add('hidden');
    }
    return;
  }

  const adults = parseInt(adultsInput.value, 10) || 0;
  const kids = parseInt(kidsInput.value, 10) || 0;
  const total = (adults * PRICE_ADULT) + (kids * PRICE_CHILD);

  if (total > 0) {
    paymentTotalAmount.textContent = `$ ${total.toLocaleString('es-AR')}`;
    if (paymentTotalSection) paymentTotalSection.classList.remove('hidden');
  } else if (paymentTotalSection) {
    paymentTotalSection.classList.add('hidden');
  }

  renderMenuRows({ pruneRows });
}

if (adultsInput && kidsInput) {
  adultsInput.addEventListener('input', () => updateTotal({ pruneRows: false }));
  kidsInput.addEventListener('input', () => updateTotal({ pruneRows: false }));

  const handleGuestCommit = () => {
    updateTotal({ pruneRows: hasAnyGuestInputValue() && getTotalGuests() > 0 });
  };
  adultsInput.addEventListener('change', handleGuestCommit);
  kidsInput.addEventListener('change', handleGuestCommit);
  adultsInput.addEventListener('blur', handleGuestCommit);
  kidsInput.addEventListener('blur', handleGuestCommit);
}

// ============ CARRUSEL DE PORTADA (HERO FOTO) ============
function initHeroCarousel({ startIndex = 1, autoplayMs = 6000, autoplayEnabled = true } = {}) {
  const root = document.getElementById('hero-photo');
  if (!root || PHOTOS.length === 0) return null;

  const slidesContainer = root.querySelector('[data-carousel-slides]');
  const dotsContainer = root.querySelector('[data-carousel-dots]');
  const prevBtn = root.querySelector('[data-carousel-prev]');
  const nextBtn = root.querySelector('[data-carousel-next]');

  if (!slidesContainer) return null;

  let currentIndex = ((startIndex % PHOTOS.length) + PHOTOS.length) % PHOTOS.length;
  let autoplayTimer = null;
  let isPausedByHover = false;
  let isAutoplayActive = autoplayEnabled;
  let touchStartX = 0;
  let touchStartY = 0;
  let isSwiping = false;

  const slideEls = [];
  const dotEls = [];

  slidesContainer.replaceChildren();
  PHOTOS.forEach((photo, idx) => {
    const slide = document.createElement('div');
    slide.className = 'hero-slide';

    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.alt;
    img.draggable = false;
    img.decoding = idx === currentIndex ? 'sync' : 'async';
    img.className = 'w-full h-full object-cover';
    img.style.objectPosition = photo.heroPos || '50% 50%';

    slide.appendChild(img);
    slidesContainer.appendChild(slide);
    slideEls.push(slide);
  });

  if (dotsContainer) {
    dotsContainer.replaceChildren();
    PHOTOS.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Ver foto ${idx + 1} de ${PHOTOS.length}`);
      dot.addEventListener('click', () => {
        goTo(idx);
        restartAutoplay();
      });
      dotsContainer.appendChild(dot);
      dotEls.push(dot);
    });
  }

  function render() {
    slideEls.forEach((slide, idx) => {
      slide.classList.toggle('is-active', idx === currentIndex);
    });

    dotEls.forEach((dot, idx) => {
      const active = idx === currentIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  function goTo(index) {
    currentIndex = ((index % PHOTOS.length) + PHOTOS.length) % PHOTOS.length;
    render();
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function startAutoplay() {
    isAutoplayActive = true;
    stopAutoplay();
    if (reducedMotionQuery.matches || autoplayMs <= 0 || isPausedByHover) return;
    autoplayTimer = setInterval(() => {
      if (document.hidden) return;
      goTo(currentIndex + 1);
    }, autoplayMs);
  }

  function restartAutoplay() {
    if (isAutoplayActive) startAutoplay();
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      goTo(currentIndex - 1);
      restartAutoplay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      goTo(currentIndex + 1);
      restartAutoplay();
    });
  }

  root.addEventListener('mouseenter', () => {
    isPausedByHover = true;
    stopAutoplay();
  });

  root.addEventListener('mouseleave', () => {
    isPausedByHover = false;
    if (isAutoplayActive) startAutoplay();
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(currentIndex - 1);
      restartAutoplay();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(currentIndex + 1);
      restartAutoplay();
    }
  });

  root.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    isSwiping = true;
    stopAutoplay();
  }, { passive: true });

  root.addEventListener('touchend', (e) => {
    if (!isSwiping || e.changedTouches.length !== 1) return;
    isSwiping = false;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      goTo(dx < 0 ? currentIndex + 1 : currentIndex - 1);
    }
    if (isAutoplayActive) startAutoplay();
  }, { passive: true });

  root.addEventListener('touchcancel', () => {
    isSwiping = false;
    if (isAutoplayActive) startAutoplay();
  }, { passive: true });

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => {
      if (reducedMotionQuery.matches) stopAutoplay();
      else if (isAutoplayActive) startAutoplay();
    });
  }

  render();
  if (isAutoplayActive) startAutoplay();

  return { goTo, startAutoplay, stopAutoplay };
}

function revealVisibleFadeIns() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  document.querySelectorAll('.fade-in:not(.visible)').forEach((el) => {
    if (reducedMotionQuery.matches) {
      el.classList.add('visible');
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.98 && rect.bottom > 0) {
      el.classList.add('visible');
      fadeInObserver.unobserve(el);
    }
  });
}

// ============ MÚSICA DE FONDO (public/musica.mp3) ============
function initBackgroundMusic({ isEnvelopeOpen = () => true } = {}) {
  const audio = document.getElementById('bg-music');
  const toggleBtn = document.getElementById('btn-toggle-music');
  const iconOn = document.getElementById('icon-music-on');
  const iconOff = document.getElementById('icon-music-off');

  if (!audio) {
    return { start: () => {}, pause: () => {} };
  }

  const TARGET_VOLUME = 0.45;
  const FADE_DURATION_MS = 1400;
  const FADE_STEP_MS = 70;

  let fadeTimer = null;
  let userMuted = false;
  let hasStarted = false;

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function updateUI(muted) {
    if (iconOn) iconOn.classList.toggle('hidden', muted);
    if (iconOff) iconOff.classList.toggle('hidden', !muted);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(muted));
      toggleBtn.setAttribute('aria-label', muted ? 'Activar música' : 'Silenciar música');
      toggleBtn.setAttribute('title', muted ? 'Activar música' : 'Silenciar música');
    }
  }

  function fadeIn() {
    clearFade();
    const steps = Math.max(1, Math.round(FADE_DURATION_MS / FADE_STEP_MS));
    const delta = TARGET_VOLUME / steps;
    let current = 0;
    audio.volume = 0;
    fadeTimer = setInterval(() => {
      current = Math.min(TARGET_VOLUME, current + delta);
      audio.volume = current;
      if (current >= TARGET_VOLUME) clearFade();
    }, FADE_STEP_MS);
  }

  function playWithFade() {
    hasStarted = true;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          fadeIn();
          updateUI(false);
        })
        .catch(() => {
          updateUI(true);
        });
    } else {
      fadeIn();
      updateUI(false);
    }
  }

  function start() {
    if (userMuted) {
      updateUI(true);
      return;
    }
    playWithFade();
  }

  function pause() {
    clearFade();
    audio.pause();
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (audio.paused) {
        userMuted = false;
        playWithFade();
      } else {
        userMuted = true;
        pause();
        updateUI(true);
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
    } else if (hasStarted && !userMuted && isEnvelopeOpen()) {
      playWithFade();
    }
  });

  updateUI(false);

  return { start, pause };
}

// ============ APERTURA Y CIERRE TIPO CORTINA ============
function initEnvelopeOverlay({ onStartOpen, onOpen, onReset } = {}) {
  const overlay = document.getElementById('envelope-overlay');
  const openTriggers = document.querySelectorAll('[data-envelope-open]');
  const floatingControls = document.getElementById('floating-controls');
  const replayBtn = document.getElementById('btn-replay-envelope');

  function setControlsVisible(visible) {
    if (!floatingControls) return;
    floatingControls.classList.toggle('hidden', !visible);
    floatingControls.classList.toggle('flex', visible);
  }

  if (!overlay) {
    document.body.classList.add('is-revealed');
    if (typeof onOpen === 'function') onOpen();
    return { isOpen: () => true };
  }

  let isOpening = false;
  let isClosing = false;
  let isOpened = false;
  let finishTimer = null;
  let revealTimer = null;
  let hideTimer = null;

  function clearTimers() {
    if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
  }

  function finishOpen(hideAfter = 250) {
    isOpening = false;
    isClosing = false;
    isOpened = true;
    overlay.classList.add('is-opened');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('overflow-hidden');
    document.body.classList.add('is-revealed');
    setControlsVisible(true);
    if (typeof onOpen === 'function') onOpen();
    hideTimer = setTimeout(() => {
      overlay.classList.add('hidden');
    }, reducedMotionQuery.matches ? 0 : hideAfter);
  }

  function openEnvelope() {
    if (isOpening || isClosing || isOpened) return;
    isOpening = true;
    clearTimers();
    if (typeof onStartOpen === 'function') onStartOpen();
    overlay.classList.add('is-opening');

    if (reducedMotionQuery.matches) {
      finishOpen(0);
      return;
    }

    revealTimer = setTimeout(() => {
      document.body.classList.remove('overflow-hidden');
      document.body.classList.add('is-revealed');
      if (typeof onOpen === 'function') onOpen();
    }, 250);

    finishTimer = setTimeout(() => finishOpen(250), 950);
  }

  function closeEnvelope() {
    if (isOpening || isClosing || !isOpened) return;
    isClosing = true;
    clearTimers();

    setControlsVisible(false);
    document.body.classList.add('overflow-hidden');

    overlay.classList.remove('hidden', 'is-opened');
    overlay.classList.add('is-opening');
    overlay.setAttribute('aria-hidden', 'false');

    if (reducedMotionQuery.matches) {
      overlay.classList.remove('is-opening');
      window.scrollTo({ top: 0, behavior: 'auto' });
      document.body.classList.remove('is-revealed');
      if (typeof onReset === 'function') onReset();
      isClosing = false;
      isOpened = false;
      return;
    }

    // Force reflow so the reverse slide transition always starts from ±102%
    void overlay.offsetWidth;
    overlay.classList.remove('is-opening');

    finishTimer = setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      document.body.classList.remove('is-revealed');
      if (typeof onReset === 'function') onReset();
      isClosing = false;
      isOpened = false;
    }, 980);
  }

  openTriggers.forEach((el) => {
    el.addEventListener('click', openEnvelope);
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', closeEnvelope);
  }

  document.body.classList.add('overflow-hidden');

  return { isOpen: () => isOpened };
}

const heroCarousel = initHeroCarousel({
  startIndex: 1,
  autoplayMs: 6000,
  autoplayEnabled: false,
});

let envelopeState = { isOpen: () => false };
const bgMusic = initBackgroundMusic({
  isEnvelopeOpen: () => envelopeState.isOpen(),
});

envelopeState = initEnvelopeOverlay({
  onStartOpen: () => {
    bgMusic.start();
  },
  onOpen: () => {
    requestAnimationFrame(revealVisibleFadeIns);
    if (heroCarousel) heroCarousel.startAutoplay();
  },
  onReset: () => {
    bgMusic.pause();
    if (heroCarousel) heroCarousel.stopAutoplay();
  },
});
