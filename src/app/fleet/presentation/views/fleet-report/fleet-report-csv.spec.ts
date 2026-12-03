import { FleetReport } from '../../../domain/model/fleet-report';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { VehicleType } from '../../../domain/model/vehicle-type.enum';
import { Vehicle } from '../../../domain/model/vehicle.entity';
import { fleetReportRows, toCsv } from './fleet-report-csv';

describe('toCsv', () => {
  it('starts with a byte order mark so Excel reads the accents', () => {
    expect(toCsv([['Flota']]).startsWith('﻿')).toBe(true);
  });

  it('separates the cells with commas and the rows with line breaks', () => {
    expect(
      toCsv([
        ['a', 1],
        ['b', 2],
      ]),
    ).toBe('﻿a,1\r\nb,2\r\n');
  });

  it('quotes the cells that hold commas, quotes or line breaks', () => {
    expect(toCsv([['Volvo, FH', 'dice "hola"', 'a\nb']])).toBe(
      '﻿"Volvo, FH","dice ""hola""","a\nb"\r\n',
    );
  });

  it('keeps a spreadsheet from running a text that looks like a formula', () => {
    expect(toCsv([['=SUM(A1)', '+1', '-1', '@cmd', 'ABC-123']])).toBe(
      "﻿'=SUM(A1),'+1,'-1,'@cmd,ABC-123\r\n",
    );
  });

  it('writes a negative number as it is', () => {
    expect(toCsv([[-3]])).toBe('﻿-3\r\n');
  });
});

describe('fleetReportRows', () => {
  const vehicles = [
    new Vehicle({
      id: 'v1',
      fleetId: 'fleet-1',
      plate: 'ABC-123',
      brand: 'Volvo',
      model: 'FH',
      year: 2024,
      type: VehicleType.LARGE,
      capacity: 20,
      currentStatus: VehicleStatus.NOT_ENABLED,
    }),
  ];
  const report = FleetReport.of({
    fleetId: null,
    vehicles,
    documents: [
      {
        id: 'd1',
        vehicleId: 'v1',
        documentTypeId: 't1',
        number: 'SOAT-1',
        expirationDate: '2026-12-10',
      },
    ],
    documentTypeNames: new Map([['t1', 'SOAT']]),
    today: '2026-12-02',
  });

  const rows = fleetReportRows({
    report,
    fleetName: 'Flota Lima',
    generatedOn: '2026-12-02',
    translate: (key) => key,
    fleetNameOf: () => 'Flota Lima',
  });

  it('writes the fleet, the totals, the vehicles that are not enabled and the documents', () => {
    expect(rows).toContainEqual(['fleet.report.fleet', 'Flota Lima']);
    expect(rows).toContainEqual(['fleet.report.totals.total', 1]);
    expect(rows).toContainEqual(['fleet.status.NOT_ENABLED', 1]);
    expect(rows).toContainEqual(['ABC-123', 'Volvo FH', 'Flota Lima']);
    expect(rows).toContainEqual(['ABC-123', 'SOAT', 'SOAT-1', '2026-12-10', 8]);
  });
});
