import { Route, Routes } from "react-router-dom";
import { CartProvider } from "./features/cart/CartContext";
import { MenuPage } from "./features/cart/MenuPage";
import { AdminLayout } from "./features/admin/AdminLayout";
import { LoginPage } from "./pages/admin/LoginPage";
import { OrdersPage } from "./pages/admin/OrdersPage";
import { AdminMenuPage } from "./pages/admin/AdminMenuPage";
import { FinancePage } from "./pages/admin/FinancePage";
import { StockPage } from "./pages/admin/StockPage";
import { EmployeesPage } from "./pages/admin/EmployeesPage";

export function App() {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-accent focus:p-3 focus:text-black">Pular para o conteúdo</a>
      <Routes>
        <Route path="/" element={<CartProvider><MenuPage /></CartProvider>} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<OrdersPage />} />
          <Route path="cardapio" element={<AdminMenuPage />} />
          <Route path="financeiro" element={<FinancePage />} />
          <Route path="estoque" element={<StockPage />} />
          <Route path="funcionarios" element={<EmployeesPage />} />
        </Route>
        <Route path="*" element={<main className="p-8 text-center text-xl">Página não encontrada. <a className="underline text-accent" href="/">Voltar ao cardápio</a></main>} />
      </Routes>
    </>
  );
}
