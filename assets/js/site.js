/* Upção Digital — comportamento do site (sem bibliotecas além do EmailJS). */
(function () {
  'use strict';
  var root = document.documentElement;

  /* 1. Entrada do hero: espera a fonte (no máximo 700ms) para a animação não rodar com a fonte trocando no meio. */
  var ready = function () { root.classList.add('is-ready'); };
  var fallback = setTimeout(ready, 700);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { clearTimeout(fallback); ready(); });
  }

  /* 2. Menu do celular */
  var toggle = document.getElementById('nav-toggle');
  var sheet = document.getElementById('nav-sheet');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.nav__toggle-text').textContent = open ? 'Fechar' : 'Menu';
    sheet.classList.toggle('is-open', open);
    sheet.toggleAttribute('inert', !open);
  }
  if (toggle && sheet) {
    setMenu(false);
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 960px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* 3. Link da seção atual no menu (sem medir a página a cada scroll) */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));
  if ('IntersectionObserver' in window && links.length) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = byId[entry.target.id];
        if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* 4. Revelações que acontecem uma vez: telas dos projetos e a linha do processo */
  var once = document.querySelectorAll('.reveal-clip, .process');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    once.forEach(function (el) { io.observe(el); });
  } else {
    once.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 5. Ano no rodapé */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* 6. Toast: transição (interrompível), entra e sai pela borda de baixo */
  var toastTimer;
  function showToast(msg, type) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.toggle('toast--error', type === 'error');
    clearTimeout(toastTimer);
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 4200);
  }

  /* 7. Formulário de contato (Web3Forms: entrega em emerson@upcaodigital.com.br, sem servidor nosso) */
  var WEB3FORMS_KEY = '0215434d-50c7-40be-a130-d1087868586b';
  var form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements['f-name'].value.trim();
      var email = form.elements['f-email'].value.trim();
      var projectType = form.elements['f-type'].value;
      var message = form.elements['f-message'].value.trim();
      var trap = form.elements['botcheck'];

      if (trap && trap.checked) return; // robô marcou a caixa escondida
      if (!name || !email || !message) { showToast('Preencha nome, e-mail e a mensagem.', 'error'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast('Esse e-mail não parece válido. Confere?', 'error'); return; }

      var btn = form.querySelector('button[type="submit"]');
      var label = btn.querySelector('span');
      var original = label.textContent;
      btn.disabled = true;
      label.textContent = 'Enviando…';

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: 'Novo contato pelo site: ' + name,
          from_name: 'Site Upção Digital',
          replyto: email,
          'Nome': name,
          'E-mail': email,
          'Tipo de projeto': projectType || 'Não especificado',
          'Mensagem': message
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || !data.success) throw new Error((data && data.message) || ('HTTP ' + res.status));
        });
      }).then(function () {
        showToast('Mensagem enviada. A gente responde em breve!', 'success');
        form.reset();
      }, function (err) {
        console.error('Erro ao enviar a mensagem:', err);
        showToast('Não deu para enviar. Tenta de novo ou chama no WhatsApp.', 'error');
      }).then(function () {
        btn.disabled = false;
        label.textContent = original;
      });
    });
  }
})();
