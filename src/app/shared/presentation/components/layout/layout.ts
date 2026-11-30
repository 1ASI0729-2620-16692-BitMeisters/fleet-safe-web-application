import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { AuthenticationSection } from '../../../../iam/presentation/components/authentication-section/authentication-section';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { FooterContent } from '../footer-content/footer-content';
import { environment } from '../../../../../environments/environment';
import { IamStore } from '../../../../iam/application/iam.store';
import { Role } from '../../../../iam/domain/model/role.enum';

/**
 * Main shell component that hosts the sidebar navigation,
 * the top bar and the routed content.
 */
@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatSidenavModule,
    TranslatePipe,
    LanguageSwitcher,
    AuthenticationSection,
    FooterContent,
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  protected readonly version = environment.version;

  protected readonly isHandset = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 768px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /**
   * Navigation entries for the application's sidebar,
   * grouped by the DDD category of each bounded context.
   */
  private readonly iamStore = inject(IamStore);

  private readonly allOptions = signal<
    { link: string; label: string; icon: string; category: string; roles?: Role[] }[]
  >([
    {
      link: '/home',
      label: 'layout.dashboard',
      icon: 'dashboard',
      category: 'core',
      roles: [Role.ADMINISTRATOR, Role.FLEET_SUPERVISOR],
    },
    {
      link: '/incidents',
      label: 'layout.incidentManagement',
      icon: 'warning_amber',
      category: 'core',
    },
    {
      link: '/inspections',
      label: 'layout.preOperationalInspection',
      icon: 'checklist',
      category: 'support',
      roles: [Role.DRIVER],
    },
    {
      link: '/evaluation',
      label: 'layout.evaluationAndAuthorization',
      icon: 'verified_user',
      category: 'support',
      roles: [Role.FLEET_SUPERVISOR, Role.ADMINISTRATOR],
    },
    {
      link: '/fleet',
      label: 'layout.fleetManagement',
      icon: 'local_shipping',
      category: 'support',
      roles: [Role.FLEET_SUPERVISOR, Role.ADMINISTRATOR],
    },
    {
      link: '/vehicle-documentation',
      label: 'layout.vehicleDocumentation',
      icon: 'description',
      category: 'support',
      roles: [Role.FLEET_SUPERVISOR, Role.ADMINISTRATOR],
    },
    {
      link: '/iam',
      label: 'layout.identityAndAccess',
      icon: 'manage_accounts',
      category: 'generic',
      roles: [Role.ADMINISTRATOR],
    },
    {
      link: '/subscriptions',
      label: 'layout.subscription',
      icon: 'workspace_premium',
      category: 'generic',
      roles: [Role.ADMINISTRATOR],
    },
  ]);

  options = computed(() =>
    this.allOptions().filter((option) => !option.roles || this.iamStore.hasRole(...option.roles)),
  );
}
