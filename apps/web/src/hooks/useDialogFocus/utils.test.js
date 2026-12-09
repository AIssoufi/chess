// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { getFocusableElements, getNextFocusIndex, shouldRestoreFocus } from './utils.js';

/** Builds a container from HTML, on the page. */
function mount(html) {
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('getFocusableElements', () => {
  it('lists the controls that the Tab key reaches, in the order of the page', () => {
    const container = mount(`
      <a href="/">link</a>
      <a>no href</a>
      <button id="enabled">enabled</button>
      <button disabled>disabled</button>
      <input id="field">
      <input disabled>
      <select id="choice"></select>
      <textarea id="text"></textarea>
      <ol id="list" tabindex="0"></ol>
      <div tabindex="-1">programmatic only</div>
      <p>text</p>
    `);

    const ids = getFocusableElements(container).map((element) => element.id || element.tagName);

    expect(ids).toEqual(['A', 'enabled', 'field', 'choice', 'text', 'list']);
  });

  it('leaves out the controls that a tabindex of -1 takes out of the Tab order', () => {
    const container = mount(`
      <button id="earlier" tabindex="-1">e4</button>
      <button id="shown" tabindex="0">e5</button>
      <button id="later" tabindex="-1">Cf3</button>
      <a href="/" tabindex="-1">link</a>
      <input tabindex="-1">
      <button id="next">Coup suivant</button>
    `);

    const ids = getFocusableElements(container).map(({ id }) => id);

    expect(ids).toEqual(['shown', 'next']);
  });

  it('lists nothing in a container without controls', () => {
    expect(getFocusableElements(mount('<p>Aucun coup joué</p>'))).toEqual([]);
  });

  it.each([null, undefined])('lists nothing without a container (%j)', (container) => {
    expect(getFocusableElements(container)).toEqual([]);
  });
});

describe('getNextFocusIndex', () => {
  it('goes to the next element, and from the last back to the first', () => {
    expect(getNextFocusIndex({ index: 0, count: 4, isBackward: false })).toBe(1);
    expect(getNextFocusIndex({ index: 2, count: 4, isBackward: false })).toBe(3);
    expect(getNextFocusIndex({ index: 3, count: 4, isBackward: false })).toBe(0);
  });

  it('goes to the previous element with Shift, and from the first to the last', () => {
    expect(getNextFocusIndex({ index: 3, count: 4, isBackward: true })).toBe(2);
    expect(getNextFocusIndex({ index: 1, count: 4, isBackward: true })).toBe(0);
    expect(getNextFocusIndex({ index: 0, count: 4, isBackward: true })).toBe(3);
  });

  it('stays on the only element', () => {
    expect(getNextFocusIndex({ index: 0, count: 1, isBackward: false })).toBe(0);
    expect(getNextFocusIndex({ index: 0, count: 1, isBackward: true })).toBe(0);
  });

  it('enters the list at the first element, or at the last one with Shift', () => {
    expect(getNextFocusIndex({ index: -1, count: 4, isBackward: false })).toBe(0);
    expect(getNextFocusIndex({ index: -1, count: 4, isBackward: true })).toBe(3);
  });

  it.each([4, 7, 1.5, Number.NaN, undefined])(
    'treats the position %j, outside the list, as the focus being elsewhere',
    (index) => {
      expect(getNextFocusIndex({ index, count: 4, isBackward: false })).toBe(0);
      expect(getNextFocusIndex({ index, count: 4, isBackward: true })).toBe(3);
    }
  );

  it.each([0, -1, 2.5, Number.NaN, undefined, null])(
    'finds nothing to focus for a count of %j',
    (count) => {
      expect(getNextFocusIndex({ index: 0, count, isBackward: false })).toBe(-1);
    }
  );
});

describe('shouldRestoreFocus', () => {
  /** Builds a dialog with a button, and an opener and another button beside it. */
  function mountDialog() {
    const page = mount(`
      <button id="opener">Coups</button>
      <button id="other">e4</button>
      <div id="dialog"><button id="inside">Fermer</button></div>
    `);
    const [opener, other, dialog, inside] = ['#opener', '#other', '#dialog', '#inside'].map(
      (selector) => page.querySelector(selector)
    );
    return { opener, other, dialog, inside };
  }

  it('gives the focus back when it is still in the dialog', () => {
    const { opener, dialog, inside } = mountDialog();

    expect(shouldRestoreFocus({ dialog, opener, activeElement: inside })).toBe(true);
    expect(shouldRestoreFocus({ dialog, opener, activeElement: dialog })).toBe(true);
  });

  it('gives the focus back when nothing has it', () => {
    const { opener, dialog } = mountDialog();

    expect(shouldRestoreFocus({ dialog, opener, activeElement: document.body })).toBe(true);
    expect(shouldRestoreFocus({ dialog, opener, activeElement: null })).toBe(true);
    expect(shouldRestoreFocus({ dialog, opener, activeElement: undefined })).toBe(true);
  });

  it('leaves a focus that the screen moved out of the dialog', () => {
    const { opener, other, dialog } = mountDialog();

    expect(shouldRestoreFocus({ dialog, opener, activeElement: other })).toBe(false);
  });

  it('gives nothing back when the dialog opened without a focused element', () => {
    const { dialog, inside } = mountDialog();

    expect(shouldRestoreFocus({ dialog, opener: document.body, activeElement: inside })).toBe(
      false
    );
    expect(shouldRestoreFocus({ dialog, opener: null, activeElement: inside })).toBe(false);
    expect(shouldRestoreFocus({ dialog, opener: undefined, activeElement: inside })).toBe(false);
  });

  it('gives nothing back to an opener that left the page', () => {
    const { opener, dialog, inside } = mountDialog();
    opener.remove();

    expect(shouldRestoreFocus({ dialog, opener, activeElement: inside })).toBe(false);
  });

  it('gives nothing back to a value that cannot take the focus', () => {
    const { dialog, inside } = mountDialog();

    expect(shouldRestoreFocus({ dialog, opener: {}, activeElement: inside })).toBe(false);
    expect(shouldRestoreFocus({ dialog, opener: 'opener', activeElement: inside })).toBe(false);
  });

  it('gives the focus back without a dialog only when nothing has it', () => {
    const { opener, other } = mountDialog();

    expect(shouldRestoreFocus({ dialog: null, opener, activeElement: null })).toBe(true);
    expect(shouldRestoreFocus({ dialog: null, opener, activeElement: other })).toBe(false);
  });
});
