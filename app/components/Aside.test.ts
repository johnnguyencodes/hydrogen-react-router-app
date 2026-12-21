import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Aside, asideId} from './Aside';

const render = (props: {heading: string; label?: string}) =>
  renderToStaticMarkup(
    createElement(
      Aside.Provider,
      null,
      createElement(Aside, {type: 'mobile', ...props}, 'body'),
    ),
  );

describe('Aside', () => {
  it('is a named modal dialog', () => {
    const html = render({heading: '', label: 'Menu'});
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain(`id="${asideId('mobile')}"`);
    expect(html).toContain('aria-labelledby="aside-mobile-heading"');
    expect(html).toContain(
      '<span id="aside-mobile-heading" class="sr-only">Menu</span>',
    );
  });

  it('shows a visible heading when given one', () => {
    expect(render({heading: 'CART'})).toContain('>CART</h2>');
  });

  it('adds no extra main or header landmarks', () => {
    const html = render({heading: 'X'});
    expect(html).not.toContain('<main');
    expect(html).not.toContain('<header');
  });
});
