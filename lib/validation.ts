import { z } from 'zod'
import { MESSAGE_MAX, NICKNAME_MAX } from './types'

// Control characters, zero-width and bidi-override characters are stripped
// so text can't be visually spoofed or hidden.
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g
const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(ru|com|net|org|io|xyz|top|info|site|online|рф)\b)/i

export function cleanNickname(value: string) {
  return value.normalize('NFC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim()
}

export function cleanMessage(value: string) {
  return value
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export const wishInputSchema = z.object({
  nickname: z
    .string()
    .transform(cleanNickname)
    .pipe(
      z
        .string()
        .min(1, 'Укажи ник')
        .max(NICKNAME_MAX, `Ник — не длиннее ${NICKNAME_MAX} символов`),
    ),
  message: z
    .string()
    .transform(cleanMessage)
    .pipe(
      z
        .string()
        .min(2, 'Пожелание слишком короткое')
        .max(MESSAGE_MAX, `Пожелание — не длиннее ${MESSAGE_MAX} символов`)
        .refine((v) => !URL_LIKE.test(v), 'Ссылки в пожеланиях не публикуются'),
    ),
  // Honeypot: real people never see or fill this field.
  website: z.string().max(0).optional().default(''),
  // Milliseconds the form was open; bots submit instantly.
  elapsed: z.number().int().nonnegative(),
})
