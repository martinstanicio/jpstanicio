"use client"

import { formatDateAR, formatKmAR, isServiceOverdue } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Card, CardContent, CardFooter } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { LicensePlateBadge } from "@workspace/ui/components/license-plate-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Car,
  Plus,
  Search,
  SearchX,
  X,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import {
  type VehicleListItem,
  type VehicleListResult,
  type VehicleSortDir,
  type VehicleSortField,
  formatVehicleTitle,
} from "@/lib/vehicles"

export type VehiclesTableProps = {
  result: VehicleListResult
}

function NextServiceCell({ item }: { item: VehicleListItem }) {
  if (item.nextServiceDate) {
    if (isServiceOverdue(item.nextServiceDate)) {
      return (
        <Badge variant="destructive-light" radius="full" size="lg">
          <span className="font-mono">
            Vencido · {formatDateAR(item.nextServiceDate)}
          </span>
        </Badge>
      )
    }

    return (
      <span className="text-foreground font-mono text-sm">
        {formatDateAR(item.nextServiceDate)}
      </span>
    )
  }

  if (item.nextServiceKm !== null) {
    return (
      <span className="text-foreground font-mono text-sm">
        {formatKmAR(item.nextServiceKm)}
      </span>
    )
  }

  return <span className="text-muted-foreground text-sm">—</span>
}

function SortIcon({
  field,
  activeField,
  dir,
}: {
  field: VehicleSortField
  activeField: VehicleSortField
  dir: VehicleSortDir
}) {
  if (field !== activeField) {
    return (
      <ArrowUpDown
        className="text-muted-foreground size-3.5"
        aria-hidden="true"
      />
    )
  }
  return dir === "asc" ? (
    <ArrowUp className="text-foreground size-3.5" aria-hidden="true" />
  ) : (
    <ArrowDown className="text-foreground size-3.5" aria-hidden="true" />
  )
}

/**
 * Searchable, sortable, paginated vehicles list with desktop table and mobile cards.
 */
export function VehiclesTable({ result }: VehiclesTableProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [searchValue, setSearchValue] = useState(result.query)
  const [prevQuery, setPrevQuery] = useState(result.query)

  if (result.query !== prevQuery) {
    setPrevQuery(result.query)
    setSearchValue(result.query)
  }

  function navigateWithParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    }
    const qs = params.toString()
    const href = qs ? `${pathname}?${qs}` : pathname
    startTransition(() => {
      router.replace(href, { scroll: false })
    })
  }

  useEffect(() => {
    const trimmed = searchValue.trim()
    if (trimmed === result.query) {
      return
    }
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString())
      if (trimmed) {
        params.set("q", trimmed)
      } else {
        params.delete("q")
      }
      params.delete("page")
      const qs = params.toString()
      const href = qs ? `${pathname}?${qs}` : pathname
      startTransition(() => {
        router.replace(href, { scroll: false })
      })
    }, 250)

    return () => window.clearTimeout(timer)
  }, [searchValue, result.query, pathname, router, searchParams])

  function handleSort(field: VehicleSortField) {
    const nextDir: VehicleSortDir =
      result.sort === field
        ? result.dir === "asc"
          ? "desc"
          : "asc"
        : field === "last_visit" || field === "last_km"
          ? "desc"
          : "asc"

    navigateWithParams({
      sort: field,
      dir: nextDir,
      page: null,
    })
  }

  function handleClearSearch() {
    setSearchValue("")
    navigateWithParams({ q: null, page: null })
  }

  const startItem =
    result.filteredCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1
  const endItem =
    result.filteredCount === 0
      ? 0
      : Math.min(result.page * result.pageSize, result.filteredCount)

  const hasPrevious = result.page > 1
  const hasNext = result.page < result.totalPages

  return (
    <div className="flex flex-col gap-4">
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label="Buscar vehículos"
          placeholder="Buscá por patente, marca o modelo..."
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
        {searchValue ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={handleClearSearch}
            >
              <X aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>

      {result.totalCount === 0 ? (
        <Card>
          <CardContent>
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Car aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Todavía no hay vehículos registrados</EmptyTitle>
                <EmptyDescription>
                  Agregá el primer vehículo del taller para comenzar a registrar
                  su historial de servicios.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Link
                  href="/admin/vehiculos/nuevo"
                  className={buttonVariants({ variant: "default" })}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  <span>Nuevo vehículo</span>
                </Link>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : result.filteredCount === 0 ? (
        <Card>
          <CardContent>
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Sin resultados</EmptyTitle>
                <EmptyDescription>
                  No encontramos vehículos que coincidan con “{result.query}”.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearSearch}
                >
                  Limpiar búsqueda
                </Button>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort("plate")}
                        className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      >
                        <span>Patente</span>
                        <SortIcon
                          field="plate"
                          activeField={result.sort}
                          dir={result.dir}
                        />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort("vehicle")}
                        className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      >
                        <span>Vehículo</span>
                        <SortIcon
                          field="vehicle"
                          activeField={result.sort}
                          dir={result.dir}
                        />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort("last_visit")}
                        className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      >
                        <span>Última visita</span>
                        <SortIcon
                          field="last_visit"
                          activeField={result.sort}
                          dir={result.dir}
                        />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort("last_km")}
                        className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      >
                        <span>Último km</span>
                        <SortIcon
                          field="last_km"
                          activeField={result.sort}
                          dir={result.dir}
                        />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        onClick={() => handleSort("next_service")}
                        className="inline-flex items-center gap-1.5 font-medium hover:underline"
                      >
                        <span>Próximo service</span>
                        <SortIcon
                          field="next_service"
                          activeField={result.sort}
                          dir={result.dir}
                        />
                      </button>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((item) => {
                    const detailHref = `/admin/vehiculos/${encodeURIComponent(item.plate)}`
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Link
                            href={detailHref}
                            className="focus-visible:ring-ring inline-flex rounded-md outline-none focus-visible:ring-2"
                          >
                            <LicensePlateBadge plate={item.plate} size="sm" />
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Link
                            href={detailHref}
                            className="text-foreground focus-visible:ring-ring rounded-sm text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
                          >
                            {formatVehicleTitle(item)}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <span className="text-foreground font-mono text-sm">
                            {item.lastVisitDate
                              ? formatDateAR(item.lastVisitDate)
                              : "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-foreground font-mono text-sm">
                            {item.lastOdometerKm !== null
                              ? formatKmAR(item.lastOdometerKm)
                              : "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <NextServiceCell item={item} />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>

            <CardFooter className="justify-between border-t">
              <p className="text-muted-foreground text-sm">
                Mostrando {startItem}–{endItem} de {result.filteredCount}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasPrevious || isPending}
                  onClick={() =>
                    navigateWithParams({ page: String(result.page - 1) })
                  }
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || isPending}
                  onClick={() =>
                    navigateWithParams({ page: String(result.page + 1) })
                  }
                >
                  Siguiente
                </Button>
              </div>
            </CardFooter>
          </Card>

          <div className="flex flex-col gap-3 md:hidden">
            {result.items.map((item) => {
              const detailHref = `/admin/vehiculos/${encodeURIComponent(item.plate)}`
              return (
                <Card key={item.id} size="sm">
                  <CardContent>
                    <Link
                      href={detailHref}
                      className="flex flex-col gap-3 outline-none"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <LicensePlateBadge plate={item.plate} size="sm" />
                        <NextServiceCell item={item} />
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-foreground text-sm font-semibold">
                          {formatVehicleTitle(item)}
                        </span>
                        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                          <span>
                            Última visita:{" "}
                            <span className="text-foreground font-mono">
                              {item.lastVisitDate
                                ? formatDateAR(item.lastVisitDate)
                                : "—"}
                            </span>
                          </span>
                          <span>
                            Km:{" "}
                            <span className="text-foreground font-mono">
                              {item.lastOdometerKm !== null
                                ? formatKmAR(item.lastOdometerKm)
                                : "—"}
                            </span>
                          </span>
                        </div>
                      </div>
                    </Link>
                  </CardContent>
                </Card>
              )
            })}

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-muted-foreground text-xs">
                Mostrando {startItem}–{endItem} de {result.filteredCount}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasPrevious || isPending}
                  onClick={() =>
                    navigateWithParams({ page: String(result.page - 1) })
                  }
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasNext || isPending}
                  onClick={() =>
                    navigateWithParams({ page: String(result.page + 1) })
                  }
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
