import React from "react";
import Link from "next/link";
import { Cpu } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      prefetch={false}
      aria-label="Windows on ARM — home"
      className={cn(
        "group flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
        className,
      )}
    >
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-900/40 ring-1 ring-inset ring-white/20 transition-transform duration-200 group-hover:scale-105">
        <Cpu size={18} strokeWidth={2.2} className="text-white" aria-hidden />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-white">
        Windows on <span className="text-blue-400">ARM</span>
      </span>
    </Link>
  );
}
