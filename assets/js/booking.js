/* Booking form: crew size picker, date-range calendar, validation and submit.
   Loaded only on the booking page. */
(function () {
    'use strict';

    var form = document.getElementById('bookingForm');
    if (!form) return;

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    var DISPLAY_FORMAT = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    var LABEL_FORMAT = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    var DEFAULT_LABOURERS = 2;

    var el = {
        labourerBtns: form.querySelectorAll('.labourer-btn'),
        labourerCount: document.getElementById('labourerCount'),
        month: document.getElementById('currentMonth'),
        grid: document.getElementById('calendarGrid'),
        prev: document.getElementById('prevMonth'),
        next: document.getElementById('nextMonth'),
        startDisplay: document.getElementById('startDateDisplay'),
        endDisplay: document.getElementById('endDateDisplay'),
        durationDisplay: document.getElementById('durationDisplay'),
        startInput: document.getElementById('startDate'),
        endInput: document.getElementById('endDate'),
        errors: document.getElementById('formErrors'),
        status: document.getElementById('formStatus'),
        submit: form.querySelector('button[type="submit"]'),
        submitLabel: form.querySelector('[data-submit-label]')
    };

    var today = startOfDay(new Date());
    var viewMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    var startDate = null;
    var endDate = null;

    /* ---------- Helpers ---------- */

    function startOfDay(d) {
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function sameDay(a, b) {
        return a && b && a.getTime() === b.getTime();
    }

    // YYYY-MM-DD in local time. (toISOString() converts to UTC, which in
    // Queensland (UTC+10) shifts the date back by one day.)
    function toISODate(d) {
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return d.getFullYear() + '-' + m + '-' + day;
    }

    function daysBetweenInclusive(a, b) {
        // Use UTC to avoid daylight-saving off-by-one errors.
        var utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
        var utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
        return Math.round((utcB - utcA) / 86400000) + 1;
    }

    /* ---------- Labourer selection ---------- */

    function selectLabourers(count) {
        el.labourerCount.value = count;
        el.labourerBtns.forEach(function (btn) {
            var selected = Number(btn.dataset.value) === count;
            btn.setAttribute('aria-pressed', String(selected));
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
        // Don't allow paging back before the current month.
        el.prev.disabled = year === today.getFullYear() && month === today.getMonth();
        el.prev.classList.toggle('opacity-30', el.prev.disabled);

        var fragment = document.createDocumentFragment();

        for (var i = 0; i < firstWeekday; i++) {
            fragment.appendChild(document.createElement('div'));
        }

        for (var day = 1; day <= daysInMonth; day++) {
            var date = new Date(year, month, day);
            var cell = document.createElement('button');
            cell.type = 'button';
            cell.textContent = day;
            cell.className = 'calendar-day h-10 rounded font-semibold text-sm relative';
            cell.dataset.date = toISODate(date);

            var label = date.toLocaleDateString('en-AU', LABEL_FORMAT);

            if (date < today) {
                cell.disabled = true;
                label += ', unavailable';
            } else {
                var isStart = sameDay(date, startDate);
                var isEnd = sameDay(date, endDate);
                if (isStart || isEnd) {
                    cell.classList.add('selected');
                    cell.setAttribute('aria-pressed', 'true');
                    label += isStart ? ', start date' : ', end date';
                } else {
                    cell.setAttribute('aria-pressed', 'false');
                }
                if (startDate && endDate && date > startDate && date < endDate) {
                    cell.classList.add('range');
                }
            }
            if (sameDay(date, today)) {
                cell.classList.add('is-today');
                cell.setAttribute('aria-current', 'date');
            }
            cell.setAttribute('aria-label', label);
            fragment.appendChild(cell);
        }

        el.grid.replaceChildren(fragment);
    }

    function selectDate(date) {
        if (!startDate || endDate || date < startDate) {
            startDate = date;
            endDate = null;
        } else {
            endDate = date;
        }
        updateSummary();
        renderCalendar();
        // Keep keyboard focus on the day that was just picked.
        var picked = el.grid.querySelector('[data-date="' + toISODate(date) + '"]');
        if (picked) picked.focus();
    }

    el.grid.addEventListener('click', function (e) {
        var btn = e.target.closest('.calendar-day');
        if (!btn || btn.disabled) return;
        var parts = btn.dataset.date.split('-').map(Number);
        selectDate(new Date(parts[0], parts[1] - 1, parts[2]));
    });

    el.prev.addEventListener('click', function () {
        viewMonth.setMonth(viewMonth.getMonth() - 1);
        renderCalendar();
    });
    el.next.addEventListener('click', function () {
        viewMonth.setMonth(viewMonth.getMonth() + 1);
        renderCalendar();
    });

    function updateSummary() {
        el.startDisplay.textContent = startDate ? startDate.toLocaleDateString('en-AU', DISPLAY_FORMAT) : '--';
        el.startInput.value = startDate ? toISODate(startDate) : '';
        el.endDisplay.textContent = endDate ? endDate.toLocaleDateString('en-AU', DISPLAY_FORMAT) : '--';
        el.endInput.value = endDate ? toISODate(endDate) : '';

        if (startDate) {
            var days = endDate ? daysBetweenInclusive(startDate, endDate) : 1;
            el.durationDisplay.textContent = days + (days === 1 ? ' Day' : ' Days');
        } else {
            el.durationDisplay.textContent = '--';
        }
    }

    /* ---------- Validation & submit ---------- */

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

    function validate() {
        var messages = [];
        if (!el.labourerCount.value) messages.push('Select the number of labourers.');
        if (!startDate) messages.push('Pick a start date from the calendar.');

        form.querySelectorAll('input[required], select[required]').forEach(function (field) {
            var valid = field.checkValidity();
            field.setAttribute('aria-invalid', String(!valid));
            if (!valid) {
                var label = form.querySelector('label[for="' + field.id + '"]');
                var name = label ? label.textContent.trim().toLowerCase() : field.name;
                messages.push(field.validity.valueMissing
                    ? 'Enter your ' + name + '.'
                    : 'Check your ' + name + '.');
            }
        });
        return messages;
    }

    function resetForm() {
        form.reset();
        form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
        startDate = null;
        endDate = null;
        selectLabourers(DEFAULT_LABOURERS);
        updateSummary();
        renderCalendar();
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        el.status.textContent = '';

        var errors = validate();
        showErrors(errors);
        if (errors.length) return;

        var originalLabel = el.submitLabel.textContent;
        el.submit.disabled = true;
        el.submitLabel.textContent = 'SENDING REQUEST...';

        // TODO: send the booking somewhere real. GitHub Pages can't run server
        // code, so use a form service (e.g. Formspree, Basin, Web3Forms) or a
        // serverless function, and POST `new FormData(form)` to it here.
        // Until then this only simulates a successful submit.
        setTimeout(function () {
            el.submit.classList.remove('btn-primary');
            el.submit.classList.add('bg-green-600');
            el.submitLabel.textContent = 'REQUEST SENT!';
            el.status.textContent = 'Thanks, your booking request has been sent. We’ll confirm availability within 2 hours.';

            setTimeout(function () {
                el.submit.disabled = false;
                el.submit.classList.add('btn-primary');
                el.submit.classList.remove('bg-green-600');
                el.submitLabel.textContent = originalLabel;
                resetForm();
            }, 3000);
        }, 1500);
    });

    /* ---------- Init ---------- */

    selectLabourers(DEFAULT_LABOURERS);
    updateSummary();
    renderCalendar();
})();
