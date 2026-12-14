"use client"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { AlertTriangle, RotateCcw } from "lucide-react"
import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <BrandLogo />

        <Card className="w-full">
          <CardHeader>
            <CardTitle>Ocurrió un inconveniente</CardTitle>
            <CardDescription>
              No pudimos cargar esta página en este momento.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Alert variant="destructive">
              <AlertTriangle aria-hidden="true" />
              <AlertTitle>Error temporal</AlertTitle>
              <AlertDescription>
                Intentá nuevamente en unos segundos o volvé al inicio.
              </AlertDescription>
            </Alert>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" onClick={() => reset()}>
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                <span>Reintentar</span>
              </Button>
              <Button
                nativeButton={false}
                variant="outline"
                render={(props) => (
                  <Link {...props} role={undefined} href="/">
                    {props.children}
                  </Link>
                )}
              >
                Volver al inicio
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
