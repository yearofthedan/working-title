import { describe, expect, it } from 'vite-plus/test';
import { headingFor } from './lit';

describe('the heading for a level', () => {
  it('builds the tag two below the level', () => {
    expect(headingFor(0, 'Name').strings.join('')).toBe('<h2></h2>');
    expect(headingFor(1, 'Name').strings.join('')).toBe('<h3></h3>');
    expect(headingFor(2, 'Name').strings.join('')).toBe('<h4></h4>');
  });

  it('keeps the text it is given in the template', () => {
    expect(headingFor(1, 'Name').values).toEqual(['Name']);
  });
});
