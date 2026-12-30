import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/renderApp'
import { apiUrl, server } from '@/test/server'
import type { CatalogEntry, CatalogImages, CatalogItem, Exercise } from './api/types'

const images = (id: string): CatalogImages => ({
  thumb_url: `/gym/catalog/${id}/images/1.2.0/thumb.webp`,
  card_url: `/gym/catalog/${id}/images/1.2.0/card.webp`,
  animation_url: `/gym/catalog/${id}/images/1.2.0/animation.webp`,
  still_url: null,
})

const wger = { source: 'wger', author: 'ana (wger.de)', license: 'CC-BY-SA-3.0', url: 'https://wger.de/en/exercise/91/view/' }

const curl: CatalogEntry = {
  id: 'wger-91',
  name: 'Curl con barra',
  name_en: 'Biceps Curls With Barbell',
  muscle_group: 'biceps',
  secondary_muscles: ['forearms'],
  equipment: 'barbell',
  exercise_type: 'isolation',
  images: images('wger-91'),
  linked_exercise: null,
  instructions: '1. Sube la barra.\n2. Baja despacio.',
  machine_name: false,
  machine_instructions: true,
  credits: [
    { covers: ['name'], work: wger, based_on: null },
    {
      covers: ['instructions'],
      work: { source: 'open-exercises-3d', author: 'open-exercises-3d (AI-assisted)', license: 'CC-BY-SA-4.0', url: 'https://github.com/yupipi93/open-exercises-3d' },
      based_on: wger,
    },
  ],
}

const exercise: Exercise = {
  id: 7,
  name: 'Curl viejo',
  muscle_group: 'biceps',
  secondary_muscles: [],
  equipment: 'barbell',
  exercise_type: 'isolation',
  instructions: 'A mi manera',
  image_url: null,
  catalog_id: null,
  catalog_images: null,
  created_at: '2026-10-01T10:00:00Z',
}
const linked: Exercise = { ...exercise, catalog_id: curl.id, catalog_images: curl.images }

const item = (n: number): CatalogItem => ({ ...curl, id: `wger-${n}`, name: `Ejercicio ${n}`, images: images(`wger-${n}`) })

/** Serves `items` honoring limit and offset, recording every query. */
function mockCatalog(items: CatalogItem[]) {
  const queries: Record<string, string>[] = []
  server.use(
    http.get(apiUrl('/gym/catalog'), ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams)
      queries.push(query)
      const offset = Number(query.offset)
      return HttpResponse.json({ items: items.slice(offset, offset + Number(query.limit)), total: items.length })
    }),
  )
  return queries
}

function reduceMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query }))
}

afterEach(() => vi.unstubAllGlobals())

describe('exercise catalog', () => {
  it('is reachable from the exercises and searches, filters and loads more', async () => {
    const queries = mockCatalog(Array.from({ length: 30 }, (_, n) => item(n)))
    server.use(http.get(apiUrl('/gym/exercises'), () => HttpResponse.json([])))
    const { user, router } = renderApp({ route: '/gym/exercises' })
    await user.click(await screen.findByRole('link', { name: 'Catálogo' }))

    expect(await screen.findByText('30 ejercicios')).toBeInTheDocument()
    const grid = screen.getByRole('list', { name: 'Ejercicios del catálogo' })
    expect(within(grid).getAllByRole('listitem')).toHaveLength(24)
    const picture = grid.querySelector('img')
    expect(picture).toHaveAttribute('src', apiUrl(images('wger-0').card_url as string))
    expect(picture).toHaveAttribute('loading', 'lazy')

    await user.click(screen.getByRole('button', { name: 'Cargar más' }))
    await waitFor(() => expect(within(grid).getAllByRole('listitem')).toHaveLength(30))
    expect(queries).toEqual([{ limit: '24', offset: '0' }, { limit: '24', offset: '24' }])
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument()

    queries.length = 0
    await user.type(screen.getByLabelText('Buscar'), 'curl')
    await waitFor(() => expect(queries).toEqual([{ q: 'curl', limit: '24', offset: '0' }]))
    await user.selectOptions(screen.getByLabelText('Músculo'), 'biceps')
    await user.selectOptions(screen.getByLabelText('Equipamiento'), 'barbell')
    await user.selectOptions(screen.getByLabelText('Tipo'), 'isolation')
    await waitFor(() =>
      expect(queries.at(-1)).toEqual({
        q: 'curl', muscle_group: 'biceps', equipment: 'barbell', exercise_type: 'isolation', limit: '24', offset: '0',
      }),
    )
    await waitFor(() => expect(router.state.location.search).toBe('?q=curl&muscle_group=biceps&equipment=barbell&exercise_type=isolation'))
  })

  it('restores the search from the URL when coming back from an exercise', async () => {
    const queries = mockCatalog([curl])
    server.use(http.get(apiUrl('/gym/catalog/wger-91'), () => HttpResponse.json(curl)))
    const { user, router } = renderApp({ route: '/gym/exercises/catalog?q=curl&equipment=barbell&muscle_group=wings' })
    await user.click(await screen.findByRole('link', { name: /Curl con barra/ }))
    await user.click(await screen.findByRole('link', { name: '← Catálogo' }))

    expect(await screen.findByLabelText('Buscar')).toHaveValue('curl')
    expect(screen.getByLabelText('Equipamiento')).toHaveValue('barbell')
    expect(router.state.location.search).toContain('q=curl')
    // An unknown filter value never reaches the backend.
    expect(queries[0]).toEqual({ q: 'curl', equipment: 'barbell', limit: '24', offset: '0' })
  })

  it('shows the empty and error states', async () => {
    mockCatalog([])
    const { unmount } = renderApp({ route: '/gym/exercises/catalog?q=nada' })
    expect(await screen.findByText('No hay ejercicios con esa búsqueda')).toBeInTheDocument()
    unmount()

    server.use(http.get(apiUrl('/gym/catalog'), () => HttpResponse.json({ detail: 'Se cayó' }, { status: 500 })))
    renderApp({ route: '/gym/exercises/catalog' })
    expect(await screen.findByRole('alert')).toHaveTextContent('Se cayó')
  })

  it('shows an exercise and adds it', async () => {
    let entry = curl
    let body: unknown
    server.use(
      http.get(apiUrl('/gym/catalog/wger-91'), () => HttpResponse.json(entry)),
      http.post(apiUrl('/gym/catalog/wger-91/add'), async ({ request }) => {
        body = await request.json()
        entry = { ...curl, linked_exercise: { id: 9, name: curl.name } }
        return HttpResponse.json({ ...linked, id: 9, name: curl.name }, { status: 201 })
      }),
    )
    const { user } = renderApp({ route: '/gym/exercises/catalog/wger-91' })

    expect(await screen.findByRole('heading', { name: 'Curl con barra' })).toBeInTheDocument()
    expect(screen.getByAltText('Animación de Curl con barra')).toHaveAttribute('src', apiUrl(curl.images?.animation_url as string))
    for (const text of ['Bíceps', 'Barra', 'Aislamiento', 'Secundarios: Antebrazos', 'Sube la barra.', 'Baja despacio.']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByText(/con ayuda de IA/)).toBeInTheDocument()
    const credits = screen.getByRole('region', { name: 'Créditos' })
    expect(within(credits).getAllByRole('link', { name: 'ana (wger.de)' })[0]).toHaveAttribute('href', wger.url)
    expect(within(credits).getAllByRole('link', { name: 'CC BY-SA 3.0' })).not.toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Agregar a mis ejercicios' }))
    expect(await screen.findByText(/Ya en tus ejercicios/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver Curl con barra' })).toHaveAttribute('href', '/gym/exercises/9/history')
    expect(body).toEqual({})
  })

  it('asks for another name when it is taken', async () => {
    let entry = curl
    const names: unknown[] = []
    server.use(
      http.get(apiUrl('/gym/catalog/wger-91'), () => HttpResponse.json(entry)),
      http.post(apiUrl('/gym/catalog/wger-91/add'), async ({ request }) => {
        const { name } = (await request.json()) as { name?: string }
        names.push(name)
        if (names.length < 3) return HttpResponse.json({ detail: 'Exercise name already exists' }, { status: 409 })
        entry = { ...curl, linked_exercise: { id: 9, name: name as string } }
        return HttpResponse.json({ ...linked, id: 9, name }, { status: 201 })
      }),
    )
    const { user } = renderApp({ route: '/gym/exercises/catalog/wger-91' })
    await user.click(await screen.findByRole('button', { name: 'Agregar a mis ejercicios' }))

    expect(await screen.findByText(/Ya tienes un ejercicio llamado «Curl con barra»/)).toBeInTheDocument()
    const submit = () => screen.getByRole('button', { name: 'Agregar con este nombre' })
    expect(submit()).toBeDisabled()
    await user.type(screen.getByLabelText('Nombre'), ' 2')
    await user.click(submit())
    expect(await screen.findByText(/llamado «Curl con barra 2»/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nombre'), '3{Enter}')
    expect(await screen.findByRole('link', { name: 'Ver Curl con barra 23' })).toBeInTheDocument()
    expect(names).toEqual([undefined, 'Curl con barra 2', 'Curl con barra 23'])
  })

  it('shows the linked exercise when it turns out to be already added', async () => {
    let entry = curl
    server.use(
      http.get(apiUrl('/gym/catalog/wger-91'), () => HttpResponse.json(entry)),
      http.post(apiUrl('/gym/catalog/wger-91/add'), () => {
        entry = { ...curl, linked_exercise: { id: 7, name: 'Curl viejo' } }
        return HttpResponse.json({ detail: 'already added' }, { status: 409 })
      }),
    )
    const { user } = renderApp({ route: '/gym/exercises/catalog/wger-91' })
    await user.click(await screen.findByRole('button', { name: 'Agregar a mis ejercicios' }))
    expect(await screen.findByRole('link', { name: 'Ver Curl viejo' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
  })

  it('has a credits page with the sources, the licence and a medical notice', async () => {
    renderApp({ route: '/gym/exercises/catalog/credits' })
    expect(await screen.findByRole('link', { name: 'open-exercises-3d' })).toBeInTheDocument()
    for (const name of ['wger', 'Everkinetic', 'exercises-dataset', 'Z-Anatomy', 'BodyParts3D']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    }
    for (const text of [/© The Database Center for Life Science/, /Los datos se adaptaron/, /no consejo médico/]) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })
})

describe('exercise animation', () => {
  const openEntry = (entry: CatalogEntry) => {
    server.use(http.get(apiUrl('/gym/catalog/wger-91'), () => HttpResponse.json(entry)))
    return renderApp({ route: '/gym/exercises/catalog/wger-91' })
  }

  it('can be paused and resumed', async () => {
    const { user } = openEntry(curl)
    await user.click(await screen.findByRole('button', { name: 'Pausar animación' }))
    expect(screen.getByAltText('Ilustración de Curl con barra')).toHaveAttribute('src', apiUrl(curl.images?.card_url as string))
    await user.click(screen.getByRole('button', { name: 'Reproducir animación' }))
    expect(screen.getByAltText('Animación de Curl con barra')).toBeInTheDocument()
  })

  it('waits for the play control with reduced motion', async () => {
    reduceMotion()
    const { user } = openEntry(curl)
    expect(await screen.findByAltText('Ilustración de Curl con barra')).toBeInTheDocument()
    expect(screen.queryByAltText('Animación de Curl con barra')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reproducir animación' }))
    expect(screen.getByAltText('Animación de Curl con barra')).toBeInTheDocument()
  })

  it('falls back to the card image and then to a placeholder', async () => {
    openEntry(curl)
    fireEvent.error(await screen.findByAltText('Animación de Curl con barra'))
    expect(screen.queryByRole('button', { name: /animación$/ })).not.toBeInTheDocument()
    fireEvent.error(screen.getByAltText('Ilustración de Curl con barra'))
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the still picture of exercises without movement and nothing broken without images', async () => {
    const still = '/gym/catalog/wger-91/images/1.2.0/still.webp'
    const { unmount } = openEntry({ ...curl, images: { ...images('wger-91'), animation_url: null, still_url: still } })
    expect(await screen.findByAltText('Ilustración de Curl con barra')).toHaveAttribute('src', apiUrl(still))
    expect(screen.queryByRole('button', { name: /animación$/ })).not.toBeInTheDocument()
    unmount()

    openEntry({ ...curl, images: null })
    expect(await screen.findByRole('heading', { name: 'Curl con barra' })).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
