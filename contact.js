// Fills the contact page from content.js and runs the Copy buttons.
(() => {
  const { contact = {}, links = [] } = window.CONTENT || {};
  const page = document.querySelector('.ct');
  const text = (key) => page.querySelector(`[data-ct-text="${key}"]`);
  const link = (key) => page.querySelector(`[data-ct="${key}"]`);

  const hrefs = {
    instagram: (v) => `https://ig.me/m/${encodeURIComponent(v)}`,
    email: (v) => `mailto:${v}`,
    phone: (v) => `tel:${contact.phoneLink || v.replace(/[^\d+]/g, '')}`,
  };
  for (const key of Object.keys(hrefs)) {
    const value = String(contact[key] || '').trim().replace(/^@/, '');
    if (!value) continue;
    text(key).textContent = value;
    link(key).href = hrefs[key](value);
  }
  const handle = text('instagram');
  handle.style.setProperty('--ct-chars', Math.max(handle.textContent.length, 6));

  // Extra links such as GitHub, if content.js has any.
  const more = page.querySelector('.ct-links');
  for (const { label, url } of links) {
    const a = Object.assign(document.createElement('a'), { className: 'plain', href: url, target: '_blank', rel: 'noopener', textContent: label });
    more.append(a);
    more.hidden = false;
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Older in-app browsers and pages opened from a file have no clipboard API.
      const box = document.createElement('textarea');
      box.value = value;
      box.readOnly = true;
      box.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(box);
      box.select();
      let done = false;
      try { done = document.execCommand('copy'); } catch {}
      box.remove();
      return done;
    }
  }

  const status = page.querySelector('.ct-status');
  for (const button of page.querySelectorAll('[data-copy]')) {
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      const source = text(button.dataset.copy);
      const done = await copy(source.textContent);
      button.focus({ preventScroll: true });
      if (!done) getSelection().selectAllChildren(source);
      button.textContent = done ? 'Copied' : 'Selected';
      status.textContent = done
        ? `Copied ${source.textContent}`
        : 'Copying is blocked here. The text is selected, so you can copy it yourself.';
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = 'Copy'; status.textContent = ''; }, 2500);
    });
  }
})();
