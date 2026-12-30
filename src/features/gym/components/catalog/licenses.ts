interface License {
  label: string
  url: string
}

const LICENSES: Record<string, License> = {
  'CC-BY-SA-4.0': { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es' },
  'CC-BY-SA-3.0': { label: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/deed.es' },
  'CC-BY-4.0': { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.es' },
  'CC0-1.0': { label: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/deed.es' },
  MIT: { label: 'MIT', url: 'https://opensource.org/license/mit' },
}

/** Label and link of an SPDX licence id; unknown ones are shown as they come. */
export function licenseOf(id: string): Partial<License> & { label: string } {
  return LICENSES[id] ?? { label: id }
}
