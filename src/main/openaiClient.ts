import type { ClientSecretResponse } from '@shared/types'
import {
  buildTranslationSessionBody,
  type TranslationSessionSecretRequest
} from '@shared/sessionConfig'

const CLIENT_SECRET_URL = 'https://api.openai.com/v1/realtime/translations/client_secrets'

export interface CreateClientSecretOptions extends TranslationSessionSecretRequest {
  apiKey: string
}

export async function createTranslationClientSecret(
  opts: CreateClientSecretOptions
): Promise<ClientSecretResponse> {
  if (!opts.apiKey) {
    throw new Error('OPENAI_API_KEY ausente. Configure a chave em Configurações.')
  }
  if (!opts.targetLanguage) {
    throw new Error('Idioma alvo obrigatório.')
  }

  const res = await fetch(CLIENT_SECRET_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(buildTranslationSessionBody(opts))
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`OpenAI retornou ${res.status}: ${text || res.statusText}`)
  }

  const data = (await res.json()) as Record<string, unknown>
  const secret =
    (typeof data.client_secret === 'string' && data.client_secret) ||
    (typeof (data.client_secret as { value?: string })?.value === 'string' &&
      (data.client_secret as { value: string }).value) ||
    (typeof data.value === 'string' && data.value)

  if (!secret) {
    throw new Error('Resposta sem client_secret: ' + JSON.stringify(data))
  }

  const expiresRaw =
    (data.expires_at as number | undefined) ??
    ((data.client_secret as { expires_at?: number })?.expires_at as number | undefined)

  return {
    ...data,
    client_secret: secret,
    expires_at: typeof expiresRaw === 'number' ? expiresRaw : undefined
  }
}
