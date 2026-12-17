import { Component, input, output } from '@angular/core';
import {
  NAvatar,
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NInput,
} from '@neuralangular/angular-ui';
import { MemberSelection, type Member } from './directory.selection';
export * from './directory.selection';
@Component({
  selector: 'n-team-picker',
  imports: [NAvatar, NBadge, NButton, NCard, NEmptyState, NInput],
  templateUrl: './directory.html',
  styleUrl: '../shared/workspace.css',
})
export class TeamPicker {
  readonly members = input.required<readonly Member[]>();
  readonly confirmed = output<Member[]>();
  readonly selection = new MemberSelection(this.members);
}
