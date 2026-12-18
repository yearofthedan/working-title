import { describe, expect, it } from 'vite-plus/test';
import { ids } from '../test-helpers/seed/ids';
import { toyMethod } from '../test-helpers/seed/toy-method';
import { branch, namingOf, newProject, type Piece, type PieceDefinition } from './project';

const theItem = toyMethod.rootDefinition.childDefinition!;

const accented: PieceDefinition = { id: 'accented', label: 'Café', facets: [] };
const alsoAccented: PieceDefinition = { id: 'also-accented', label: 'Café', facets: [] };
const scene: PieceDefinition = { id: 'scene', label: 'Scene', facets: [] };

describe('naming a piece', () => {
  it('names a piece for its place, and gives it that name as its stem, or the next one free', () => {
    const items = branch(
      branch(newProject(toyMethod, ids()), 'id-1', theItem, 'id-2'),
      'id-1',
      theItem,
      'id-3',
    );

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

  it('counts a same stem under another definition as free', () => {
    const piece: Piece = {
      id: 'id-1',
      definition: accented.id,
      parent: null,
      order: 0,
      facets: {},
      stem: 'Café',
    };

    expect(namingOf([piece], alsoAccented, null, 0)).toEqual({ name: 'Café', stem: 'Café' });
  });

  it('gives the next stem after the ones already taken', () => {
    const scenes: readonly Piece[] = ['Scene 1', 'Scene 1 (2)'].map((stem, order) => ({
      id: `id-${order + 1}`,
      definition: scene.id,
      parent: 'id-0',
      order,
      facets: {},
      stem,
    }));

    expect(namingOf(scenes, scene, 'id-0', 0).stem).toBe('Scene 1 (3)');
  });
});
