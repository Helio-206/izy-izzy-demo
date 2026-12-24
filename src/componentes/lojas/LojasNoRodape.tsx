"use client";

import Link from "next/link";
import { useLojasAbertas } from "@/estado/loja";

export function LojasNoRodape({ className }: { className: string }) {
  return <ul>{useLojasAbertas().map((l) => <li key={l.id}><Link href={`/lojas/#${l.id}`} className={className}>{l.nome}</Link></li>)}</ul>;
}
