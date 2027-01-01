import { describe, expect, it } from 'vite-plus/test';
import { facetToShow, keyOnTheCard, type CardMove, type KeyOnTheCard } from './card';

const on = (over: Partial<KeyOnTheCard>): CardMove =>
  keyOnTheCard({ current: true, at: 'card', key: '', shift: false, where: 0, stops: 2, ...over });

describe('the keys on the current card', () => {
  it('goes into the card with Enter pressed on it', () => {
    expect(on({ at: 'card', key: 'Enter' })).toBe('enter');
  });

  it('goes back to the card with Esc pressed in one of its fields', () => {
    expect(on({ at: 'field', key: 'Escape' })).toBe('back');
  });

  it('wraps forward from the last input or action to the first', () => {
    expect(on({ at: 'field', key: 'Tab', where: 1, stops: 2 })).toBe('first');
  });

  it('wraps backward from the first input to the last', () => {
    expect(on({ at: 'field', key: 'Tab', shift: true, where: 0, stops: 2 })).toBe('last');
  });

  it('wraps nowhere from a field that is neither first nor last', () => {
    expect(on({ at: 'field', key: 'Tab', where: 0, stops: 3 })).toBe('none');
    expect(on({ at: 'field', key: 'Tab', shift: true, where: 1, stops: 3 })).toBe('none');
  });

  it('wraps nowhere on another key, or on a card with no stops', () => {
    expect(on({ at: 'field', key: 'a', where: 1, stops: 2 })).toBe('none');
    expect(on({ at: 'field', key: 'a', shift: true, where: 0, stops: 2 })).toBe('none');
    expect(on({ at: 'field', key: 'Tab', where: -1, stops: 0 })).toBe('none');
  });

  it('does nothing for another key', () => {
    expect(on({ at: 'field', key: 'ArrowDown' })).toBe('none');
    expect(on({ at: 'card', key: 'Tab' })).toBe('none');
  });

  it('does none of this when the card is not the current piece', () => {
    expect(on({ current: false, at: 'card', key: 'Enter' })).toBe('none');
    expect(on({ current: false, at: 'field', key: 'Escape' })).toBe('none');
    expect(on({ current: false, at: 'field', key: 'Tab', where: 1, stops: 2 })).toBe('none');
    expect(on({ current: false, at: 'field', key: 'Tab', shift: true, where: 0, stops: 2 })).toBe(
      'none',
    );
  });
});

describe('the facet a card shows', () => {
  it.each([
    { what: 'the last one written', texts: ['a line', 'a paragraph', ''], shows: 1 },
    { what: 'the first while none is written', texts: ['', ''], shows: 0 },
    { what: 'the only one written, though it is not the last', texts: ['a line', ''], shows: 0 },
  ])('is $what when the card becomes current', ({ texts, shows }) => {
    expect(facetToShow({ current: true, chosen: undefined, texts })).toBe(shows);
  });

  it('stays the one shown while the card is current, whatever is written since', () => {
    expect(facetToShow({ current: true, chosen: 0, texts: ['a line', 'a paragraph'] })).toBe(0);
    expect(facetToShow({ current: true, chosen: 1, texts: ['a line', ''] })).toBe(1);
  });

  it('is the first on a card that is not current', () => {
    expect(facetToShow({ current: false, chosen: 1, texts: ['a line', 'a paragraph'] })).toBe(0);
  });
});
