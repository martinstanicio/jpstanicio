"use client"

import { formatPlateDisplay } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Share2 } from "lucide-react"
import { toast } from "sonner"

export type HistoryShareButtonProps = {
  plate: string
  vehicleLabel: string
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to legacy copy fallback.
    }
  }

  if (typeof document === "undefined") {
    return false
  }

  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.className = "sr-only"
  document.body.appendChild(textarea)
  textarea.select()

  try {
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
  }
}

/**
 * Shares the canonical vehicle history URL via Web Share API when available,
 * falling back to clipboard copy with a `"Link copiado"` toast.
 */
export function HistoryShareButton({
  plate,
  vehicleLabel,
}: HistoryShareButtonProps) {
  const displayPlate = formatPlateDisplay(plate)

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `/historial/${plate}`

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: `Historial ${displayPlate} · SP Racing`,
          text: `Historial de servicio: ${vehicleLabel} (${displayPlate})`,
          url: shareUrl,
        })
        return
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return
        }
      }
    }

    const copied = await copyTextToClipboard(shareUrl)
    if (copied) {
      toast.success("Link copiado")
    } else {
      toast.error("No se pudo copiar el link")
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        void handleShare()
      }}
      className="print:hidden"
    >
      <Share2 data-icon="inline-start" aria-hidden="true" />
      <span>Compartir</span>
    </Button>
  )
}
