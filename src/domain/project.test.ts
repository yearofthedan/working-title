import { describe, expect, it } from 'vite-plus/test';
import { ids } from '../test-helpers/seed/ids';
import { toyMethod } from '../test-helpers/seed/toy-method';
import {
  branch,
  definitionsOf,
  elaborate,
  isProject,
  isTheSameProject,
  namingOf,
  newProject,
  recorded,
  type Piece,
  type PieceDefinition,
  type Project,
} from './project';

const project = (): Project => newProject(toyMethod, ids());

const everyPiece = [
  { id: 'id-1', definition: 'root', parent: null, order: 0, facets: {}, stem: 'Root' },
  { id: 'id-2', definition: 'item', parent: 'id-1', order: 0, facets: {}, stem: 'Item 1' },
  { id: 'id-3', definition: 'item', parent: 'id-1', order: 1, facets: {}, stem: 'Item 2' },
];

const theRootAlone = [
  { id: 'id-1', definition: 'root', parent: null, order: 0, facets: {}, stem: 'Root' },
];

const theItem = toyMethod.rootDefinition.childDefinition!;

const withTwoItems = (): Project =>
  branch(branch(project(), 'id-1', theItem, 'id-2'), 'id-1', theItem, 'id-3');

const accented: PieceDefinition = { id: 'accented', label: 'Café', facets: [] };

const aStoredPiece = (stem: string, overrides: object = {}): unknown => ({
  title: '',
  method: 'toy',
  version: 1,
  pieces: [
    { id: 'id-1', definition: 'item', parent: null, order: 0, facets: {}, stem, ...overrides },
  ],
});

describe('newProject', () => {
  it('starts the project untitled, with the root alone', () => {
    expect(project()).toEqual({ title: '', method: 'toy', version: 1, pieces: theRootAlone });
  });

  it('starts the project under the title it is given', () => {
    expect(newProject(toyMethod, ids(), 'The Ferryman').title).toBe('The Ferryman');
  });
});

describe('elaborate', () => {
  it('changes the facet it names, and leaves every other piece and facet', () => {
    const typed = elaborate(
      elaborate(
        elaborate(withTwoItems(), 'id-1', 'note', 'the root'),
        'id-2',
        'title',
        'the first',
      ),
      'id-3',
      'note',
      'the second',
    );
    expect(typed.pieces).toEqual([
      {
        id: 'id-1',
        definition: 'root',
        parent: null,
        order: 0,
        facets: { note: 'the root' },
        stem: 'Root',
      },
      {
        id: 'id-2',
        definition: 'item',
        parent: 'id-1',
        order: 0,
        facets: { title: 'the first' },
        stem: 'Item 1',
      },
      {
        id: 'id-3',
        definition: 'item',
        parent: 'id-1',
        order: 1,
        facets: { note: 'the second' },
        stem: 'Item 2',
      },
    ]);
  });
});

describe('branch', () => {
  it('adds a piece under its parent, after the pieces already under it, leaving every other piece alone', () => {
    const childDefinition = theItem.childDefinition!;
    const one = branch(withTwoItems(), 'id-2', childDefinition, 'id-4');
    const two = branch(one, 'id-2', childDefinition, 'id-5');

    expect(one.pieces).toEqual([
      ...everyPiece,
      { id: 'id-4', definition: 'child', parent: 'id-2', order: 0, facets: {}, stem: 'Child 1' },
    ]);
    expect(two.pieces).toEqual([
      ...everyPiece,
      { id: 'id-4', definition: 'child', parent: 'id-2', order: 0, facets: {}, stem: 'Child 1' },
      { id: 'id-5', definition: 'child', parent: 'id-2', order: 1, facets: {}, stem: 'Child 2' },
    ]);
  });
});

describe('recording a write', () => {
  it('records a pending digest on the piece it names, leaving every other piece alone', () => {
    expect(recorded(withTwoItems(), 'id-2', { pending: 'the pending digest' }).pieces).toEqual([
      everyPiece[0],
      { ...everyPiece[1], pending: 'the pending digest' },
      everyPiece[2],
    ]);
  });

  it('records a written digest on the piece it names, leaving every other piece alone', () => {
    expect(recorded(withTwoItems(), 'id-3', { written: 'the written digest' }).pieces).toEqual([
      everyPiece[0],
      everyPiece[1],
      { ...everyPiece[2], written: 'the written digest' },
    ]);
  });

  it('keeps the digest a piece already held when only one of the two is recorded', () => {
    const both = recorded(withTwoItems(), 'id-2', {
      pending: 'the pending digest',
      written: 'the written digest',
    });

    expect(recorded(both, 'id-2', { pending: 'another pending digest' }).pieces[1]!.written).toBe(
      'the written digest',
    );
    expect(recorded(both, 'id-2', { written: 'another written digest' }).pieces[1]!.pending).toBe(
      'the pending digest',
    );
  });

  it('records only what was written, not the piece the change names', () => {
    const change = { pieceId: 'id-2', written: 'the written digest' };

    const typed = recorded(withTwoItems(), change.pieceId, change);

    expect(typed.pieces[1]!.written).toBe('the written digest');
    expect(typed.pieces[1]).not.toHaveProperty('pieceId');
  });

  it('keeps what the piece already held', () => {
    const typed = recorded(elaborate(withTwoItems(), 'id-2', 'title', 'the first'), 'id-2', {
      written: 'the written digest',
    });

    expect(typed.pieces[1]!.facets).toEqual({ title: 'the first' });
    expect(typed.pieces[1]!.written).toBe('the written digest');
  });
});

describe('the definitions a method holds', () => {
  it('reads every definition down the chain, by its id', () => {
    expect([...definitionsOf(toyMethod).keys()]).toEqual(['root', 'item', 'child']);
    expect(definitionsOf(toyMethod).get('child')).toBe(theItem.childDefinition);
  });
});

describe('naming a piece', () => {
  it('names a piece for its place, and gives it that name as its stem, or the next one free', () => {
    const items = withTwoItems();

    expect(namingOf([], theItem, 'id-1', 0)).toEqual({ name: 'Item 1', stem: 'Item 1' });
    expect(namingOf(items.pieces, theItem, 'id-1', 0)).toEqual({
      name: 'Item 1',
      stem: 'Item 1 (2)',
    });
  });

  it.each([
    ['case', 'CAFÉ'],
    ['Unicode form', 'Cafe\u0301'],
  ])('counts a stem that differs only in %s as taken', (_, stem) => {
    const piece: Piece = {
      id: 'id-1',
      definition: accented.id,
      parent: null,
      order: 0,
      facets: {},
      stem,
    };

    expect(namingOf([piece], accented, null, 0).stem).toBe('Café (2)');
  });

  it('folds case by lowercasing, so "Straße" and "STRASSE" are different stems', () => {
    const sharp: PieceDefinition = { id: 'sharp', label: 'STRASSE', facets: [] };
    const piece: Piece = {
      id: 'id-1',
      definition: sharp.id,
      parent: null,
      order: 0,
      facets: {},
      stem: 'Straße',
    };

    expect(namingOf([piece], sharp, null, 0)).toEqual({ name: 'STRASSE', stem: 'STRASSE' });
  });

  it('counts a same stem under another definition as free', () => {
    const piece: Piece = {
      id: 'id-1',
      definition: theItem.id,
      parent: null,
      order: 0,
      facets: {},
      stem: 'Child 1',
    };
    const elsewhere: Piece = {
      id: 'id-2',
      definition: theItem.childDefinition!.id,
      parent: null,
      order: 0,
      facets: {},
      stem: 'Item 1',
    };

    expect(namingOf([piece], theItem.childDefinition!, null, 0)).toEqual({
      name: 'Child',
      stem: 'Child',
    });
    expect(namingOf([elsewhere], theItem, 'id-1', 0)).toEqual({ name: 'Item 1', stem: 'Item 1' });
  });

  it('keeps the stem within the length a folder name can hold', () => {
    const long: PieceDefinition = { id: 'long', label: 'a'.repeat(260), facets: [] };
    const exact: PieceDefinition = { id: 'exact', label: 'a'.repeat(255), facets: [] };

    expect(namingOf([], long, null, 0).stem).toBe('a'.repeat(255));
    expect(namingOf([], exact, null, 0).stem).toBe('a'.repeat(255));
  });

  it('gives the next stem after the ones already taken', () => {
    const taken: readonly Piece[] = ['Child 1', 'Child 1 (2)'].map((stem, order) => ({
      id: `id-${order + 1}`,
      definition: theItem.childDefinition!.id,
      parent: 'id-2',
      order,
      facets: {},
      stem,
    }));

    expect(namingOf(taken, theItem.childDefinition!, 'id-2', 0).stem).toBe('Child 1 (3)');
  });
});

describe('isTheSameProject', () => {
  const theFerryman = { title: 'The Ferryman', method: 'toy' };

  it('holds where the title and the method are the same, whatever else differs', () => {
    expect(isTheSameProject(project(), withTwoItems())).toBe(true);
  });

  it.each([
    ['title', { title: 'Salt Road' }],
    ['method', { method: 'another-method' }],
  ])('does not hold where the %s differs', (_, over) => {
    expect(isTheSameProject(theFerryman, { ...theFerryman, ...over })).toBe(false);
  });
});

describe('isProject', () => {
  it('reads a project, with its facets filled in or not', () => {
    expect(isProject(project())).toBe(true);
    expect(isProject(elaborate(withTwoItems(), 'id-2', 'title', 'the first'))).toBe(true);
    expect(isProject(aStoredPiece('a'.repeat(255)))).toBe(true);
  });

  it('reads a project that holds the name of the folder it lives in', () => {
    expect(
      isProject({ title: '', method: 'toy', version: 1, folder: 'The Ferryman', pieces: [] }),
    ).toBe(true);
  });

  it('reads a project whose pieces hold the digests of what was written and what is about to be', () => {
    expect(isProject(aStoredPiece('Item 1', { written: 'a digest', pending: 'another' }))).toBe(
      true,
    );
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a number', 0],
    ['a string', 'x'],
    ['an array', []],
    ['an empty object', {}],
    ['no pieces', { title: '', method: 'toy', version: 1 }],
    ['pieces that are not a list', { title: '', method: 'toy', version: 1, pieces: {} }],
    [
      'a piece with no id',
      { title: '', method: 'toy', version: 1, pieces: [{ definition: 'item', facets: {} }] },
    ],
    [
      'a piece with no definition',
      {
        title: '',
        method: 'toy',
        version: 1,
        pieces: [{ id: 'id-1', stem: 'Item 1', facets: {} }],
      },
    ],
    [
      'no facets',
      { title: '', method: 'toy', version: 1, pieces: [{ id: 'id-1', definition: 'item' }] },
    ],
    [
      'a piece with no stem',
      {
        title: '',
        method: 'toy',
        version: 1,
        pieces: [{ id: 'id-1', definition: 'item', facets: {} }],
      },
    ],
    ['a piece with an empty stem', aStoredPiece('')],
    ['a piece with a stem a folder name cannot hold', aStoredPiece('a/b')],
    ['a piece with a reserved stem', aStoredPiece('CON')],
    ['a piece with a stem ending in a dot', aStoredPiece('Scene 1.')],
    ['a piece with a stem longer than a folder name can be', aStoredPiece('a'.repeat(300))],
    ['a piece whose written digest is not text', aStoredPiece('Item 1', { written: 7 })],
    ['a piece whose pending digest is not text', aStoredPiece('Item 1', { pending: null })],
    ['facets that are text', aStoredPiece('Item 1', { facets: 'a sentence' })],
    ['a facet that is not text', aStoredPiece('Item 1', { facets: { note: { a: 1 } } })],
    ['no method', { title: '', version: 1, pieces: [] }],
    ['no version', { title: '', method: 'toy', pieces: [] }],
    ['no title', { method: 'toy', version: 1, pieces: [] }],
    ['a title that is not text', { title: 7, method: 'toy', version: 1, pieces: [] }],
    ['a method that is not text', { title: '', method: 7, version: 1, pieces: [] }],
    ['a version that is not a number', { title: '', method: 'toy', version: '1', pieces: [] }],
    ['a folder that is not text', { title: '', method: 'toy', version: 1, folder: 7, pieces: [] }],
    ['a piece that is nothing', { title: '', method: 'toy', version: 1, pieces: [null] }],
    ['facets that are nothing', aStoredPiece('Item 1', { facets: null })],
    [
      'a piece the writer filled in beside one that names no definition',
      {
        title: '',
        method: 'toy',
        version: 1,
        pieces: [
          { id: 'id-1', definition: 'item', facets: { note: 'the first' }, stem: 'Item 1' },
          { id: 'id-2', facets: {} },
        ],
      },
    ],
  ])('refuses %s, which parses but is not a project', (_, value) => {
    expect(isProject(value)).toBe(false);
  });
});
