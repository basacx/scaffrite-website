/* Booking form: crew size picker, date-range calendar, validation and submit.
   Loaded only on the booking page.

   Where requests go:
   - If `booking_endpoint` is set in _config.yml (e.g. a Formspree or
     Web3Forms URL), the form is POSTed there and the visitor stays on the page.
   - Otherwise the visitor's email app opens with the request written out,
     addressed to the site email, so no booking is ever silently lost. */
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

    function fieldName(field) {
        var label = form.querySelector('label[for="' + field.id + '"]');
        return label ? label.textContent.replace(/\(optional\)/i, '').trim().toLowerCase() : field.name;
    }

    function validate() {
        var messages = [];
        if (!el.labourerCount.value) messages.push('Select the number of labourers.');

        form.querySelectorAll('select[required]').forEach(function (field) {
            var valid = field.checkValidity();
            field.setAttribute('aria-invalid', String(!valid));
            if (!valid) messages.push('Choose a ' + fieldName(field) + '.');
        });

        if (!startDate) messages.push('Pick a start date from the calendar.');

        form.querySelectorAll('input[required], textarea[required]').forEach(function (field) {
            // Trim so a field of only spaces doesn't count as filled in.
            if (field.value.trim() !== field.value) field.value = field.value.trim();
            var valid = field.checkValidity();
            field.setAttribute('aria-invalid', String(!valid));
            if (!valid) {
                var name = fieldName(field);
                if (field.validity.valueMissing) messages.push('Enter your ' + name + '.');
                else if (field.type === 'email') messages.push('Check your email address, e.g. name@company.com.');
                else if (field.type === 'tel') messages.push('Check your phone number (digits, spaces and + only).');
                else messages.push('Check your ' + name + '.');
            }
        });
        return messages;
    }

    function showErrors(messages) {
        if (!messages.length) {
            el.errors.classList.add('hidden');
            el.errors.replaceChildren();
            return;
        }
        var heading = document.createElement('p');
        heading.className = 'font-bold mb-2';
        heading.textContent = 'Please fix the following:';
        var list = document.createElement('ul');
        list.className = 'list-disc pl-5 space-y-1';
        messages.forEach(function (msg) {
            var li = document.createElement('li');
            li.textContent = msg;
            list.appendChild(li);
        });
        el.errors.replaceChildren(heading, list);
        el.errors.classList.remove('hidden');
        el.errors.focus();
    }

    // Once someone has tried to submit, clear each field's red outline as
    // it's fixed. The error summary itself only updates on the next submit,
    // so the layout doesn't jump while someone is reaching for the button.
    function recheck(e) {
        if (submitted && e.target.hasAttribute('aria-invalid')) {
            e.target.setAttribute('aria-invalid', String(!e.target.checkValidity()));
        }
    }
    form.addEventListener('input', recheck);
    form.addEventListener('change', recheck);

    /* ---------- Submit ---------- */

    function setStatus(kind, text, extraNode) {
        var p = document.createElement('p');
        p.className = kind === 'error' ? 'text-red-300' : 'text-green-400';
        p.textContent = text;
        if (extraNode) {
            p.appendChild(document.createTextNode(' '));
            p.appendChild(extraNode);
        }
        el.status.replaceChildren(p);
    }

    function setBusy(busy, label) {
        el.submit.disabled = busy;
        el.submit.setAttribute('aria-busy', String(busy));
        el.submitLabel.textContent = label;
    }

    function summaryText() {
        var typeOption = el.projectType.options[el.projectType.selectedIndex];
        var lines = [
            'Booking request from the Scaffrite website',
            '',
            'Labourers: ' + el.labourerCount.value + (el.labourerCount.value === '10' ? '+' : ''),
            'Project type: ' + (typeOption ? typeOption.text : ''),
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

    function mailtoLink() {
        var subject = 'Crew booking: ' + form.company.value + ' (' +
            (startDate ? formatDate(startDate, DISPLAY_FORMAT) : '') + ')';
        return 'mailto:' + bookingEmail +
            '?subject=' + encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(summaryText());
    }

    function emailFallbackLink(text) {
        var a = document.createElement('a');
        a.href = mailtoLink();
        a.className = 'underline';
        a.textContent = text;
        return a;
    }

    function onSent() {
        el.submit.classList.add('btn-success');
        el.submitLabel.textContent = 'REQUEST SENT!';
        setStatus('ok', 'Thanks, your booking request has been sent. We’ll confirm availability within 2 hours.');
        setTimeout(function () {
            el.submit.classList.remove('btn-success');
            setBusy(false, originalLabel);
            resetForm();
        }, 4000);
    }

    function resetForm() {
        form.reset();
        form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
        submitted = false;
        selectLabourers(DEFAULT_LABOURERS);
        clearDates();
    }

    var originalLabel = el.submitLabel.textContent;

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (el.submit.disabled) return; // ignore double taps
        submitted = true;
        el.status.replaceChildren();

        var errors = validate();
        showErrors(errors);
        if (errors.length) return;

        // Bots fill the hidden field; pretend it worked and send nothing.
        if (el.honeypot && el.honeypot.value) {
            onSent();
            return;
        }

        if (!endpoint) {
            // No form service set up yet: hand the request to the visitor's
            // email app instead.
            window.location.href = mailtoLink();
            setStatus('ok', 'Your email app should open with the booking filled in. Press send there to finish.',
                emailFallbackLink('Didn’t open? Try again.'));
            return;
        }

        setBusy(true, 'SENDING REQUEST...');

        var data = new FormData(form);
        data.delete('website');
        data.set('labourers', el.labourerCount.value);
        data.set('_subject', 'Crew booking: ' + form.company.value);
        data.set('summary', summaryText());

        var controller = 'AbortController' in window ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;

        fetch(endpoint, {
            method: 'POST',
            body: data,
            headers: { Accept: 'application/json' },
            signal: controller ? controller.signal : undefined
        }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            onSent();
        }).catch(function () {
            setBusy(false, originalLabel);
            setStatus('error', 'Sorry, your request couldn’t be sent. Please try again, or',
                emailFallbackLink('email it to us instead.'));
        }).then(function () {
            if (timer) clearTimeout(timer);
        });
    });

    /* ---------- Init ---------- */

    selectLabourers(DEFAULT_LABOURERS);
    updateSummary();
    renderCalendar();
})();
