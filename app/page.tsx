import { CreateForm } from "@/components/create-form";
import { APP_NAME } from "@/lib/config";

// Rendu à chaque visite : CREATE_CODE est lu sur le serveur en service, pas au build.
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-5xl font-extrabold">{APP_NAME}</h1>
        <p className="text-lg">Tes invités scannent, les photos s&apos;affichent en direct.</p>
      </header>
      <CreateForm needsCode={Boolean(process.env.CREATE_CODE)} />
    </main>
  );
}
