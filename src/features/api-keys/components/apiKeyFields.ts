import { z } from 'zod'
import { API_KEY_NAME_MAX_LENGTH } from '../api/apiKeysApi'
import { ALL_SCOPES } from '../model/scopes'

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Ponle un nombre a la clave')
  .max(API_KEY_NAME_MAX_LENGTH, `Usa como máximo ${API_KEY_NAME_MAX_LENGTH} caracteres`)

export const scopesSchema = z.array(z.enum(ALL_SCOPES)).min(1, 'Elige al menos un permiso.')
