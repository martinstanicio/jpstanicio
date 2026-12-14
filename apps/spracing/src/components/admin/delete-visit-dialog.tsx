"use client"

import { formatDateAR } from "@workspace/core"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"
import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { softDeleteVisitAction } from "@/app/admin/visitas/actions"

export type DeleteVisitDialogProps = {
  visitId: string
  plate: string
  visitDate: string
}

/**
 * Confirmation dialog that soft-deletes a visit via `softDeleteVisitAction`.
 */
export function DeleteVisitDialog({
  visitId,
  plate,
  visitDate,
}: DeleteVisitDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleConfirm() {
    startTransition(async () => {
      const result = await softDeleteVisitAction(visitId, plate)
      if (!result.ok) {
        toast.error(result.error)
        return
      }

      setOpen(false)
      toast.success("Visita eliminada.")
      router.push(`/admin/vehiculos/${encodeURIComponent(plate)}`)
      router.refresh()
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="destructive" type="button">
            <Trash2 data-icon="inline-start" aria-hidden="true" />
            <span>Eliminar</span>
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Eliminar visita del {formatDateAR(visitDate)}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Vas a eliminar esta visita del historial del vehículo y de la
            consulta pública{" "}
            <span className="font-mono">/historial/{plate}</span>. El registro
            quedará archivado de forma segura y no se mostrará en el taller.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Eliminando..." : "Eliminar visita"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
