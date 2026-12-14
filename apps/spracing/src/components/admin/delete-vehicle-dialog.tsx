"use client"

import { formatPlateDisplay } from "@workspace/core"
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
import { softDeleteVehicleAction } from "@/app/admin/vehiculos/actions"

export type DeleteVehicleDialogProps = {
  vehicleId: string
  plate: string
  vehicleLabel: string
}

/**
 * Confirmation dialog that soft-deletes a vehicle via `softDeleteVehicleAction`.
 */
export function DeleteVehicleDialog({
  vehicleId,
  plate,
  vehicleLabel,
}: DeleteVehicleDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleConfirm() {
    startTransition(async () => {
      const result = await softDeleteVehicleAction(vehicleId, plate)
      if (!result.ok) {
        toast.error(result.error)
        return
      }

      setOpen(false)
      toast.success("Vehículo eliminado del listado.")
      router.push("/admin/vehiculos")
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
            ¿Eliminar vehículo {formatPlateDisplay(plate)}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Vas a eliminar {vehicleLabel} ({formatPlateDisplay(plate)}) del
            panel y de la consulta pública{" "}
            <span className="font-mono">/historial/{plate}</span>. Los datos
            quedarán archivados de forma segura y no se mostrarán en el taller.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Eliminando..." : "Eliminar vehículo"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
