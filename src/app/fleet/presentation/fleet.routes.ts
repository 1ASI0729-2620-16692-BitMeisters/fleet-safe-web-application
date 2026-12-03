import { inject } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';
import { FleetStore } from '../application/fleet.store';

const fleetList = () => import('./views/fleet-list/fleet-list').then((m) => m.FleetList);

const vehicleList = () => import('./views/vehicle-list/vehicle-list').then((m) => m.VehicleList);

const vehicleForm = () => import('./views/vehicle-form/vehicle-form').then((m) => m.VehicleForm);

const vehicleDetail = () =>
  import('./views/vehicle-detail/vehicle-detail').then((m) => m.VehicleDetail);

const vehicleInspectionDetail = () =>
  import('./views/vehicle-inspection-detail/vehicle-inspection-detail').then(
    (m) => m.VehicleInspectionDetail,
  );

const fleetReport = () =>
  import('./views/fleet-report/fleet-report').then((m) => m.FleetReportView);

const driverList = () => import('./views/driver-list/driver-list').then((m) => m.DriverList);

const driverForm = () => import('./views/driver-form/driver-form').then((m) => m.DriverForm);

const vehicleAssignment = () =>
  import('./views/vehicle-assignment/vehicle-assignment').then((m) => m.VehicleAssignment);

const refreshFleetData: CanActivateFn = () => {
  inject(FleetStore).refresh();
  return true;
};

/**
 * Views of Fleet Management.
 *
 * Route order matters: 'vehicles/new' must precede 'vehicles/:id' so that it is not captured as
 * a vehicle identifier. The overview inherits the title of the parent route.
 */
const views: Routes = [
  { path: '', loadComponent: fleetList },
  { path: 'vehicles', loadComponent: vehicleList, title: 'fleet.titles.vehicles' },
  { path: 'vehicles/new', loadComponent: vehicleForm, title: 'fleet.titles.newVehicle' },
  { path: 'vehicles/:id/edit', loadComponent: vehicleForm, title: 'fleet.titles.editVehicle' },
  {
    path: 'vehicles/:id/inspections/:inspectionId',
    loadComponent: vehicleInspectionDetail,
    title: 'fleet.titles.inspectionDetail',
  },
  { path: 'vehicles/:id', loadComponent: vehicleDetail, title: 'fleet.titles.vehicleDetail' },
  { path: 'report', loadComponent: fleetReport, title: 'fleet.titles.report' },
  { path: 'drivers', loadComponent: driverList, title: 'fleet.titles.drivers' },
  { path: 'drivers/new', loadComponent: driverForm, title: 'fleet.titles.newDriver' },
  { path: 'assignments', loadComponent: vehicleAssignment, title: 'fleet.titles.assignments' },
];

/** Route tree for Fleet Management: opening any view brings its data up to date. */
export const fleetRoutes: Routes = views.map((view) => ({
  ...view,
  canActivate: [refreshFleetData],
}));
