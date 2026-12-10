/* Shared form helpers: error summary, status messages and delivery.

   Delivery works the same for every form on the site:
   - If `booking_endpoint` is "demo" (dev/test builds), nothing is sent: the
     form shows its normal sending and success states, plus a copy of what
     would have been sent.
   - If `booking_endpoint` is set in _config.yml (a Formspree, Web3Forms or
     similar URL), the form is POSTed there and the visitor stays on the page.
   - Otherwise the visitor's email app opens with the message written out,
     addressed to the site email, so nothing is ever silently lost.

   Forms marked `data-simple-form` (e.g. the careers form) are wired up
   automatically. The booking form uses these helpers from booking.js. */
(function () {
    'use strict';

    function fieldLabel(form, field) {
        var label = form.querySelector('label[for="' + field.id + '"]');
        if (!label) return field.name;
        var clone = label.cloneNode(true);
        clone.querySelectorAll('[data-label-extra]').forEach(function (n) { n.remove(); });
        return clone.textContent.replace(/\(optional\)/i, '').trim();
    }

    // Check every required field; returns a list of messages.
    function validateFields(form) {
        var messages = [];
        form.querySelectorAll('input[required], select[required], textarea[required]').forEach(function (field) {
            if (field.type !== 'checkbox' && field.value.trim() !== field.value) field.value = field.value.trim();
            var valid = field.checkValidity();
            field.setAttribute('aria-invalid', String(!valid));
            if (valid) return;
            var name = fieldLabel(form, field).toLowerCase();
            if (field.type === 'checkbox') messages.push('Tick "' + fieldLabel(form, field) + '".');
            else if (field.tagName === 'SELECT') messages.push('Choose ' + name + '.');
            else if (field.validity.valueMissing) messages.push('Enter your ' + name + '.');
            else if (field.type === 'email') messages.push('Check your email address, e.g. name@company.com.');
            else if (field.type === 'tel') messages.push('Check your phone number (digits, spaces and + only).');
            else messages.push('Check your ' + name + '.');
        });
        return messages;
    }

    function showErrors(box, messages) {
        if (!messages.length) {
            box.classList.add('hidden');
            box.replaceChildren();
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
        box.replaceChildren(heading, list);
        box.classList.remove('hidden');
        box.focus();
    }

    function setStatus(box, kind, text, extraNode) {
        var p = document.createElement('p');
        p.className = kind === 'error' ? 'text-red-300' : 'text-green-400';
        p.textContent = text;
        if (extraNode) {
            p.appendChild(document.createTextNode(' '));
            p.appendChild(extraNode);
        }
        box.replaceChildren(p);
    }

    function mailtoHref(email, subject, body) {
        return 'mailto:' + email + '?subject=' + encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(body);
    }

    function link(href, text) {
        var a = document.createElement('a');
        a.href = href;
        a.className = 'underline';
        a.textContent = text;
        return a;
    }

    // Once someone has tried to submit, clear each field's red outline as it's
    // fixed. The summary only updates on the next submit, so the layout doesn't
    // jump while someone is reaching for the button.
    function watchFixes(form, isSubmitted) {
        function recheck(e) {
            if (isSubmitted() && e.target.hasAttribute('aria-invalid')) {
                e.target.setAttribute('aria-invalid', String(!e.target.checkValidity()));
            }
        }
        form.addEventListener('input', recheck);
        form.addEventListener('change', recheck);
    }

    /* Send a form.
       opts: form, endpoint, email, subject, summary (plain text),
             data (FormData), status (element), button, label (element),
             sentText, onSuccess, onDone */
    function demoReceipt(summary) {
        var details = document.createElement('details');
        details.className = 'mt-4 text-left rounded-lg border border-dashed border-fluoro-orange/50 bg-construction-black/60 font-normal';
        var summaryEl = document.createElement('summary');
        summaryEl.className = 'cursor-pointer px-4 py-3 text-fluoro-orange font-semibold';
        summaryEl.textContent = 'Demo build: nothing was sent. See what would have been sent';
        var pre = document.createElement('pre');
        pre.className = 'px-4 pb-4 whitespace-pre-wrap break-words text-sm text-gray-300 font-body';
        pre.textContent = summary;
        details.append(summaryEl, pre);
        return details;
    }

    function send(opts) {
        var original = opts.label.textContent;

        if (opts.endpoint === 'demo') {
            opts.button.disabled = true;
            opts.button.setAttribute('aria-busy', 'true');
            opts.label.textContent = 'SENDING...';
            setTimeout(function () {
                opts.button.classList.add('btn-success');
                opts.label.textContent = 'SENT!';
                setStatus(opts.status, 'ok', opts.sentText);
                opts.status.appendChild(demoReceipt(opts.summary));
                setTimeout(function () {
                    opts.button.classList.remove('btn-success');
                    opts.button.disabled = false;
                    opts.button.setAttribute('aria-busy', 'false');
                    opts.label.textContent = original;
                    if (opts.onSuccess) opts.onSuccess();
                }, 2500);
            }, 1200);
            return;
        }

        if (!opts.endpoint) {
            var href = mailtoHref(opts.email, opts.subject, opts.summary);
            window.location.href = href;
            setStatus(opts.status, 'ok', 'Your email app should open with everything filled in. Press send there to finish.',
                link(href, 'Didn’t open? Try again.'));
            return;
        }

        opts.button.disabled = true;
        opts.button.setAttribute('aria-busy', 'true');
        opts.label.textContent = 'SENDING...';

        var data = opts.data;
        data.delete('website'); // spam trap
        data.set('_subject', opts.subject);
        data.set('summary', opts.summary);

        var controller = 'AbortController' in window ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;

        function restore() {
            opts.button.disabled = false;
            opts.button.setAttribute('aria-busy', 'false');
            opts.label.textContent = original;
        }

        fetch(opts.endpoint, {
            method: 'POST',
            body: data,
            headers: { Accept: 'application/json' },
            signal: controller ? controller.signal : undefined
        }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            opts.button.classList.add('btn-success');
            opts.label.textContent = 'SENT!';
            setStatus(opts.status, 'ok', opts.sentText);
            setTimeout(function () {
                opts.button.classList.remove('btn-success');
                restore();
                if (opts.onSuccess) opts.onSuccess();
            }, 4000);
        }).catch(function () {
            restore();
            setStatus(opts.status, 'error', 'Sorry, that couldn’t be sent. Please try again, or',
                link(mailtoHref(opts.email, opts.subject, opts.summary), 'email it to us instead.'));
        }).then(function () {
            if (timer) clearTimeout(timer);
        });
    }

    // Plain-text summary of every filled-in field, in page order.
    function summarise(form, heading) {
        var lines = [heading, ''];
        Array.prototype.forEach.call(form.elements, function (field) {
            if (!field.name || field.name === 'website' || field.type === 'hidden' || field.type === 'submit' || field.tagName === 'BUTTON') return;
            var value;
            if (field.type === 'checkbox') value = field.checked ? 'Yes' : 'No';
            else if (field.tagName === 'SELECT') value = field.value ? field.options[field.selectedIndex].text : '';
            else value = field.value.trim();
            if (!value) return;
            lines.push(fieldLabel(form, field) + ': ' + value);
        });
        return lines.join('\n');
    }

    window.ScaffriteForms = {
        validateFields: validateFields,
        showErrors: showErrors,
        setStatus: setStatus,
        watchFixes: watchFixes,
        send: send,
        summarise: summarise
    };

    /* ---------- Simple forms (careers etc.) ---------- */

    document.querySelectorAll('form[data-simple-form]').forEach(function (form) {
        var errors = form.querySelector('[data-form-errors]');
        var status = form.querySelector('[data-form-status]');
        var button = form.querySelector('button[type="submit"]');
        var label = form.querySelector('[data-submit-label]');
        var submitted = false;

        watchFixes(form, function () { return submitted; });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (button.disabled) return;
            submitted = true;
            status.replaceChildren();

            var messages = validateFields(form);
            showErrors(errors, messages);
            if (messages.length) return;

            var honeypot = form.querySelector('[name="website"]');
            if (honeypot && honeypot.value) {
                setStatus(status, 'ok', form.dataset.sentText);
                return;
            }

            var nameField = form.querySelector('[name="name"]');
            send({
                form: form,
                endpoint: (form.dataset.endpoint || '').trim(),
                email: form.dataset.email,
                subject: form.dataset.subject + (nameField ? ': ' + nameField.value : ''),
                summary: summarise(form, form.dataset.subject + ' (from the Scaffrite website)'),
                data: new FormData(form),
                status: status,
                button: button,
                label: label,
                sentText: form.dataset.sentText,
                onSuccess: function () {
                    form.reset();
                    submitted = false;
                    form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
                }
            });
        });
    });
})();
