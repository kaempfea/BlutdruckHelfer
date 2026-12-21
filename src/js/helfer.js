// BlutdruckHelfer – Interaktive Helfer (Blutdruck-Tagebuch & Arztgespräch-Checkliste)
// 100 % lokal im Browser (localStorage). Keine Netzwerkanfragen, kein Tracking.
(() => {
  'use strict';

  const KEY_BP = 'bh-bp-entries-v1';
  const KEY_TARGET = 'bh-bp-target-v1';
  const KEY_CL_CHECKED = 'bh-cl-checked-v1';
  const KEY_CL_CUSTOM = 'bh-cl-custom-v1';

  const readJSON = (k, fallback) => {
    try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : fallback; }
    catch { return fallback; }
  };
  const writeJSON = (k, val) => {
    try { localStorage.setItem(k, JSON.stringify(val)); } catch { /* Speicher voll/blockiert */ }
  };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Druckdatum setzen
  const todayStr = new Date().toLocaleDateString('de-DE');
  document.querySelectorAll('[data-print-date]').forEach((el) => { el.textContent = todayStr; });

  /* =====================================================================
     1. BLUTDRUCK-TAGEBUCH & RECHNER
     ===================================================================== */
  const bpForm = document.getElementById('bp-form');
  if (bpForm) {
    const dateEl = document.getElementById('bp-date');
    const timeEl = document.getElementById('bp-time');
    const periodEl = document.getElementById('bp-period');
    const sysEl = document.getElementById('bp-sys');
    const diaEl = document.getElementById('bp-dia');
    const pulseEl = document.getElementById('bp-pulse');
    const noteEl = document.getElementById('bp-note');
    const fbEl = document.getElementById('bp-feedback');
    const tbody = document.getElementById('bp-tbody');

    const targetForm = document.getElementById('bp-target-form');
    const targetSys = document.getElementById('target-sys');
    const targetDia = document.getElementById('target-dia');
    const targetDisplay = document.getElementById('bp-target-display');

    let entries = readJSON(KEY_BP, []);
    let range = '7';

    const setNowDefaults = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      dateEl.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      timeEl.value = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
      periodEl.value = now.getHours() < 12 ? 'morgens' : now.getHours() >= 17 ? 'abends' : 'sonstige';
    };
    setNowDefaults();

    const renderTarget = () => {
      const t = readJSON(KEY_TARGET, null);
      if (t && t.sys && t.dia) {
        targetSys.value = t.sys;
        targetDia.value = t.dia;
        targetDisplay.textContent = `Gespeicherter Zielwert (zu Hause): unter ${t.sys} / ${t.dia} mmHg`;
      } else {
        targetDisplay.textContent = 'Noch kein persönlicher Zielwert eingetragen – bitte beim nächsten Termin erfragen.';
      }
    };
    renderTarget();

    targetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = Number(targetSys.value), d = Number(targetDia.value);
      if (s >= 80 && s <= 200 && d >= 50 && d <= 130 && s > d) {
        writeJSON(KEY_TARGET, { sys: s, dia: d });
        renderTarget();
      } else {
        targetDisplay.textContent = 'Bitte gültige Werte eingeben (oberer Wert größer als unterer Wert).';
      }
    });

    const periodLabel = { morgens: 'Morgens', abends: 'Abends', sonstige: 'Sonstige' };

    const filterEntries = () => {
      const sorted = [...entries].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
      if (range === 'all') return sorted;
      const days = Number(range);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      const cutStr = cutoff.toISOString().slice(0, 10);
      return sorted.filter((e) => e.date >= cutStr);
    };

    const avg = (list, key) => {
      const vals = list.map((x) => x[key]).filter((v) => typeof v === 'number' && !Number.isNaN(v));
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    };

    const renderBP = () => {
      const list = filterEntries();
      const sAll = avg(list, 'sys'), dAll = avg(list, 'dia'), pAll = avg(list, 'pulse');
      const morn = list.filter((e) => e.period === 'morgens');
      const eve = list.filter((e) => e.period === 'abends');

      document.getElementById('stat-all').innerHTML = sAll !== null
        ? `${sAll} / ${dAll} <span class="text-base font-sans font-normal text-ink-soft">mmHg</span>`
        : '– / – <span class="text-base font-sans font-normal text-ink-soft">mmHg</span>';
      document.getElementById('stat-count').textContent = `${list.length} ${list.length === 1 ? 'Messung' : 'Messungen'}`;

      const sM = avg(morn, 'sys'), dM = avg(morn, 'dia');
      document.getElementById('stat-morning').textContent = sM !== null ? `${sM} / ${dM}` : '– / –';
      document.getElementById('stat-morning-n').textContent = `${morn.length} ${morn.length === 1 ? 'Messung' : 'Messungen'}`;

      const sE = avg(eve, 'sys'), dE = avg(eve, 'dia');
      document.getElementById('stat-evening').textContent = sE !== null ? `${sE} / ${dE}` : '– / –';
      document.getElementById('stat-evening-n').textContent = `${eve.length} ${eve.length === 1 ? 'Messung' : 'Messungen'}`;

      document.getElementById('stat-pulse').innerHTML = pAll !== null
        ? `${pAll} <span class="text-base font-sans font-normal text-ink-soft">/Min.</span>`
        : '– <span class="text-base font-sans font-normal text-ink-soft">/Min.</span>';

      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-ink-soft">Keine Messwerte im gewählten Zeitraum.</td></tr>';
        return;
      }

      tbody.innerHTML = list.map((item) => {
        const dFmt = item.date.split('-').reverse().join('.');
        return `<tr class="border-b border-cream-200/80">
          <td class="py-3 pr-3 whitespace-nowrap">${esc(dFmt)}, ${esc(item.time)}</td>
          <td class="py-3 pr-3">${esc(periodLabel[item.period] || item.period)}</td>
          <td class="py-3 pr-3 font-bold text-navy">${item.sys} / ${item.dia}</td>
          <td class="py-3 pr-3">${item.pulse ?? '–'}</td>
          <td class="py-3 pr-3 text-ink-soft">${esc(item.note || '')}</td>
          <td class="no-print py-3 text-right"><button type="button" class="text-sm font-bold text-coral-700 underline underline-offset-4" data-del-bp="${esc(item.id)}" aria-label="Messung vom ${esc(dFmt)} löschen">Löschen</button></td>
        </tr>`;
      }).join('');
    };

    bpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const sys = Number(sysEl.value), dia = Number(diaEl.value);
      const pulse = pulseEl.value.trim() ? Number(pulseEl.value) : null;
      if (!dateEl.value || !timeEl.value || !sys || !dia || sys < 60 || sys > 280 || dia < 35 || dia > 180 || sys <= dia) {
        fbEl.className = 'mt-4 text-base font-bold text-coral-700';
        fbEl.textContent = 'Bitte prüfen Sie Ihre Eingaben: Datum, Uhrzeit und gültige Blutdruckwerte (oberer Wert größer als unterer Wert) sind erforderlich.';
        return;
      }
      if (pulse !== null && (pulse < 30 || pulse > 220)) {
        fbEl.className = 'mt-4 text-base font-bold text-coral-700';
        fbEl.textContent = 'Bitte einen plausiblen Puls (30–220) angeben oder das Feld leer lassen.';
        return;
      }
      entries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: dateEl.value,
        time: timeEl.value,
        period: periodEl.value,
        sys,
        dia,
        pulse,
        note: noteEl.value.trim(),
      });
      writeJSON(KEY_BP, entries);
      sysEl.value = ''; diaEl.value = ''; pulseEl.value = ''; noteEl.value = '';
      fbEl.className = 'mt-4 text-base font-bold text-sage-700';
      fbEl.textContent = `Gespeichert: ${sys} / ${dia} mmHg.`;
      renderBP();
    });

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-bp]');
      if (!btn) return;
      entries = entries.filter((x) => x.id !== btn.dataset.delBp);
      writeJSON(KEY_BP, entries);
      renderBP();
    });

    document.querySelectorAll('[data-bp-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        range = btn.dataset.bpRange;
        document.querySelectorAll('[data-bp-range]').forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
          b.classList.toggle('bg-navy-50', active);
          b.classList.toggle('border-navy', active);
        });
        renderBP();
      });
    });
    // Initial aktiver Filter
    const firstRange = document.querySelector('[data-bp-range="7"]');
    if (firstRange) { firstRange.classList.add('bg-navy-50', 'border-navy'); }

    let clearArmed = false;
    const clearBtn = document.getElementById('bp-clear-all');
    clearBtn.addEventListener('click', () => {
      if (!entries.length) return;
      if (!clearArmed) {
        clearArmed = true;
        clearBtn.textContent = 'Wirklich alle löschen? (erneut klicken)';
        setTimeout(() => { clearArmed = false; clearBtn.textContent = 'Alle Einträge löschen'; }, 5000);
        return;
      }
      entries = [];
      writeJSON(KEY_BP, entries);
      clearArmed = false;
      clearBtn.textContent = 'Alle Einträge löschen';
      renderBP();
    });

    document.getElementById('bp-export-csv').addEventListener('click', () => {
      const list = filterEntries();
      const header = 'Datum;Uhrzeit;Tageszeit;Systole_mmHg;Diastole_mmHg;Puls;Notiz';
      const rows = list.map((e) => [e.date, e.time, periodLabel[e.period] || e.period, e.sys, e.dia, e.pulse ?? '', `"${String(e.note || '').replace(/"/g, '""')}"`].join(';'));
      const blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blutdruck-tagebuch-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    renderBP();
  }

  /* =====================================================================
     2. ARZTGESPRÄCH-CHECKLISTE
     ===================================================================== */
  const clContainer = document.getElementById('cl-groups');
  if (clContainer) {
    const defaultGroups = [
      {
        title: 'Mein Aneurysma verstehen',
        items: [
          { id: 'a1', text: 'Wo genau liegt mein Aneurysma (Herzwand oder welcher Abschnitt der Aorta)?' },
          { id: 'a2', text: 'Wie groß ist der aktuelle Durchmesser und hat er sich seit der letzten Messung verändert?' },
          { id: 'a3', text: 'In welchen Abständen und mit welcher Untersuchung (Ultraschall, CT oder MRT) wird kontrolliert?' },
          { id: 'a4', text: 'Sollten enge Familienangehörige ebenfalls untersucht werden?' },
        ],
      },
      {
        title: 'Blutdruck & Medikamente',
        items: [
          { id: 'b1', text: 'Welcher Blutdruck-Zielwert gilt für meine Messungen zu Hause?' },
          { id: 'b2', text: 'Ab welchem oberen oder unteren Wert soll ich mich in der Praxis melden?' },
          { id: 'b3', text: 'Wann und wie oft soll ich zu Hause messen?' },
          { id: 'b4', text: 'Gibt es Wechselwirkungen oder Nebenwirkungen bei meinen Medikamenten, auf die ich achten sollte?' },
        ],
      },
      {
        title: 'Alltag, Bewegung & Reisen',
        items: [
          { id: 'c1', text: 'Welche Sportarten und welche Intensität sind für mich sicher und empfehlenswert?' },
          { id: 'c2', text: 'Welche Tätigkeiten im Alltag (z. B. Heben, Gartenarbeit) sollte ich meiden oder anpassen?' },
          { id: 'c3', text: 'Gibt es Besonderheiten bei Flugreisen, Sauna oder Höhenaufenthalten?' },
        ],
      },
      {
        title: 'Sicherheit & Notfall',
        items: [
          { id: 'd1', text: 'Welche Warnzeichen bedeuten für mich: sofort 112 rufen?' },
          { id: 'd2', text: 'Ist ein Aortenpass bzw. Notfallausweis für meine Unterlagen sinnvoll?' },
          { id: 'd3', text: 'Wen erreiche ich bei Fragen außerhalb der normalen Sprechzeiten?' },
        ],
      },
    ];

    let checked = new Set(readJSON(KEY_CL_CHECKED, []));
    let custom = readJSON(KEY_CL_CUSTOM, []);
    const counterEl = document.getElementById('cl-counter');

    const renderCL = () => {
      const groups = custom.length
        ? [...defaultGroups, { title: 'Meine eigenen Fragen', custom: true, items: custom }]
        : defaultGroups;

      clContainer.innerHTML = groups.map((g) => `
        <fieldset class="card p-6">
          <legend class="font-serif text-2xl font-semibold text-navy">${esc(g.title)}</legend>
          <ul class="mt-4 space-y-3" role="list">
            ${g.items.map((item) => `
              <li class="flex items-start gap-3">
                <input id="cl-${esc(item.id)}" type="checkbox" class="mt-1 h-6 w-6 shrink-0 rounded border-2 border-navy text-sage-700 accent-[#4A7C59]" data-cl-id="${esc(item.id)}" ${checked.has(item.id) ? 'checked' : ''}>
                <label for="cl-${esc(item.id)}" class="cursor-pointer leading-snug ${checked.has(item.id) ? 'font-bold text-navy' : 'text-ink'}">${esc(item.text)}</label>
                ${g.custom ? `<button type="button" class="no-print ml-auto text-sm font-bold text-coral-700 underline" data-cl-del="${esc(item.id)}" aria-label="Eigene Frage löschen">Entfernen</button>` : ''}
              </li>
            `).join('')}
          </ul>
        </fieldset>
      `).join('');

      const total = defaultGroups.reduce((n, g) => n + g.items.length, 0) + custom.length;
      counterEl.textContent = `${checked.size} von ${total} Fragen ausgewählt`;
    };

    clContainer.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-cl-id]');
      if (!cb) return;
      if (cb.checked) checked.add(cb.dataset.clId); else checked.delete(cb.dataset.clId);
      writeJSON(KEY_CL_CHECKED, [...checked]);
      renderCL();
    });

    clContainer.addEventListener('click', (e) => {
      const del = e.target.closest('[data-cl-del]');
      if (!del) return;
      const id = del.dataset.clDel;
      custom = custom.filter((x) => x.id !== id);
      checked.delete(id);
      writeJSON(KEY_CL_CUSTOM, custom);
      writeJSON(KEY_CL_CHECKED, [...checked]);
      renderCL();
    });

    document.getElementById('cl-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('cl-custom-input');
      const text = input.value.trim();
      if (!text) return;
      const id = `u-${Date.now()}`;
      custom.push({ id, text });
      checked.add(id);
      writeJSON(KEY_CL_CUSTOM, custom);
      writeJSON(KEY_CL_CHECKED, [...checked]);
      input.value = '';
      renderCL();
    });

    document.getElementById('cl-reset').addEventListener('click', () => {
      checked = new Set();
      writeJSON(KEY_CL_CHECKED, []);
      renderCL();
    });

    renderCL();
  }
})();
