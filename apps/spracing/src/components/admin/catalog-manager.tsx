"use client"

import { type CatalogItemInput, catalogItemSchema } from "@workspace/core"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import {
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Check,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Shapes,
  X,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useId, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import type {
  ArchiveCatalogItemResult,
  CatalogItem,
  CatalogKind,
  CreateCatalogItemResult,
  RenameCatalogItemResult,
  ReorderCatalogItemsResult,
  RestoreCatalogItemResult,
} from "@/lib/catalog"

export type CatalogManagerProps = {
  kind: CatalogKind
  initialItems: CatalogItem[]
  onCreate: (input: CatalogItemInput) => Promise<CreateCatalogItemResult>
  onRename: (
    id: string,
    input: CatalogItemInput
  ) => Promise<RenameCatalogItemResult>
  onReorder: (orderedIds: string[]) => Promise<ReorderCatalogItemsResult>
  onArchive: (id: string) => Promise<ArchiveCatalogItemResult>
  onRestore: (id: string) => Promise<RestoreCatalogItemResult>
}

type CatalogCopy = {
  createHeading: string
  createPlaceholder: string
  createSuccess: string
  renameSuccess: string
  archiveSuccess: string
  restoreSuccess: string
  reorderSuccess: string
  archivedBadge: string
  emptyActiveTitle: string
  emptyActiveDescription: string
  emptyArchivedTitle: string
  emptyArchivedDescription: string
}

const CATALOG_COPY: Record<CatalogKind, CatalogCopy> = {
  categories: {
    createHeading: "Nueva categoría",
    createPlaceholder: "Ej: Tren delantero",
    createSuccess: "Categoría agregada",
    renameSuccess: "Categoría actualizada",
    archiveSuccess: "Categoría archivada",
    restoreSuccess: "Categoría restaurada",
    reorderSuccess: "Orden actualizado",
    archivedBadge: "Archivada",
    emptyActiveTitle: "No hay categorías activas",
    emptyActiveDescription:
      "Agregá una categoría para seleccionarla al registrar trabajos en las visitas.",
    emptyArchivedTitle: "No hay categorías archivadas",
    emptyArchivedDescription:
      "Las categorías que archives aparecerán acá por si querés restaurarlas.",
  },
  makes: {
    createHeading: "Nueva marca",
    createPlaceholder: "Ej: Subaru",
    createSuccess: "Marca agregada",
    renameSuccess: "Marca actualizada",
    archiveSuccess: "Marca archivada",
    restoreSuccess: "Marca restaurada",
    reorderSuccess: "Orden actualizado",
    archivedBadge: "Archivada",
    emptyActiveTitle: "No hay marcas activas",
    emptyActiveDescription:
      "Agregá una marca para seleccionarla al dar de alta vehículos.",
    emptyArchivedTitle: "No hay marcas archivadas",
    emptyArchivedDescription:
      "Las marcas que archives aparecerán acá por si querés restaurarlas.",
  },
}

function sortCatalogItems(items: CatalogItem[]): CatalogItem[] {
  return [...items].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name, "es-AR", { sensitivity: "base" })
  )
}

/**
 * Reusable CRUD + reorder + archive/restore manager for SP Racing catalogs
 * (`work_categories` and `vehicle_makes`).
 */
export function CatalogManager({
  kind,
  initialItems,
  onCreate,
  onRename,
  onReorder,
  onArchive,
  onRestore,
}: CatalogManagerProps) {
  const router = useRouter()
  const createInputId = useId()
  const copy = CATALOG_COPY[kind]

  const [items, setItems] = useState<CatalogItem[]>(initialItems)
  const [prevInitialItems, setPrevInitialItems] =
    useState<CatalogItem[]>(initialItems)
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active")
  const [newName, setNewName] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  if (initialItems !== prevInitialItems) {
    setPrevInitialItems(initialItems)
    setItems(initialItems)
  }

  const activeItems = useMemo(
    () => sortCatalogItems(items.filter((item) => item.archivedAt === null)),
    [items]
  )

  const archivedItems = useMemo(
    () => sortCatalogItems(items.filter((item) => item.archivedAt !== null)),
    [items]
  )

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const parsed = catalogItemSchema.safeParse({ name: newName })
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Ingresá un nombre válido."
      )
      return
    }

    startTransition(async () => {
      const result = await onCreate({ name: parsed.data.name })
      if (!result.ok) {
        setErrorMessage(result.error)
        return
      }

      setItems((prev) => sortCatalogItems([...prev, result.item]))
      setNewName("")
      setActiveTab("active")
      toast.success(copy.createSuccess)
      router.refresh()
    })
  }

  function startEditing(item: CatalogItem) {
    if (item.isLocked) {
      return
    }
    setErrorMessage(null)
    setEditingId(item.id)
    setEditingName(item.name)
  }

  function cancelEditing() {
    setEditingId(null)
    setEditingName("")
  }

  function handleRenameSubmit(
    event: FormEvent<HTMLFormElement>,
    item: CatalogItem
  ) {
    event.preventDefault()
    if (item.isLocked) {
      return
    }

    setErrorMessage(null)
    const parsed = catalogItemSchema.safeParse({ name: editingName })
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Ingresá un nombre válido."
      )
      return
    }

    if (parsed.data.name === item.name) {
      cancelEditing()
      return
    }

    startTransition(async () => {
      const result = await onRename(item.id, { name: parsed.data.name })
      if (!result.ok) {
        setErrorMessage(result.error)
        return
      }

      setItems((prev) =>
        sortCatalogItems(
          prev.map((current) =>
            current.id === item.id ? result.item : current
          )
        )
      )
      cancelEditing()
      toast.success(copy.renameSuccess)
      router.refresh()
    })
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= activeItems.length) {
      return
    }

    setErrorMessage(null)
    const previousItems = items
    const reorderedActive = [...activeItems]
    const [moved] = reorderedActive.splice(index, 1)
    if (!moved) {
      return
    }
    reorderedActive.splice(targetIndex, 0, moved)

    const orderedAll = [...reorderedActive, ...archivedItems]
    const sortOrderById = new Map(
      orderedAll.map((entry, idx) => [entry.id, idx + 1])
    )
    setItems(
      orderedAll.map((entry) => ({
        ...entry,
        sortOrder: sortOrderById.get(entry.id) ?? entry.sortOrder,
      }))
    )

    const orderedIds = orderedAll.map((entry) => entry.id)
    startTransition(async () => {
      const result = await onReorder(orderedIds)
      if (!result.ok) {
        setItems(previousItems)
        setErrorMessage(result.error)
        toast.error(result.error)
        return
      }

      toast.success(copy.reorderSuccess)
      router.refresh()
    })
  }

  function handleArchive(item: CatalogItem) {
    if (item.isLocked) {
      return
    }

    setErrorMessage(null)
    startTransition(async () => {
      const result = await onArchive(item.id)
      if (!result.ok) {
        setErrorMessage(result.error)
        toast.error(result.error)
        return
      }

      if (editingId === item.id) {
        cancelEditing()
      }

      setItems((prev) =>
        prev.map((current) =>
          current.id === item.id
            ? { ...current, archivedAt: result.archivedAt }
            : current
        )
      )
      toast.success(copy.archiveSuccess)
      router.refresh()
    })
  }

  function handleRestore(item: CatalogItem) {
    setErrorMessage(null)
    startTransition(async () => {
      const result = await onRestore(item.id)
      if (!result.ok) {
        setErrorMessage(result.error)
        toast.error(result.error)
        return
      }

      setItems((prev) =>
        prev.map((current) =>
          current.id === item.id ? { ...current, archivedAt: null } : current
        )
      )
      toast.success(copy.restoreSuccess)
      router.refresh()
    })
  }

  const EmptyIcon = kind === "categories" ? Shapes : BadgeCheck

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{copy.createHeading}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Input
              id={createInputId}
              aria-label={copy.createHeading}
              placeholder={copy.createPlaceholder}
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value)
                if (errorMessage) {
                  setErrorMessage(null)
                }
              }}
              maxLength={80}
              disabled={isPending}
              className="flex-1"
            />
            <Button type="submit" disabled={isPending}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              <span>{copy.createHeading}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>No se pudo completar la acción</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(value: unknown) => {
          if (value === "active" || value === "archived") {
            setActiveTab(value)
          }
        }}
      >
        <TabsList>
          <TabsTrigger value="active">
            Activos ({activeItems.length})
          </TabsTrigger>
          <TabsTrigger value="archived">
            Archivados ({archivedItems.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          {activeItems.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <EmptyIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{copy.emptyActiveTitle}</EmptyTitle>
                <EmptyDescription>
                  {copy.emptyActiveDescription}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Card>
              <CardContent>
                <ul className="divide-border divide-y">
                  {activeItems.map((item, index) => {
                    const isEditing = editingId === item.id
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Subir ${item.name}`}
                              disabled={isPending || index === 0}
                              onClick={() => handleMove(index, -1)}
                            >
                              <ArrowUp aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Bajar ${item.name}`}
                              disabled={
                                isPending || index === activeItems.length - 1
                              }
                              onClick={() => handleMove(index, 1)}
                            >
                              <ArrowDown aria-hidden="true" />
                            </Button>
                          </div>

                          {isEditing ? (
                            <form
                              onSubmit={(event) =>
                                handleRenameSubmit(event, item)
                              }
                              className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                            >
                              <Input
                                aria-label={`Nuevo nombre para ${item.name}`}
                                value={editingName}
                                onChange={(event) =>
                                  setEditingName(event.target.value)
                                }
                                maxLength={80}
                                disabled={isPending}
                                className="flex-1 sm:max-w-xs"
                              />
                              <Button
                                type="submit"
                                size="sm"
                                disabled={isPending}
                              >
                                <Check
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                                <span>Guardar</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isPending}
                                onClick={cancelEditing}
                              >
                                <X
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                                <span>Cancelar</span>
                              </Button>
                            </form>
                          ) : (
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="text-foreground text-sm font-medium">
                                {item.name}
                              </span>
                              {item.isLocked ? (
                                <Badge variant="secondary">
                                  <Lock aria-hidden="true" />
                                  <span>Protegida</span>
                                </Badge>
                              ) : null}
                            </div>
                          )}
                        </div>

                        {!isEditing ? (
                          <div className="flex items-center gap-2">
                            {item.isLocked ? (
                              <span className="text-muted-foreground text-xs">
                                No se puede renombrar ni archivar
                              </span>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => startEditing(item)}
                                >
                                  <Pencil
                                    data-icon="inline-start"
                                    aria-hidden="true"
                                  />
                                  <span>Renombrar</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => handleArchive(item)}
                                >
                                  <Archive
                                    data-icon="inline-start"
                                    aria-hidden="true"
                                  />
                                  <span>Archivar</span>
                                </Button>
                              </>
                            )}
                          </div>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="archived">
          {archivedItems.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Archive aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{copy.emptyArchivedTitle}</EmptyTitle>
                <EmptyDescription>
                  {copy.emptyArchivedDescription}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Card>
              <CardContent>
                <ul className="divide-border divide-y">
                  {archivedItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="text-muted-foreground text-sm font-medium">
                          {item.name}
                        </span>
                        <Badge variant="outline">{copy.archivedBadge}</Badge>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleRestore(item)}
                      >
                        <RotateCcw
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
                        <span>Restaurar</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
