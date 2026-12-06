export function Brand({ small = false }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo-dona-mara.png" alt="" width={small ? 44 : 64} height={small ? 44 : 64} className="rounded-full" />
      <div className="leading-tight">
        <p className={`font-script ${small ? "text-2xl" : "text-3xl"}`}>Dona Mara</p>
        <p className="text-base text-neutral-300">Restaurante</p>
      </div>
    </div>
  );
}
