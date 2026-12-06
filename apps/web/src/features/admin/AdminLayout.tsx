import { NavLink, Navigate, Outlet } from "react-router-dom";
import { Brand } from "../../components/Brand";
import { Loading } from "../../components/Feedback";
import { useAuth } from "./auth-context";

const links = [
  { to: "/admin", label: "Pedidos", end: true },
  { to: "/admin/cardapio", label: "Cardápio" },
  { to: "/admin/financeiro", label: "Financeiro" },
  { to: "/admin/estoque", label: "Estoque" },
  { to: "/admin/funcionarios", label: "Equipe" },
];

export function AdminLayout() {
  const { ready, authed, signOut } = useAuth();
  if (!ready) return <Loading />;
  if (!authed) return <Navigate to="/admin/login" replace />;
  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex items-center justify-between px-4 py-3">
        <Brand small />
        <button type="button" className="btn btn-secondary" onClick={signOut}>Sair</button>
      </header>
      <nav aria-label="Menu do painel" className="sticky top-0 z-10 border-y border-line bg-ink">
        <ul className="flex overflow-x-auto">
          {links.map((l) => (
            <li key={l.to} className="flex-1">
              <NavLink to={l.to} end={l.end}
                className={({ isActive }) => `flex min-h-[48px] items-center justify-center whitespace-nowrap px-4 text-base font-semibold ${isActive ? "border-b-4 border-accent text-accent" : "border-b-4 border-transparent"}`}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main id="conteudo" className="px-4 py-5"><Outlet /></main>
    </div>
  );
}
