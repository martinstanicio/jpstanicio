"use client"

import type { DashboardPeriod } from "@workspace/supabase"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useTransition } from "react"
import { DASHBOARD_PERIOD_OPTIONS } from "@/lib/dashboard"

/**
 * Returns a callback that updates a single URL search parameter (`series` or `period`)
 * on the current dashboard route without resetting scroll position.
 */
export function useUpdateDashboardSearchParam() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const updateParam = useCallback(
    (key: "series" | "period", value: string) => {
      const nextParams = new URLSearchParams(searchParams.toString())
      nextParams.set(key, value)
      const query = nextParams.toString()
      const href = query ? `${pathname}?${query}` : pathname
      startTransition(() => {
        router.replace(href, { scroll: false })
      })
    },
    [pathname, router, searchParams]
  )

  return { updateParam, isPending }
}

export type PeriodSelectProps = {
  period: DashboardPeriod
  ariaLabel: string
}

/**
 * Shared period selector (`month` | `3m` | `year` | `all`) synchronized with `?period=...`.
 */
export function PeriodSelect({ period, ariaLabel }: PeriodSelectProps) {
  const { updateParam, isPending } = useUpdateDashboardSearchParam()

  function handleValueChange(nextValue: string | null) {
    if (!nextValue || nextValue === period) {
      return
    }
    updateParam("period", nextValue)
  }

  return (
    <Select
      items={DASHBOARD_PERIOD_OPTIONS}
      value={period}
      onValueChange={handleValueChange}
      disabled={isPending}
    >
      <SelectTrigger size="sm" aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          {DASHBOARD_PERIOD_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
