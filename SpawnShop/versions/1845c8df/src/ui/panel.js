// A box over the town, for whatever is behind a door: its name, your gold, and a way to close it.
// While it's open, nothing behind it can be touched.

// `store` has the save. `body` is the part to fill in. `open` runs each time it opens, to bring
// it up to date.
export function createPanel({ name, title, store, onOpen, onClose }) {
  const box = document.createElement('dialog');
  box.className = `panel ${name}`;
  box.innerHTML = `
    <header>
      <h1></h1>
      <span class="gold"><i class="coin"></i><span></span></span>
      <button type="button" class="close" aria-label="Close">×</button>
    </header>
    <div class="panel-body"></div>`;
  const heading = box.querySelector('h1');
  heading.id = `${name}-title`;
  heading.textContent = title;
  box.setAttribute('aria-labelledby', heading.id);
  const gold = box.querySelector('.gold span');
  const body = box.querySelector('.panel-body');
  document.body.append(box);

  const close = () => box.open && box.close();
  box.querySelector('.close').addEventListener('click', close);
  box.addEventListener('close', () => onClose());
  // The game listens for Escape and P too.
  box.addEventListener('keydown', (event) => event.stopPropagation());

  // So the keys work right away, and the first thing they're on isn't the way out.
  const focusFirst = () => (body.querySelector('button:not(:disabled, [hidden])') ?? box.querySelector('.close')).focus();
  const showGold = () => (gold.textContent = store.load().gold.toLocaleString('en'));
  return {
    body,
    showGold, // after anything that changes how much you have
    focusFirst, // after anything that takes the button away that was just pressed
    close,
    show() {
      showGold();
      onOpen();
      if (!box.open) box.showModal();
      focusFirst();
      body.scrollTop = 0;
    },
    get open() {
      return box.open;
    },
  };
}
