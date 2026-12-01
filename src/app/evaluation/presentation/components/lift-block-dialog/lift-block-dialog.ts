import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { EvaluationStore } from '../../../application/evaluation.store';

export interface LiftBlockDialogData {
  vehicleId: string;
  plate: string;
}

/**
 * Asks for the reason before a blocked vehicle is allowed to operate again.
 */
@Component({
  selector: 'app-lift-block-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    TranslatePipe,
  ],
  templateUrl: './lift-block-dialog.html',
  styleUrl: './lift-block-dialog.css',
})
export class LiftBlockDialog {
  protected readonly data = inject<LiftBlockDialogData>(MAT_DIALOG_DATA);
  protected readonly store = inject(EvaluationStore);
  private readonly dialogRef = inject(MatDialogRef<LiftBlockDialog>);

  protected readonly reason = signal('');
  protected readonly canConfirm = computed(() => this.reason().trim().length > 0);

  constructor() {
    this.store.clearLiftError();
  }

  protected confirm(): void {
    if (!this.canConfirm()) return;
    this.store.liftBlock({ vehicleId: this.data.vehicleId, reason: this.reason().trim() }, () =>
      this.dialogRef.close(true),
    );
  }
}
