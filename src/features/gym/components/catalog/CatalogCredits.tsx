import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Card } from '@/shared/ui'
import { ExternalLink } from './ExternalLink'
import { LicenseLink } from './LicenseLink'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 font-semibold text-ink">{title}</h3>
      {children}
    </section>
  )
}

export function CatalogCredits() {
  return (
    <div className="flex flex-col gap-4">
      <Link to="/gym/exercises/catalog" className="self-start text-sm text-brand-ink underline">
        ← Catálogo
      </Link>
      <Card title="Créditos del catálogo">
        <div className="flex max-w-prose flex-col gap-5 text-sm text-ink-soft">
          <Section title="Ejercicios">
            <p>
              <ExternalLink href="https://github.com/yupipi93/open-exercises-3d">open-exercises-3d</ExternalLink> (
              <LicenseLink id="CC-BY-SA-4.0" />
              ), a partir de <ExternalLink href="https://wger.de">wger</ExternalLink> (<LicenseLink id="CC-BY-SA-4.0" />
              , <LicenseLink id="CC-BY-SA-3.0" /> y <LicenseLink id="CC0-1.0" />
              ), <ExternalLink href="https://github.com/everkinetic/data">Everkinetic</ExternalLink>, de Greg Priday (
              <LicenseLink id="CC-BY-SA-4.0" />
              ), y{' '}
              <ExternalLink href="https://github.com/hasaneyldrm/exercises-dataset">exercises-dataset</ExternalLink>, ©
              2026 Hasan Emir Yıldırım (<LicenseLink id="MIT" />
              ).
            </p>
            <p className="mt-2">La página de cada ejercicio indica quién escribió sus textos y con qué licencia.</p>
          </Section>
          <Section title="Cuerpo de las ilustraciones">
            <p>
              <ExternalLink href="https://github.com/Z-Anatomy/Models-of-human-anatomy">Z-Anatomy</ExternalLink>, de
              Gauthier Kervyn (<LicenseLink id="CC-BY-SA-4.0" />
              ), y{' '}
              <ExternalLink href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html">BodyParts3D</ExternalLink>
              , © The Database Center for Life Science (<LicenseLink id="CC-BY-4.0" />
              ). Las imágenes las creó gym-week y se usan sin cambios.
            </p>
          </Section>
          <Section title="Cambios y licencia">
            <p>
              Los datos se adaptaron para Aceso: se eligió una parte de los ejercicios y de los textos, los músculos y
              el equipamiento se agruparon en las categorías de Aceso y se cambiaron algunos nombres. El catálogo
              adaptado se comparte con la licencia <LicenseLink id="CC-BY-SA-4.0" />, sin garantías. Los autores
              originales no respaldan a Aceso.
            </p>
          </Section>
          <Section title="Aviso">
            <p>
              El catálogo es información general, no consejo médico. Ante dolor, lesiones o dudas, consulta a un
              profesional de la salud.
            </p>
          </Section>
        </div>
      </Card>
    </div>
  )
}
