import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `
    <div class="flex items-center gap-3">
      <img src="logo-dona-mara.png" alt="" [width]="small() ? 40 : 56" [height]="small() ? 40 : 56"
        class="rounded-full ring-2 ring-accent/70 ring-offset-2 ring-offset-ink" />
      <div class="leading-none">
        <p class="font-script text-accent" [class.text-2xl]="small()" [class.text-3xl]="!small()">Dona Mara</p>
        <p class="mt-1 whitespace-nowrap text-sm font-medium text-muted">{{ small() ? 'Restaurante' : 'Restaurante · Betim/MG' }}</p>
      </div>
    </div>
  `,
})
export class Brand {
  readonly small = input(false);
}
