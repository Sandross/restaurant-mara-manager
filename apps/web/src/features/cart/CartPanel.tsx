import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { formatCents } from "../../lib/money";
import { Field, errProps } from "../../components/Feedback";
import { useCart } from "./CartContext";
import { lineTotalCents } from "./cart";
import { buildOrderPayload, validateCheckout, type CheckoutErrors, type CheckoutForm } from "./checkout";

export function CartPanel({ onClose }: { onClose: () => void }) {
  const { lines, dispatch, totalCents } = useCart();
  const [form, setForm] = useState<CheckoutForm>({ name: "", phone: "", type: "DELIVERY", address: "", notes: "" });
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submit = useMutation({
    mutationFn: () => api.createOrder(buildOrderPayload(form, lines)),
    onSuccess: (res) => {
      dispatch({ type: "clear" });
      window.location.assign(res.whatsappUrl);
    },
  });

  const set = <K extends keyof CheckoutForm>(k: K, v: CheckoutForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validateCheckout(form, lines);
    setErrors(errs);
    if (Object.keys(errs).length === 0) submit.mutate();
    else document.getElementById(`${Object.keys(errs)[0] === "cart" ? "cart-title" : "f-" + Object.keys(errs)[0]}`)?.focus();
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cart-title" className="fixed inset-0 z-20 overflow-y-auto bg-ink">
      <div className="mx-auto max-w-2xl px-4 pb-10">
        <div className="flex items-center justify-between py-4">
          <h2 id="cart-title" ref={titleRef} tabIndex={-1} className="text-2xl font-bold outline-none">Seu pedido</h2>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Voltar ao cardápio</button>
        </div>

        {errors.cart && <p role="alert" className="err mb-3">⚠ {errors.cart}</p>}
        <ul className="card divide-y divide-line">
          {lines.map((l) => (
            <li key={l.menuItemId} className="p-4">
              <div className="flex justify-between gap-3">
                <p className="text-lg font-semibold">{l.name}</p>
                <p className="text-lg font-semibold">{formatCents(lineTotalCents(l))}</p>
              </div>
              <p className="text-base text-neutral-300">{formatCents(l.priceCents)} cada</p>
              <div className="mt-3 flex items-center gap-3">
                <button type="button" className="btn btn-secondary" aria-label={`Diminuir ${l.name}`}
                  onClick={() => dispatch({ type: "setQty", menuItemId: l.menuItemId, qty: l.qty - 1 })}>−</button>
                <span className="min-w-10 text-center text-xl font-bold" aria-label={`Quantidade: ${l.qty}`}>{l.qty}</span>
                <button type="button" className="btn btn-secondary" aria-label={`Aumentar ${l.name}`}
                  onClick={() => dispatch({ type: "setQty", menuItemId: l.menuItemId, qty: l.qty + 1 })}>+</button>
                <button type="button" className="btn btn-danger ml-auto" aria-label={`Remover ${l.name}`}
                  onClick={() => dispatch({ type: "remove", menuItemId: l.menuItemId })}>Remover</button>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between text-2xl font-bold" aria-live="polite">
          <span>Total</span>
          <span className="text-accent">{formatCents(totalCents)}</span>
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-6">
          <Field id="f-name" label="Seu nome" error={errors.name}>
            <input {...errProps("f-name", errors.name)} className="field" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field id="f-phone" label="Telefone com DDD" error={errors.phone}>
            <input {...errProps("f-phone", errors.phone)} className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="31 99999-9999" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>

          <fieldset className="mb-4">
            <legend className="label">Como você quer receber?</legend>
            <div className="grid grid-cols-2 gap-3">
              {(["DELIVERY", "PICKUP"] as const).map((t) => (
                <label key={t} className={`btn min-h-[56px] cursor-pointer border-2 ${form.type === t ? "border-accent bg-accent/15" : "border-line"}`}>
                  <input type="radio" name="type" className="sr-only peer" checked={form.type === t} onChange={() => set("type", t)} />
                  <span>{form.type === t ? "✓ " : ""}{t === "DELIVERY" ? "Entrega" : "Retirada"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {form.type === "DELIVERY" ? (
            <Field id="f-address" label="Endereço de entrega" error={errors.address} hint="Rua, número, bairro e ponto de referência.">
              <textarea {...errProps("f-address", errors.address, "x")} className="field" rows={3} autoComplete="street-address" value={form.address} onChange={(e) => set("address", e.target.value)} />
            </Field>
          ) : (
            <p className="card mb-4 p-4 text-base">Retire na Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG.</p>
          )}

          <Field id="f-notes" label="Observações (opcional)">
            <textarea id="f-notes" className="field" rows={2} placeholder="Ex.: sem cebola" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>

          {submit.isError && <p role="alert" className="err mb-3 text-lg">⚠ {(submit.error as Error).message}</p>}
          <button type="submit" className="btn btn-primary w-full min-h-[56px] text-lg" disabled={submit.isPending || submit.isSuccess}>
            {submit.isPending ? "Enviando..." : "Enviar pedido pelo WhatsApp"}
          </button>
          <p className="mt-3 text-center text-base text-neutral-300">Você será levado ao WhatsApp com o pedido pronto. Pagamento na entrega/retirada.</p>
        </form>
      </div>
    </div>
  );
}
