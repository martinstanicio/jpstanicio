"use client"

import {
  AR_TIMEZONE,
  type OpenStatusAR,
  buildWhatsAppUrl,
  getOpenStatusAR,
} from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Clock, MessageCircle, Phone } from "lucide-react"
import { useEffect, useState } from "react"
import type { BusinessInfo } from "./queries"
import { WEEKDAY_NAMES_AR, WEEKDAY_ORDER } from "./weekdays"

const WEEKDAY_SHORT_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

const arWeekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: AR_TIMEZONE,
  weekday: "short",
})

function getWeekdayAR(date: Date): number {
  const short = arWeekdayFormatter.format(date)
  return WEEKDAY_SHORT_MAP[short] ?? 0
}

function formatPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[\s()-]/g, "")}`
}

export type ContactHoursSectionProps = {
  business: BusinessInfo
  /** Optional reference clock for deterministic testing; defaults to current AR time. */
  now?: Date
}

/**
 * Public landing section showing phone (`tel:`), WhatsApp CTA (`wa.me`),
 * 7-day opening hours table highlighting today in AR time, and a live
 * client-computed `Abierto ahora / Cerrado` status badge.
 */
export function ContactHoursSection({
  business,
  now,
}: ContactHoursSectionProps) {
  const [clientClock, setClientClock] = useState<{
    status: OpenStatusAR
    todayWeekday: number
  } | null>(null)

  useEffect(() => {
    const compute = () => {
      const current = now ?? new Date()
      setClientClock({
        status: getOpenStatusAR(business.hours, current),
        todayWeekday: getWeekdayAR(current),
      })
    }

    compute()
    if (now) {
      return
    }

    const interval = window.setInterval(compute, 60_000)
    return () => {
      window.clearInterval(interval)
    }
  }, [business.hours, now])

  const phone = business.phone?.trim() ?? ""
  const whatsappUrl = business.whatsappNumber
    ? buildWhatsAppUrl(business.whatsappNumber, business.whatsappMessage)
    : ""
  const hasHours = business.hours.length > 0

  if (!phone && !whatsappUrl && !hasHours) {
    return null
  }

  return (
    <section
      id="contacto"
      aria-labelledby="contacto-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12"
    >
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle>
                <h2 id="contacto-heading">Contacto y horarios</h2>
              </CardTitle>
              <CardDescription>
                Comunicate directamente o consultá nuestros horarios de
                atención.
              </CardDescription>
            </div>

            {hasHours && clientClock ? (
              <Badge
                variant={
                  clientClock.status.isOpen ? "success-light" : "secondary"
                }
              >
                <Clock aria-hidden="true" />
                <span>{clientClock.status.label}</span>
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-6">
            {phone || whatsappUrl ? (
              <div className="flex flex-wrap items-center gap-3">
                {whatsappUrl ? (
                  <Button
                    nativeButton={false}
                    render={(props) => (
                      <a
                        {...props}
                        role={undefined}
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {props.children}
                      </a>
                    )}
                  >
                    <MessageCircle aria-hidden="true" />
                    <span>Escribinos por WhatsApp</span>
                  </Button>
                ) : null}

                {phone ? (
                  <Button
                    nativeButton={false}
                    variant="outline"
                    render={(props) => (
                      <a
                        {...props}
                        role={undefined}
                        href={formatPhoneHref(phone)}
                      >
                        {props.children}
                      </a>
                    )}
                  >
                    <Phone aria-hidden="true" />
                    <span>{phone}</span>
                  </Button>
                ) : null}
              </div>
            ) : null}

            {hasHours ? (
              <Table aria-label="Horarios semanales de atención">
                <TableHeader>
                  <TableRow>
                    <TableHead>Día</TableHead>
                    <TableHead>Horario</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {WEEKDAY_ORDER.map((weekday) => {
                    const dayRanges = business.hours
                      .filter((range) => range.weekday === weekday)
                      .sort((a, b) => a.opensAt.localeCompare(b.opensAt))

                    const isToday = clientClock?.todayWeekday === weekday

                    return (
                      <TableRow
                        key={weekday}
                        data-state={isToday ? "selected" : undefined}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{WEEKDAY_NAMES_AR[weekday]}</span>
                            {isToday ? (
                              <Badge variant="outline">Hoy</Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          {dayRanges.length > 0
                            ? dayRanges
                                .map(
                                  (range) =>
                                    `${range.opensAt.slice(0, 5)}–${range.closesAt.slice(0, 5)}`
                                )
                                .join(" · ")
                            : "Cerrado"}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
