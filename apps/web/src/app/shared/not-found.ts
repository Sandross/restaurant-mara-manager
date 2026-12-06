import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `<main id="conteudo" tabindex="-1" class="p-8 text-center text-xl outline-none">Página não encontrada. <a class="underline text-accent" routerLink="/">Voltar ao cardápio</a></main>`,
})
export class NotFound {}
