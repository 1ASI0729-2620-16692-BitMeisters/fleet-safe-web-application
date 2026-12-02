import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { EvaluationStore } from '../../../application/evaluation.store';
import { OperationalAuthorization } from '../../../domain/model/operational-authorization.entity';
import { OperationalStatus } from '../../../domain/model/operational-status.enum';

@Component({
  selector: 'app-reevaluate-vehicle',
  imports: [MatButtonModule, MatIconModule, TranslatePipe],
  templateUrl: './reevaluate-vehicle.html',
  styleUrl: './reevaluate-vehicle.css',
})
export class ReevaluateVehicle {
  readonly vehicleId = input.required<string>();
  readonly incidentId = input.required<string>();

  protected readonly store = inject(EvaluationStore);
  protected readonly enabled = OperationalStatus.ENABLED;
  protected readonly result = signal<OperationalAuthorization | null>(null);

  constructor() {
    this.store.clearReevaluationError();
  }

  protected reevaluate(): void {
    this.store.reevaluate(
      { vehicleId: this.vehicleId(), incidentId: this.incidentId() },
      (authorization) => this.result.set(authorization),
    );
  }
}
