import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', title: 'Cardápio do dia · Dona Mara', loadComponent: () => import('./cart/menu.page').then((m) => m.MenuPage) },
  { path: 'admin/login', title: 'Entrar · Dona Mara', loadComponent: () => import('./admin/login.page').then((m) => m.LoginPage) },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', title: 'Pedidos · Dona Mara', loadComponent: () => import('./admin/orders.page').then((m) => m.OrdersPage) },
      { path: 'cardapio', title: 'Cardápio · Dona Mara', loadComponent: () => import('./admin/admin-menu.page').then((m) => m.AdminMenuPage) },
      { path: 'horarios', title: 'Horários · Dona Mara', loadComponent: () => import('./admin/hours.page').then((m) => m.HoursPage) },
      { path: 'financeiro', title: 'Financeiro · Dona Mara', loadComponent: () => import('./admin/finance.page').then((m) => m.FinancePage) },
      { path: 'estoque', title: 'Estoque · Dona Mara', loadComponent: () => import('./admin/stock.page').then((m) => m.StockPage) },
      { path: 'funcionarios', title: 'Equipe · Dona Mara', loadComponent: () => import('./admin/employees.page').then((m) => m.EmployeesPage) },
    ],
  },
  { path: '**', title: 'Página não encontrada', loadComponent: () => import('./shared/not-found').then((m) => m.NotFound) },
];
