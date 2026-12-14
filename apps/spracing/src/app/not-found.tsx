import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { SearchX } from "lucide-react"
import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"

export default function NotFoundPage() {
  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <BrandLogo />

        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Página no encontrada</EmptyTitle>
            <EmptyDescription>
              El contenido que buscás no existe o fue movido. Podés volver al
              inicio para consultar el historial de tu vehículo.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/" className={buttonVariants()}>
              Volver al inicio
            </Link>
          </EmptyContent>
        </Empty>
      </div>
    </main>
  )
}
