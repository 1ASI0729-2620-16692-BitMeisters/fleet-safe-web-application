import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin, retry } from 'rxjs';
import { OperationalAuthorization } from '../domain/model/operational-authorization.entity';
import { LiftBlockCommand } from '../domain/model/lift-block.command';
import { OperationalStatus } from '../domain/model/operational-status.enum';
import { ReevaluateVehicleCommand } from '../domain/model/reevaluate-vehicle.command';
import { VehicleCondition } from '../domain/model/vehicle-condition.entity';
import { EvaluationApi } from '../infrastructure/evaluation-api';

export type StatusFilter = OperationalStatus | 'ALL';

@Injectable({ providedIn: 'root' })
export class EvaluationStore {
  private readonly evaluationApi = inject(EvaluationApi);

  private readonly conditionsSignal = signal<VehicleCondition[]>([]);
  readonly conditions = this.conditionsSignal.asReadonly();

  private readonly statusFilterSignal = signal<StatusFilter>('ALL');
  readonly statusFilter = this.statusFilterSignal.asReadonly();

  readonly filteredConditions = computed(() => {
    const filter = this.statusFilterSignal();
    return this.conditionsSignal()
      .filter((condition) => filter === 'ALL' || condition.status === filter)
      .sort((a, b) => a.plate.localeCompare(b.plate));
  });

  readonly counts = computed(() => {
    const counts = Object.fromEntries(
      Object.values(OperationalStatus).map((status) => [status, 0]),
    ) as Record<OperationalStatus, number>;
    for (const condition of this.conditionsSignal()) counts[condition.status]++;
    return counts;
  });

  private readonly loadingSignal = signal<boolean>(false);
  readonly loading = this.loadingSignal.asReadonly();

  private readonly errorSignal = signal<boolean>(false);
  readonly error = this.errorSignal.asReadonly();

  private readonly liftingSignal = signal<boolean>(false);
  readonly lifting = this.liftingSignal.asReadonly();

  private readonly liftErrorSignal = signal<string | null>(null);
  /** Translation key of the reason the last block could not be lifted. */
  readonly liftError = this.liftErrorSignal.asReadonly();

  private readonly reevaluatingSignal = signal<boolean>(false);
  readonly reevaluating = this.reevaluatingSignal.asReadonly();

  private readonly reevaluationErrorSignal = signal<string | null>(null);
  readonly reevaluationError = this.reevaluationErrorSignal.asReadonly();

  load = (): void => {
    this.loadingSignal.set(true);
    this.errorSignal.set(false);
    forkJoin({
      vehicles: this.evaluationApi.getVehicles(),
      authorizations: this.evaluationApi.getCurrentAuthorizations(),
    })
      .pipe(retry(2))
      .subscribe({
        next: ({ vehicles, authorizations }) => {
          this.conditionsSignal.set(VehicleCondition.fromVehicles(vehicles, authorizations));
          this.loadingSignal.set(false);
        },
        error: () => {
          this.errorSignal.set(true);
          this.loadingSignal.set(false);
        },
      });
  };

  filterByStatus = (filter: StatusFilter): void => this.statusFilterSignal.set(filter);

  clearLiftError = (): void => this.liftErrorSignal.set(null);

  clearReevaluationError = (): void => this.reevaluationErrorSignal.set(null);

  /**
   * Lets a vehicle that is not enabled operate again.
   *
   * @param command - Vehicle and the reason that is recorded with the exception.
   * @param done - Called only when the block was lifted.
   */
  liftBlock = (command: LiftBlockCommand, done?: () => void): void => {
    if (this.liftingSignal()) return;
    this.liftingSignal.set(true);
    this.liftErrorSignal.set(null);
    this.evaluationApi.liftBlock(command).subscribe({
      next: (authorization) => {
        this.conditionsSignal.update((conditions) =>
          conditions.map((condition) =>
            condition.vehicleId === authorization.vehicleId
              ? condition.withAuthorization(authorization)
              : condition,
          ),
        );
        this.liftingSignal.set(false);
        done?.();
      },
      error: (error: HttpErrorResponse) => {
        this.liftingSignal.set(false);
        this.liftErrorSignal.set(this.liftErrorKey(error.status));
        // The vehicle is no longer blocked, so the board is showing old data.
        if (error.status === 404 || error.status === 409) this.load();
      },
    });
  };

  reevaluate = (
    command: ReevaluateVehicleCommand,
    done?: (authorization: OperationalAuthorization) => void,
    ): void => {
    if (this.reevaluatingSignal()) return;
    this.reevaluatingSignal.set(true);
    this.reevaluationErrorSignal.set(null);
    this.evaluationApi.reevaluate(command).subscribe({
        next: (authorization) => {
          this.conditionsSignal.update((conditions) =>
              conditions.map((condition) =>
                  condition.vehicleId === authorization.vehicleId
                  ? condition.withAuthorization(authorization)
                    : condition,
              ),
            );
            this.reevaluatingSignal.set(false);
            done?.(authorization);
          },
      error: (error: HttpErrorResponse) => {
            this.reevaluatingSignal.set(false);
            this.reevaluationErrorSignal.set(this.reevaluationErrorOf(error));
          },
    });
  };

    private reevaluationErrorOf(error: HttpErrorResponse): string {
      const detail = error.error?.detail;
      if ([400, 404, 409].includes(error.status) && typeof detail === 'string' && detail) return detail;
      if (error.status === 403) return 'evaluation.reevaluate.errors.notAllowed';
      return 'evaluation.reevaluate.errors.failed';
    }

  private liftErrorKey(status: number): string {
    if (status === 404 || status === 409) return 'evaluation.liftBlock.errors.outdated';
    if (status === 403) return 'evaluation.liftBlock.errors.notAllowed';
    return 'evaluation.liftBlock.errors.saveFailed';
  }
}
