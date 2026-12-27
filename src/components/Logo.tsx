import { cn } from "@/lib/utils"
export function Logo({ className }: { className?: string }) {
  return <img src="./brand/weslat-logo.png" alt="وصلت" className={cn("h-9 w-auto", className)} />
}
