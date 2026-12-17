import { useState } from 'react'
import { useNavigate } from 'react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { showToast } from '../components/toast'
import { PageHeader, SectionTitle, WebScreen } from '../components/web'
import { ATHLETES, CLUB, COACH, COORDINATOR, COVERAGE, TEAM } from '../data'
import { store, useStore } from '../store'

/**
 * Painel da coordenação (no produto, no computador; aqui, no celular para o teste). Cobertura de registros por turma e
 * as avaliações do Sub-11: as que o treinador já fechou podem ser liberadas para as famílias; as que ainda estão com
 * ele não. Família que ainda não autorizou fica esperando a autorização.
 */
export function CoordinationScreen() {
  const navigate = useNavigate()
  const s = useStore()
  const [picked, setPicked] = useState<string[]>([])
  const [confirm, setConfirm] = useState(false)

  const ready = ATHLETES.filter((x) => s.reviews[x.id] === 'aprovada')
  const withCoach = ATHLETES.filter((x) => s.reviews[x.id] === 'rascunho')
  const few = ATHLETES.filter((x) => s.reviews[x.id] === 'poucos-registros')
  const sent = ATHLETES.filter((x) => s.reviews[x.id] === 'liberada' || s.reviews[x.id] === 'aguardando-familia')
  const sel = picked.filter((id) => ready.some((x) => x.id === id))
  const waiting = sel.filter((id) => !s.consent[id])
  const allOn = ready.length > 0 && sel.length === ready.length

  const release = () => {
    store.release(sel)
    setConfirm(false)
    setPicked([])
    showToast(sel.length === 1 ? '1 avaliação liberada' : `${sel.length} avaliações liberadas`, { id: 'liberadas' })
  }

  return (
    <WebScreen url="ginga.app/serra-azul/coordenacao" close={false}>
      <PageHeader over={`${CLUB} · coordenação da base`} title={`Olá, ${COORDINATOR}`} />

      <section className="flex flex-col gap-3">
        <SectionTitle aside="últimas 3 semanas">Atletas com registro</SectionTitle>
        <ul className="flex flex-col gap-3">
          {COVERAGE.map((t) => (
            <li key={t.team} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium">
                  {t.team} <span className="font-normal text-muted-foreground">· {t.coach}</span>
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {t.covered} de {t.athletes}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-foreground" style={{ width: `${(t.covered / t.athletes) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <SectionTitle>Avaliações do semestre · {TEAM}</SectionTitle>
          <p className="text-sm text-muted-foreground">
            {ready.length + sent.length} fechadas pelo treinador {COACH} · {withCoach.length} com ele · {few.length} com poucos registros
          </p>
        </div>

        <div className="flex flex-col gap-1 rounded-2xl border p-2">
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <span className="text-sm font-medium">Prontas para as famílias ({ready.length})</span>
            {ready.length > 0 && (
              <Button variant="link" size="sm" className="px-0" onClick={() => setPicked(allOn ? [] : ready.map((x) => x.id))}>
                {allOn ? 'Desmarcar todas' : 'Marcar todas'}
              </Button>
            )}
          </div>
          {ready.length === 0 && <p className="px-2 pb-2 text-sm text-muted-foreground">Nenhuma esperando liberação.</p>}
          {ready.map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-xl px-2 py-2 active:bg-muted">
              <Checkbox
                checked={sel.includes(x.id)}
                onCheckedChange={(on) => setPicked(on ? [...sel, x.id] : sel.filter((y) => y !== x.id))}
                aria-label={`Marcar ${x.name}`}
              />
              <button
                type="button"
                className="flex min-w-0 flex-1 flex-col text-left"
                onClick={() =>
                  x.id === 'theo-a' ? navigate('/avaliacao/theo-a') : setPicked(sel.includes(x.id) ? sel.filter((y) => y !== x.id) : [...sel, x.id])
                }
              >
                <span className="font-medium">{x.name}</span>
                <span className="text-sm text-muted-foreground">{s.consent[x.id] ? 'Família já autorizou' : 'Família ainda não autorizou'}</span>
              </button>
              {x.id === 'theo-a' && (
                <button type="button" aria-label="Ver avaliação" onClick={() => navigate('/avaliacao/theo-a')} className="p-1 text-muted-foreground">
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                </button>
              )}
            </div>
          ))}
          {ready.length > 0 && (
            <Button size="lg" className="m-1 mt-2" disabled={sel.length === 0} onClick={() => setConfirm(true)}>
              {sel.length ? `Liberar para as famílias (${sel.length})` : 'Liberar para as famílias'}
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border p-4">
          <span className="text-sm font-medium">Com o treinador ({withCoach.length})</span>
          <p className="text-sm text-muted-foreground">{withCoach.map((x) => x.name).join(', ')}</p>
          <Button variant="outline" size="sm" className="self-start" onClick={() => showToast(`Lembrete enviado ao ${COACH}`, { id: 'lembrar' })}>
            Lembrar o treinador
          </Button>
        </div>

        {few.length > 0 && (
          <div className="flex flex-col gap-1 rounded-2xl border p-4">
            <span className="text-sm font-medium">Poucos registros ({few.length})</span>
            <p className="text-sm text-muted-foreground">
              {few.map((x) => x.name).join(' e ')} têm menos de 4 registros no semestre. Combine com o treinador antes de avaliar.
            </p>
          </div>
        )}

        {sent.length > 0 && (
          <div className="flex flex-col gap-1 rounded-2xl border p-4">
            <span className="text-sm font-medium">Liberadas ({sent.length})</span>
            <ul className="flex flex-col gap-1 text-sm">
              {sent.map((x) => (
                <li key={x.id} className="flex justify-between gap-2">
                  <span>{x.name}</span>
                  <span className="text-muted-foreground">
                    {s.reviews[x.id] === 'liberada' ? 'enviada à família' : 'espera a família autorizar'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <Drawer open={confirm} onOpenChange={setConfirm}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-lg">
              Liberar {sel.length === 1 ? '1 avaliação' : `${sel.length} avaliações`}?
            </DrawerTitle>
            <DrawerDescription className="text-pretty">
              {sel.length - waiting.length > 0 &&
                `${sel.length - waiting.length === 1 ? 'Uma vai' : `${sel.length - waiting.length} vão`} agora para o WhatsApp da família. `}
              {waiting.length > 0 &&
                `${waiting.map((id) => ATHLETES.find((x) => x.id === id)!.name).join(' e ')}: a família ainda não autorizou, então a avaliação fica guardada e só sai depois da autorização.`}
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter className="gap-3 pt-6 pb-[max(1rem,var(--safe-bottom))]">
            <Button size="lg" onClick={release}>
              Liberar
            </Button>
            <DrawerClose render={<Button size="lg" variant="outline" />}>Agora não</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </WebScreen>
  )
}
