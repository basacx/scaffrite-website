/* Booking form: crew size picker, date-range calendar, validation and submit.
   Loaded only on the booking page.

   Sending, error summary and validation helpers live in forms.js, which
   must load first. */
(function () {
    'use strict';

    var form = document.getElementById('bookingForm');
    if (!form) return;

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    var DISPLAY_FORMAT = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
    var LABEL_FORMAT = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    var DEFAULT_LABOURERS = 2;
    var MONTHS_AHEAD = 12; // how far ahead bookings can be made

    var endpoint = (form.dataset.endpoint || '').trim();
    var bookingEmail = form.dataset.email || '';

    var el = {
        labourerBtns: form.querySelectorAll('.labourer-btn'),
        labourerCount: document.getElementById('labourerCount'),
        projectType: document.getElementById('projectType'),
        month: document.getElementById('currentMonth'),
        grid: document.getElementById('calendarGrid'),
        prev: document.getElementById('prevMonth'),
        next: document.getElementById('nextMonth'),
        clear: document.getElementById('clearDates'),
        startDisplay: document.getElementById('startDateDisplay'),
        endDisplay: document.getElementById('endDateDisplay'),
        durationDisplay: document.getElementById('durationDisplay'),
        startInput: document.getElementById('startDate'),
        endInput: document.getElementById('endDate'),
        honeypot: document.getElementById('website'),
        remember: document.getElementById('rememberDetails'),
        errors: document.getElementById('formErrors'),
        status: document.getElementById('formStatus'),
        submit: form.querySelector('button[type="submit"]'),
        submitLabel: form.querySelector('[data-submit-label]')
    };

    var today = startOfDay(new Date());
    var firstMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    var lastMonth = new Date(today.getFullYear(), today.getMonth() + MONTHS_AHEAD, 1);
    var lastDay = new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0);
    var viewMonth = new Date(firstMonth);
    var focusDate = today;      // the day that holds keyboard focus in the grid
    var startDate = null;
    var endDate = null;
    var submitted = false;      // after the first submit, re-check fields as they change

    /* ---------- Date helpers ---------- */

    function startOfDay(d) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function addDays(d, n) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    }

    function sameDay(a, b) {
        return !!(a && b) && a.getTime() === b.getTime();
    }

    function clampDate(d) {
        if (d < today) return today;
        if (d > lastDay) return lastDay;
        return d;
    }

    // YYYY-MM-DD in local time. (toISOString() converts to UTC, which in
    // Queensland (UTC+10) shifts the date back by one day.)
    function toISODate(d) {
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    function fromISODate(s) {
        var p = s.split('-').map(Number);
        return new Date(p[0], p[1] - 1, p[2]);
    }

    function daysBetweenInclusive(a, b) {
        // Use UTC to avoid daylight-saving off-by-one errors.
        var utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
        var utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
        return Math.round((utcB - utcA) / 86400000) + 1;
    }

    function formatDate(d, format) {
        return d.toLocaleDateString('en-AU', format);
    }

    /* ---------- Labourer selection ---------- */

    function selectLabourers(count) {
        el.labourerCount.value = count;
        el.labourerBtns.forEach(function (btn) {
            btn.setAttribute('aria-pressed', String(Number(btn.dataset.value) === count));
        });
    }

    el.labourerBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            selectLabourers(Number(btn.dataset.value));
        });
    });

    /* ---------- Calendar ---------- */

    function renderCalendar() {
        var year = viewMonth.getFullYear();
        var month = viewMonth.getMonth();
        var firstWeekday = new Date(year, month, 1).getDay();
        var daysInMonth = new Date(year, month + 1, 0).getDate();

        el.month.textContent = MONTHS[month] + ' ' + year;
        el.prev.disabled = viewMonth.getTime() <= firstMonth.getTime();
        el.next.disabled = viewMonth.getTime() >= lastMonth.getTime();

        // Keep the focusable day inside the month being shown.
        if (focusDate.getMonth() !== month || focusDate.getFullYear() !== year) {
            focusDate = clampDate(new Date(year, month, 1));
        }

        var fragment = document.createDocumentFragment();

        for (var i = 0; i < firstWeekday; i++) {
            var blank = document.createElement('span');
            blank.setAttribute('aria-hidden', 'true');
            fragment.appendChild(blank);
        }

        for (var day = 1; day <= daysInMonth; day++) {
            var date = new Date(year, month, day);
            var cell = document.createElement('button');
            cell.type = 'button';
            cell.textContent = day;
            cell.className = 'calendar-day h-10 sm:h-11 rounded font-semibold text-sm relative';
            cell.dataset.date = toISODate(date);
            cell.tabIndex = sameDay(date, focusDate) ? 0 : -1;

            var label = formatDate(date, LABEL_FORMAT);

            if (date < today || date > lastDay) {
                cell.disabled = true;
                label += ', unavailable';
            } else {
                var isStart = sameDay(date, startDate);
                var isEnd = sameDay(date, endDate);
                cell.setAttribute('aria-pressed', String(isStart || isEnd));
                if (isStart || isEnd) {
                    cell.classList.add('selected');
                    label += isStart ? ', start date' : ', end date';
                }
                if (startDate && endDate && date > startDate && date < endDate) {
                    cell.classList.add('range');
                    label += ', in range';
                }
            }
            if (sameDay(date, today)) {
                cell.classList.add('is-today');
                cell.setAttribute('aria-current', 'date');
                label += ', today';
            }
            cell.setAttribute('aria-label', label);
            fragment.appendChild(cell);
        }

        el.grid.replaceChildren(fragment);
    }

    function focusDay(date) {
        var btn = el.grid.querySelector('[data-date="' + toISODate(date) + '"]');
        if (btn) btn.focus();
    }

    // Move keyboard focus to a date, paging the calendar if needed.
    function moveFocus(date) {
        focusDate = clampDate(date);
        var target = new Date(focusDate.getFullYear(), focusDate.getMonth(), 1);
        if (target.getTime() !== viewMonth.getTime()) {
            viewMonth = target;
        }
        renderCalendar();
        focusDay(focusDate);
    }

    function selectDate(date) {
        if (!startDate || endDate || date < startDate) {
            // Start a new range
            startDate = date;
            endDate = null;
        } else if (sameDay(date, startDate)) {
            // Picking the start again keeps it a one-day job
            endDate = null;
        } else {
            endDate = date;
        }
        focusDate = date;
        updateSummary();
        renderCalendar();
        focusDay(date);
    }

    function clearDates() {
        startDate = null;
        endDate = null;
        updateSummary();
        renderCalendar();
    }

    el.grid.addEventListener('click', function (e) {
        var btn = e.target.closest('.calendar-day');
        if (!btn || btn.disabled) return;
        selectDate(fromISODate(btn.dataset.date));
    });

    // Arrow keys move by day/week, Home/End to the week's ends,
    // Page Up/Down by month (the standard date-grid keyboard pattern).
    el.grid.addEventListener('keydown', function (e) {
        var btn = e.target.closest('.calendar-day');
        if (!btn) return;
        var current = fromISODate(btn.dataset.date);
        var next = null;
        switch (e.key) {
            case 'ArrowLeft': next = addDays(current, -1); break;
            case 'ArrowRight': next = addDays(current, 1); break;
            case 'ArrowUp': next = addDays(current, -7); break;
            case 'ArrowDown': next = addDays(current, 7); break;
            case 'Home': next = addDays(current, -current.getDay()); break;
            case 'End': next = addDays(current, 6 - current.getDay()); break;
            case 'PageUp': next = new Date(current.getFullYear(), current.getMonth() - 1, current.getDate()); break;
            case 'PageDown': next = new Date(current.getFullYear(), current.getMonth() + 1, current.getDate()); break;
            default: return;
        }
        e.preventDefault();
        moveFocus(next);
    });

    el.prev.addEventListener('click', function () {
        if (el.prev.disabled) return;
        viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1);
        renderCalendar();
    });
    el.next.addEventListener('click', function () {
        if (el.next.disabled) return;
        viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
        renderCalendar();
    });
    if (el.clear) {
        el.clear.addEventListener('click', function () {
            clearDates();
            focusDay(focusDate);
        });
    }

    // Swipe left/right on the calendar to change month on touch screens.
    (function enableSwipe() {
        var startX = null;
        var startY = null;
        el.grid.addEventListener('touchstart', function (e) {
            if (e.touches.length !== 1) return;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }, { passive: true });
        el.grid.addEventListener('touchend', function (e) {
            if (startX === null) return;
            var dx = e.changedTouches[0].clientX - startX;
            var dy = e.changedTouches[0].clientY - startY;
            startX = null;
            if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            (dx < 0 ? el.next : el.prev).click();
        }, { passive: true });
    })();

    function updateSummary() {
        el.startDisplay.textContent = startDate ? formatDate(startDate, DISPLAY_FORMAT) : '--';
        el.startInput.value = startDate ? toISODate(startDate) : '';
        el.endDisplay.textContent = endDate ? formatDate(endDate, DISPLAY_FORMAT) : '--';
        el.endInput.value = endDate ? toISODate(endDate) : '';

        if (startDate) {
            var days = endDate ? daysBetweenInclusive(startDate, endDate) : 1;
            el.durationDisplay.textContent = days + (days === 1 ? ' Day' : ' Days');
        } else {
            el.durationDisplay.textContent = '--';
        }
        if (el.clear) el.clear.hidden = !startDate;
    }

    /* ---------- Validation ---------- */

    var F = window.ScaffriteForms;

    function validate() {
        var messages = [];
        if (!el.labourerCount.value) messages.push('Select the number of labourers.');
        if (!startDate) messages.push('Pick a start date from the calendar.');
        return messages.concat(F.validateFields(form));
    }

    F.watchFixes(form, function () { return submitted; });

    /* ---------- Remember my details (stored only on this device) ---------- */

    var REMEMBER_KEY = 'scaffrite.bookingContact';
    var REMEMBER_FIELDS = ['company', 'contact', 'phone', 'email'];

    function storage() {
        try { return window.localStorage; } catch (err) { return null; }
    }

    function loadRemembered() {
        var store = storage();
        if (!store || !el.remember) return;
        try {
            var saved = JSON.parse(store.getItem(REMEMBER_KEY) || 'null');
            if (!saved) return;
            REMEMBER_FIELDS.forEach(function (name) {
                if (saved[name] && !form[name].value) form[name].value = saved[name];
            });
            el.remember.checked = true;
        } catch (err) { /* ignore bad data */ }
    }

    function saveRemembered() {
        var store = storage();
        if (!store || !el.remember) return;
        try {
            if (el.remember.checked) {
                var data = {};
                REMEMBER_FIELDS.forEach(function (name) { data[name] = form[name].value; });
                store.setItem(REMEMBER_KEY, JSON.stringify(data));
            } else {
                store.removeItem(REMEMBER_KEY);
            }
        } catch (err) { /* storage full or blocked: not important */ }
    }

    if (el.remember) {
        if (!storage()) el.remember.closest('[data-remember]').hidden = true;
        // Unticking forgets straight away
        el.remember.addEventListener('change', function () {
            if (!el.remember.checked) saveRemembered();
        });
    }

    /* ---------- Submit ---------- */

    function summaryText() {
        var typeOption = el.projectType.options[el.projectType.selectedIndex];
        var lines = [
            'Booking request from the Scaffrite website',
            '',
            'Labourers: ' + el.labourerCount.value + (el.labourerCount.value === '10' ? '+' : ''),
            'Project type: ' + (typeOption && typeOption.value ? typeOption.text : ''),
            'Start date: ' + (startDate ? formatDate(startDate, LABEL_FORMAT) : ''),
            'End date: ' + (endDate ? formatDate(endDate, LABEL_FORMAT) : 'Same day (one-day job)'),
            'Duration: ' + el.durationDisplay.textContent,
            '',
            'Company: ' + form.company.value,
            'Contact: ' + form.contact.value,
            'Phone: ' + form.phone.value,
            'Email: ' + form.email.value
        ];
        if (form.details.value.trim()) {
            lines.push('', 'Project details:', form.details.value.trim());
        }
        return lines.join('\n');
    }

    function resetForm() {
        form.reset();
        form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
        submitted = false;
        selectLabourers(DEFAULT_LABOURERS);
        clearDates();
        loadRemembered();
    }

    var SENT_TEXT = 'Thanks, your booking request has been sent. We\u2019ll confirm availability within 2 hours.';

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (el.submit.disabled) return; // ignore double taps
        submitted = true;
        el.status.replaceChildren();

        var errors = validate();
        F.showErrors(el.errors, errors);
        if (errors.length) return;

        saveRemembered();

        // Bots fill the hidden field; pretend it worked and send nothing.
        if (el.honeypot && el.honeypot.value) {
            F.setStatus(el.status, 'ok', SENT_TEXT);
            return;
        }

        var data = new FormData(form);
        data.delete('remember');
        data.set('labourers', el.labourerCount.value);

        F.send({
            form: form,
            endpoint: endpoint,
            email: bookingEmail,
            subject: 'Crew booking: ' + form.company.value + ' (' + formatDate(startDate, DISPLAY_FORMAT) + ')',
            summary: summaryText(),
            data: data,
            status: el.status,
            button: el.submit,
            label: el.submitLabel,
            sentText: SENT_TEXT,
            onSuccess: resetForm
        });
    });

    /* ---------- Init ---------- */

    selectLabourers(DEFAULT_LABOURERS);
    loadRemembered();
    updateSummary();
    renderCalendar();
})();
