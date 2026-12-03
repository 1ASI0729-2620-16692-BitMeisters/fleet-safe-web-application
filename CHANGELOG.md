# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.9.0] - 2026-12-02

### Added
- A supervisor or an administrator opens the report of a fleet from its overview, with the status of each vehicle, its open incidents and its documents about to expire, and prints it or downloads it as CSV.
- The detail of an incident offers only the status changes it allows, and shows the reason when the backend refuses one.
- A supervisor or an administrator sees, in the detail of a vehicle, the history of its status, most recent first: each change shows the new status, the one before, whether it came from an inspection, a reevaluation or a lifted block, and the reason of a lifted block.
- A supervisor or an administrator sees, in the detail of a vehicle, its incident history from the latest report to the oldest, with the severity, status, follow-up and resolution of each incident, and opens any of them.

### Fixed
- The inspection history of a vehicle shows the period that was applied last, even when an earlier search answers later.
- A past inspection that is no longer open does not replace the one being shown when it answers late.
- The inspection history keeps only the inspections that started between the chosen dates, both days included.
- A past inspection is shown only under its own vehicle; opening it under another vehicle shows a message with a link back.

## [0.8.0] - 2026-12-02

### Added
- The administrator pays the first month of the Premium plan with the payment form of Stripe, in test mode, before the company is subscribed.
- A supervisor or an administrator reevaluates a vehicle from the detail of an incident once its corrective action or repair is completed, and sees the new status of the vehicle. When the backend refuses, its message is shown in the language of the interface.
- The administrator pays the Premium plan with the payment form of Stripe, in test mode, before the company is subscribed; the Free plan is still subscribed without payment.
- A supervisor or an administrator opens the fleet report from Fleet Management: the vehicles by status, the vehicles that are not enabled and the documents about to expire. It can be limited to one fleet, printed or downloaded as a CSV file.
### Changed
- The detail of an incident offers only the actions its status allows: moving it to review while it is registered and resolving it only while it is in review.
- When the backend refuses a change of status, its message is shown in the language of the interface and the incident is loaded again if it changed in the meantime.


## [0.7.0] - 2026-12-01

### Added
- A fleet management dashboard is the start screen of supervisors and administrators.
- A supervisor or an administrator lifts the block of a vehicle that is not enabled from the vehicle status board, giving a reason.
- A supervisor or an administrator registers the license of a user account as a driver of the company.
- The administrator sees the subscription of the company, with its plan, vehicles, monthly total and renewal date, and can cancel it.
- The administrator compares the plans for the number of vehicles of the company and subscribes it to Free or Premium; Enterprise links to the sales contact page of the landing page.
- A supervisor or an administrator sees, in the inspection history of a vehicle, how many items were compliant, observed and failed in each inspection, and the status that the evaluation gave to the vehicle.
- The inspection history of a vehicle can be filtered by a range of dates.
- A supervisor or an administrator opens a past inspection from the history to read its results, observations and photos without changing anything.

### Changed
- The application uses the colors, typography and favicon of the website, and every screen is restyled to match.
- Each role sees only its navigation options, and the routes it may not open are blocked.
- The driver reads the vehicle assigned to them from the platform backend, with its type in the language of the interface.
- Incidents follow the contract of the platform backend.
- Drivers and vehicle assignments are served by the platform backend instead of the mock api. A vehicle is handed to a driver by sending both identifiers, and an assignment is ended through the backend, which sets its dates.
- When the backend refuses an assignment because the data changed in the meantime, the lists are loaded again.

### Fixed
- When a vehicle already has an inspection in progress, the start screen offers to continue it instead of failing.
- Fleet Management loads its data again when one of its screens is opened, so a change in the status of a vehicle shows without reloading the page.

## [0.6.1] - 2026-11-12

### Fixed
- A new inspection opens its checklist with the identifier the backend created, so its summary can be loaded and submitted.

## [0.6.0] - 2026-11-08

### Added
- The inspection catalog is shown in the language of the interface.

### Fixed
- When a vehicle is not enabled, the result tells the driver to warn the supervisor instead of claiming an incident was registered.

## [0.5.1] - 2026-11-08

### Fixed
- The result of a completed inspection can be opened again from its link, and its summary no longer offers to submit it twice.

## [0.5.0] - 2026-11-08

### Added
- An incident is reported by choosing the plate of the vehicle and, when it comes from an inspection, one of its inspections. The signed-in user is recorded as the one who reports it, performs the corrective action or writes the follow-up.
- A repair can be completed and an incident resolved from its detail.
- Incidents show the names of the users who report them, perform their corrective actions or write their follow-ups, and the plate of the vehicle instead of identifiers.
- The evidence of a corrective action and the scanned file of a vehicle document are uploaded as JPEG, PNG or PDF files instead of typed links.

### Fixed
- A repair is scheduled with its full start date and without an end date, which is set when it is completed.
- The date of a corrective action is sent with its time zone.
- The mock API assigns the driver the vehicle loaded with the demo data of the platform backend.
- The driver list no longer shows the identifier of the account.

## [0.4.0] - 2026-11-08

### Added
- Sign-in with the platform account, protected routes, the signed-in user in the top bar and sign-out.
- The administrator lists, opens and changes the accounts of the company.
- The documents of each vehicle, the inspection checklist with the observations and photos of each finding, the review of the inspection and the resulting condition of the vehicle, all through the platform backend.
- The vehicles of the fleet by operational status.
- The company, its fleets and vehicles, and the incidents with their corrective actions, repairs and follow-ups, through the platform backend.
- The vehicle form, detail, list filters and the assignment form with its history.

### Fixed
- The application is served from the path of the renamed repository.

## [0.3.0] - 2026-10-26

### Added
- The footer links the Terms of Use and the Privacy Policy published with the landing page, in English and Spanish.

## [0.2.9] - 2026-10-09

### Fixed
- The selected language persists across reloads and direct links, and the first visit follows the browser language.
- The incidents paginator, the page titles, the repair status and the incident dates follow the selected language.

## [0.2.8] - 2026-10-08

### Changed
- The deployment workflow redeploys the mock api on Render after publishing the web application.
- The readme is titled after the web application.

## [0.2.7] - 2026-10-08

### Fixed
- Fleet Management loads the vehicle assignments: the mock api serves them under `/vehicle-assignments`, the path the fleet api requests.
- The incident form keeps its primary action visible, and the sidebar highlights the active section and the button states consistently.

## [0.2.6] - 2026-10-08

### Fixed
- The inspection result selector stacks its icons over the labels on narrow cards, so Compliant, Observed and Failed fit on a phone.

## [0.2.5] - 2026-10-08

### Fixed
- On small screens the sidebar closes behind a menu button in the top bar, so the driver flow is usable on a phone.
- Incident Management shows the origin, severity and status labels instead of `[object Object]`, and translates its error messages.

## [0.2.4] - 2026-10-08

### Fixed
- The mock api rewrites `/api/v1/*` to its collections, so reading and updating a resource by id works and answering an inspection item is saved.

## [0.2.3] - 2026-10-08

### Fixed
- Every sidebar label is visible over the brand color, not only the active one.
- The sidebar shows the released version instead of a fixed `v1.0.0`.
- Incident Management loads its incidents and incident types from the mock api.
- Vehicle Documentation reaches the shared mock api through the reference endpoints, assemblers and store, so it works in the deployed application.

## [0.2.2] - 2026-10-08

### Fixed
- Translations load again: the translation loader no longer goes through the http interceptors, which caused a circular dependency (NG0200).

## [0.2.1] - 2026-10-08

### Added
- Deployment of the web application to GitHub Pages on every push to `main`.
- Mock api deployed on Render at `https://fleetsafe-api.onrender.com/api/v1`, used by the production environment.

## [0.2.0] - 2026-10-07

### Added
- **Pre-operational Inspection**: the driver sees the assigned vehicle, starts an inspection with the odometer reading and answers the SUTRAN checklist grouped by vehicle system.
- **Incident Management**: incident registration and follow-up, with corrective actions, repair scheduling and completion, and resolution.
- **Fleet Management**: companies, fleets, vehicles, drivers and vehicle assignments.
- **Vehicle Documentation**: vehicle documents with registration, update and expiration tracking.
- **Shared**: sidebar, top bar and footer with the FleetSafe brand identity, Angular Material theme and toast notifications.

### Changed
- **Shared kernel** aligned with the learning center reference: `BaseEntity`, `BaseResource`, `BaseAssembler`, `BaseApiEndpoint` and `ErrorHandlingEnabledBaseType` handle the api errors.
- Translations kept in a single dictionary per language (`en-US`, `es-419`) loaded through `@ngx-translate/http-loader`.
- Entities identified by `string` ids.
- Mock api served by json-server from `server/db.json`.

## [0.1.0] - 2026-10-06

### Added
- Angular application with Angular Material and ngx-translate (`en-US`, `es-419`).
- Shared layout with sidebar, language switcher and footer.
- Environments per stage and the json-server mock api.

[0.3.0]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.9...v0.3.0
[0.2.9]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.8...v0.2.9
[0.2.8]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.7...v0.2.8
[0.2.7]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.6...v0.2.7
[0.2.6]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.5...v0.2.6
[0.2.5]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.4...v0.2.5
[0.2.4]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.3...v0.2.4
[0.2.3]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/1ASI0729-2620-16692-BitMeisters/fleet-safe-web-application/releases/tag/v0.1.0
