// Configuración editable (mantener PRICE_ADULT / PRICE_CHILD sincronizados con apps-script/Code.gs)
const PRICE_ADULT = 90000;
const PRICE_CHILD = 45000;
const RSVP_STORAGE_KEY = 'rsvp_eli_agus_confirmed_v1';
const RSVP_FETCH_TIMEOUT_MS = 15000;
const MOCKUP_STORAGE_KEY = 'invitation_mockup_variant';

// Fuente única de fotos optimizadas (WebP en public/fotos/)
const PHOTOS = [
  {
    src: '/fotos/01-mirada-campo.webp',
    alt: 'Eliana y Agustín mirándose en el campo al atardecer',
    cardPos: '50% 25%',
    heroPos: '50% 28%',
  },
  {
    src: '/fotos/02-risa-atardecer.webp',
    alt: 'Eliana y Agustín riendo en el campo con el sol de atardecer',
    cardPos: '50% 40%',
    heroPos: '50% 42%',
  },
  {
    src: '/fotos/03-brindis-picnic.webp',
    alt: 'Eliana y Agustín brindando con copas de vino en un picnic',
    cardPos: '50% 45%',
    heroPos: '50% 52%',
  },
  {
    src: '/fotos/04-abrazo-bosque.webp',
    alt: 'Eliana y Agustín abrazados en un claro del bosque',
    cardPos: '50% 38%',
    heroPos: '50% 48%',
  },
  {
    src: '/fotos/05-beso-campo.webp',
    alt: 'Beso entre Eliana y Agustín al atardecer en el campo',
    cardPos: '50% 48%',
    heroPos: '50% 48%',
  },
  {
    src: '/fotos/06-silueta-atardecer.webp',
    alt: 'Silueta a contraluz de Eliana y Agustín con un ramo de flores',
    cardPos: '50% 28%',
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
    select.className = 'input-boho menu-type-select w-full bg-white cursor-pointer h-[48px]';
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
          total: finalTotal,
          timestamp: Date.now()
        });
        revealTransferSection({ total: finalTotal, scroll: true });
      } else if (transferSection) {
        transferSection.classList.add('hidden', 'opacity-0', 'translate-y-10');
        transferSection.classList.remove('opacity-100', 'translate-y-0');
        const btnShowTransfer = document.getElementById('btn-show-transfer');
        if (btnShowTransfer) btnShowTransfer.setAttribute('aria-expanded', 'false');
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
    const totalToShow = saved?.total > 0 ? saved.total : currentTotal;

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

// Restaurar visibilidad de datos bancarios si el invitado ya había confirmado anteriormente
const storedConfirmation = readStoredConfirmation();
if (storedConfirmation?.confirmed) {
  revealTransferSection({
    total: storedConfirmation.total || 0,
    scroll: false,
  });
}

// ============ CARRUSELES REUTILIZABLES ============
function initCarousel({
  rootId,
  mode = 'slide',
  startIndex = 0,
  autoplayMs = 5000,
  posKey = 'cardPos',
  lazyExceptInitial = false,
}) {
  const root = document.getElementById(rootId);
  if (!root || PHOTOS.length === 0) return null;

  const track = root.querySelector('[data-carousel-track]');
  const slidesContainer = root.querySelector('[data-carousel-slides]');
  const dotsContainer = root.querySelector('[data-carousel-dots]');
  const counterEl = root.querySelector('[data-carousel-counter]');
  const prevBtn = root.querySelector('[data-carousel-prev]');
  const nextBtn = root.querySelector('[data-carousel-next]');

  const targetContainer = mode === 'fade' ? slidesContainer : track;
  if (!targetContainer) return null;

  let currentIndex = ((startIndex % PHOTOS.length) + PHOTOS.length) % PHOTOS.length;
  let autoplayTimer = null;
  let isPausedByHover = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let isSwiping = false;

  const slideEls = [];
  const dotEls = [];
  let scrollRafId = null;

  targetContainer.replaceChildren();
  PHOTOS.forEach((photo, idx) => {
    const slide = document.createElement('div');
    if (mode === 'fade') {
      slide.className = 'hero-slide';
    } else if (mode === 'scroll') {
      slide.className = 'carousel-peek-slide';
    } else {
      slide.className = 'carousel-slide';
    }

    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.alt;
    img.draggable = false;
    img.decoding = idx === currentIndex ? 'sync' : 'async';
    if (lazyExceptInitial && idx !== currentIndex) {
      img.loading = 'lazy';
    }
    img.className = 'w-full h-full object-cover';
    img.style.objectPosition = photo[posKey] || '50% 50%';

    if (mode === 'scroll') {
      slide.addEventListener('click', () => {
        if (idx !== currentIndex) {
          goTo(idx);
          restartAutoplay();
        }
      });
    }

    slide.appendChild(img);
    targetContainer.appendChild(slide);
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

  function updateIndicators() {
    if (mode === 'fade' || mode === 'scroll') {
      slideEls.forEach((slide, idx) => {
        slide.classList.toggle('is-active', idx === currentIndex);
      });
    }

    dotEls.forEach((dot, idx) => {
      const active = idx === currentIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${PHOTOS.length}`;
    }
  }

  function scrollToIndex(idx, { instant = false } = {}) {
    if (!track) return;
    const targetSlide = slideEls[idx];
    if (!targetSlide) return;
    const left = targetSlide.offsetLeft - (track.clientWidth - targetSlide.clientWidth) / 2;
    track.scrollTo({
      left,
      behavior: instant || reducedMotionQuery.matches ? 'auto' : 'smooth',
    });
  }

  function render({ instant = false } = {}) {
    if (mode === 'slide' && track) {
      track.style.transform = `translate3d(-${currentIndex * 100}%, 0, 0)`;
    } else if (mode === 'scroll') {
      scrollToIndex(currentIndex, { instant });
    }
    updateIndicators();
  }

  function goTo(index, options) {
    currentIndex = ((index % PHOTOS.length) + PHOTOS.length) % PHOTOS.length;
    render(options);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function startAutoplay() {
    stopAutoplay();
    if (reducedMotionQuery.matches || autoplayMs <= 0 || isPausedByHover) return;
    autoplayTimer = setInterval(() => {
      if (document.hidden || root.offsetParent === null) return;
      goTo(currentIndex + 1);
    }, autoplayMs);
  }

  function restartAutoplay() {
    startAutoplay();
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
    startAutoplay();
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

  if (mode === 'scroll' && track) {
    track.addEventListener('scroll', () => {
      if (scrollRafId !== null) return;
      scrollRafId = requestAnimationFrame(() => {
        scrollRafId = null;
        const centerX = track.scrollLeft + track.clientWidth / 2;
        let nearestIdx = currentIndex;
        let nearestDist = Infinity;
        slideEls.forEach((slide, idx) => {
          const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
          const dist = Math.abs(slideCenter - centerX);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIdx = idx;
          }
        });
        if (nearestIdx !== currentIndex) {
          currentIndex = nearestIdx;
          updateIndicators();
        }
      });
    }, { passive: true });
  } else {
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
      startAutoplay();
    }, { passive: true });

    root.addEventListener('touchcancel', () => {
      isSwiping = false;
      startAutoplay();
    }, { passive: true });
  }

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', () => {
      if (reducedMotionQuery.matches) stopAutoplay();
      else startAutoplay();
    });
  }

  render({ instant: true });
  startAutoplay();

  return { goTo, startAutoplay, stopAutoplay };
}

initCarousel({
  rootId: 'card-carousel',
  mode: 'scroll',
  startIndex: 0,
  autoplayMs: 0,
  posKey: 'cardPos',
  lazyExceptInitial: true,
});

initCarousel({
  rootId: 'hero-photo',
  mode: 'fade',
  startIndex: 1,
  autoplayMs: 6000,
  posKey: 'heroPos',
  lazyExceptInitial: false,
});

// ============ SOBRE INTERACTIVO (Mockup 4 · Prueba) ============
function initEnvelopeOverlay({ onOpen } = {}) {
  const overlay = document.getElementById('envelope-overlay');
  const trigger = document.getElementById('envelope-trigger');
  const openBtn = document.getElementById('btn-open-envelope');
  const replayBtn = document.getElementById('btn-replay-envelope');

  if (!overlay) {
    return { reset: () => {}, deactivate: () => {} };
  }

  let openTimer = null;
  let isOpening = false;
  let isOpened = false;

  function clearOpenTimer() {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
  }

  function finishOpen() {
    isOpening = false;
    isOpened = true;
    overlay.classList.add('is-opened');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('overflow-hidden');
    if (replayBtn) replayBtn.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (typeof onOpen === 'function') onOpen();
  }

  function openEnvelope() {
    if (isOpening || isOpened || document.body.dataset.mockup !== '4') return;
    isOpening = true;
    if (reducedMotionQuery.matches) {
      overlay.classList.add('is-opening');
      finishOpen();
      return;
    }
    overlay.classList.add('is-opening');
    openTimer = setTimeout(finishOpen, 720);
  }

  function reset() {
    clearOpenTimer();
    isOpening = false;
    isOpened = false;
    overlay.classList.remove('is-opening', 'is-opened');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('overflow-hidden');
    if (replayBtn) replayBtn.classList.add('hidden');
  }

  function deactivate() {
    clearOpenTimer();
    isOpening = false;
    isOpened = false;
    overlay.classList.remove('is-opening', 'is-opened');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('overflow-hidden');
    if (replayBtn) replayBtn.classList.add('hidden');
  }

  if (trigger) {
    trigger.addEventListener('click', openEnvelope);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openEnvelope();
      }
    });
  }

  if (openBtn) {
    openBtn.addEventListener('click', openEnvelope);
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'auto' });
      reset();
    });
  }

  return { reset, deactivate };
}

// ============ SELECTOR DE MOCKUPS (1 / 2 / 3 / 4) ============
function initMockupSwitcher() {
  const validMockups = new Set(['1', '2', '3', '4']);
  const buttons = document.querySelectorAll('[data-set-mockup]');
  const heroClassic = document.getElementById('hero-classic');
  const heroPhoto = document.getElementById('hero-photo');

  function revealVisibleFadeIns() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.fade-in:not(.visible)').forEach((el) => {
      if (el.offsetParent === null) return;
      if (reducedMotionQuery.matches) {
        el.classList.add('visible');
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.98 && rect.bottom > 0) {
        el.classList.add('visible');
        fadeInObserver.unobserve(el);
      } else {
        fadeInObserver.observe(el);
      }
    });
  }

  const envelopeController = initEnvelopeOverlay({
    onOpen: () => requestAnimationFrame(revealVisibleFadeIns),
  });

  function normalizeMockupId(rawId) {
    const str = String(rawId ?? '');
    if (str === '5') return '4';
    return validMockups.has(str) ? str : '1';
  }

  function setMockup(rawId, { scrollTop = false } = {}) {
    const id = normalizeMockupId(rawId);
    document.body.dataset.mockup = id;
    document.body.dataset.layout = id === '4' ? 'fluid' : 'cards';

    buttons.forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.setMockup === id));
    });

    if (heroClassic) heroClassic.setAttribute('aria-hidden', String(id !== '1'));
    if (heroPhoto) heroPhoto.setAttribute('aria-hidden', String(id === '1'));

    if (id === '4') {
      envelopeController.reset();
    } else {
      envelopeController.deactivate();
    }

    try {
      localStorage.setItem(MOCKUP_STORAGE_KEY, id);
    } catch (_) {}

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mockup', id);
      window.history.replaceState({}, '', url);
    } catch (_) {}

    if (scrollTop) {
      window.scrollTo({
        top: 0,
        behavior: id === '4' || reducedMotionQuery.matches ? 'auto' : 'smooth',
      });
    }

    requestAnimationFrame(revealVisibleFadeIns);
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setMockup(btn.dataset.setMockup, { scrollTop: true });
    });
  });

  let initial = '1';
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('mockup');
    if (fromQuery === '5' || (fromQuery && validMockups.has(fromQuery))) {
      initial = normalizeMockupId(fromQuery);
    } else {
      const fromStorage = localStorage.getItem(MOCKUP_STORAGE_KEY);
      if (fromStorage === '5' || (fromStorage && validMockups.has(fromStorage))) {
        initial = normalizeMockupId(fromStorage);
      }
    }
  } catch (_) {}

  setMockup(initial, { scrollTop: false });
}

initMockupSwitcher();
