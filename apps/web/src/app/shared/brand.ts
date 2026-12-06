import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `
    <div class="flex items-center gap-3">
      <img src="logo-dona-mara.png" alt="" [width]="small() ? 44 : 64" [height]="small() ? 44 : 64" class="rounded-full" />
      <div class="leading-tight">
        <p class="font-script" [class.text-2xl]="small()" [class.text-3xl]="!small()">Dona Mara</p>
        <p class="text-base text-neutral-300">Restaurante</p>
      </div>
    </div>
  `,
})
export class Brand {
  readonly small = input(false);
}
