import { FleetReport } from '../../../domain/model/fleet-report';
import { VehicleStatus } from '../../../domain/model/vehicle-status.enum';
import { Vehicle } from '../../../domain/model/vehicle.entity';

type Cell = string | number;

/** Translates a key, as `TranslateService.instant` does. */
export type Translator = (key: string, params?: Record<string, unknown>) => string;

/**
 * Writes the rows as CSV that Excel opens with its accents right.
 *
 * @remarks
 * A text that a spreadsheet could read as a formula is written with a leading quote, so the
 * plate or the document number of a vehicle can never run one.
 */
export function toCsv(rows: readonly (readonly Cell[])[]): string {
  const cell = (value: Cell): string => {
    let text = String(value);
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}

/**
 * Lays the report out as the rows of the file that is downloaded (US36).
 *
 * @param input.report - Report to write.
 * @param input.fleetName - Fleet the report is about, or the text for every fleet.
 * @param input.generatedOn - Day the report was generated, already formatted.
 * @param input.translate - Translator for the titles and headers.
 * @param input.fleetNameOf - Name of the fleet of a vehicle.
 */
export function fleetReportRows(input: {
  report: FleetReport;
  fleetName: string;
  generatedOn: string;
  translate: Translator;
  fleetNameOf: (vehicle: Vehicle) => string;
}): Cell[][] {
  const { report, translate: t } = input;
  const totals = report.totals;

  return [
    [t('fleet.report.title')],
    [t('fleet.report.fleet'), input.fleetName],
    [t('fleet.report.generatedOn', { date: input.generatedOn })],
    [],
    [t('fleet.report.totals.title')],
    [t('fleet.vehicles.status'), t('fleet.report.totals.vehicles')],
    [t('fleet.report.totals.total'), report.totalVehicles],
    ...Object.values(VehicleStatus).map((status): Cell[] => [
      t(`fleet.status.${status}`),
      totals[status],
    ]),
    [],
    [t('fleet.report.notEnabled.title')],
    [t('fleet.vehicles.plate'), t('fleet.report.notEnabled.vehicle'), t('fleet.vehicles.fleet')],
    ...report.notEnabledVehicles.map((vehicle): Cell[] => [
      vehicle.plate,
      `${vehicle.brand} ${vehicle.model}`,
      input.fleetNameOf(vehicle),
    ]),
    [],
    [t('fleet.report.expiring.title')],
    [
      t('fleet.vehicles.plate'),
      t('fleet.report.expiring.type'),
      t('fleet.report.expiring.number'),
      t('fleet.report.expiring.expiresOn'),
      t('fleet.report.expiring.daysLeft'),
    ],
    ...report.expiringDocuments.map((document): Cell[] => [
      document.plate,
      document.documentTypeName,
      document.number,
      document.expirationDate,
      document.daysLeft,
    ]),
  ];
}
