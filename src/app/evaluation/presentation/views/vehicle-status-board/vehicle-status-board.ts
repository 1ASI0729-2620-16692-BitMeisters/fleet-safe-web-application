import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '../../../../iam/domain/model/role.enum';
import { IamStore } from '../../../../iam/application/iam.store';
import { EvaluationStore, StatusFilter } from '../../../application/evaluation.store';
import { OperationalStatus } from '../../../domain/model/operational-status.enum';
import { VehicleCondition } from '../../../domain/model/vehicle-condition.entity';
import {
  LiftBlockDialog,
  LiftBlockDialogData,
} from '../../components/lift-block-dialog/lift-block-dialog';

@Component({
  selector: 'app-vehicle-status-board',
  imports: [DatePipe, MatButtonModule, MatFormFieldModule, MatSelectModule, TranslatePipe],
  templateUrl: './vehicle-status-board.html',
  styleUrl: './vehicle-status-board.css',
})
export class VehicleStatusBoard implements OnInit {
  protected readonly store = inject(EvaluationStore);
  protected readonly statuses = Object.values(OperationalStatus);
  protected readonly filters: StatusFilter[] = ['ALL', ...this.statuses];
  protected readonly notEnabled = OperationalStatus.NOT_ENABLED;
  protected readonly canLiftBlocks = inject(IamStore).hasRole(
    Role.FLEET_SUPERVISOR,
    Role.ADMINISTRATOR,
  );
  private readonly dialog = inject(MatDialog);

  ngOnInit(): void {
    this.store.load();
  }

  protected openLiftBlock(condition: VehicleCondition): void {
    this.dialog.open<LiftBlockDialog, LiftBlockDialogData, boolean>(LiftBlockDialog, {
      data: { vehicleId: condition.vehicleId, plate: condition.plate },
      width: '480px',
      maxWidth: '95vw',
    });
  }
}
