import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {PlantPageSpecs} from '~/components/PlantPageSpecs';

function renderSpecs(overrides: Partial<PlantPageSpecsProps> = {}): string {
  const props: PlantPageSpecsProps = {
    productTitle: 'Monstera Deliciosa',
    llifleDatabaseLink: '',
    parsedAcquisition: null,
    datePlantAcquired: '',
    parsedMeasurement: [],
    dateMeasurementTaken: '',
    wateringFrequency: '',
    ...overrides,
  };
  return renderToStaticMarkup(createElement(PlantPageSpecs, props));
}

describe('PlantPageSpecs', () => {
  it('omits the LLIFLE link when llifleDatabaseLink is empty', () => {
    expect(renderSpecs()).not.toContain('LLIFLE');
  });

  it('omits the watering line when wateringFrequency is empty', () => {
    expect(renderSpecs()).not.toContain('Deep watered');
  });

  it('renders the LLIFLE link and watering line when provided', () => {
    const markup = renderSpecs({
      llifleDatabaseLink: 'https://llifle.example.com/monstera',
      wateringFrequency: '2 weeks',
    });
    expect(markup).toContain('LLIFLE');
    expect(markup).toContain('Deep watered every 2 weeks');
  });
});
