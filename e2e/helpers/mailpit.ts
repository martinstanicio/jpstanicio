const DEFAULT_MAILPIT_URL = "http://127.0.0.1:54324"
const OTP_REGEX = /\b(\d{6})\b/

type MailpitAddress = {
  Address?: string
}

type MailpitMessageSummary = {
  ID: string
  To?: MailpitAddress[]
  Created?: string
}

type MailpitMessagesResponse = {
  messages?: MailpitMessageSummary[]
}

type MailpitMessageDetail = {
  ID: string
  Text?: string
  HTML?: string
}

export type GetLatestOtpOptions = {
  excludeIds?: ReadonlySet<string>
  timeoutMs?: number
  pollIntervalMs?: number
}

function getMailpitBaseUrl(): string {
  return (process.env.MAILPIT_URL?.trim() || DEFAULT_MAILPIT_URL).replace(
    /\/$/,
    ""
  )
}

function matchesRecipient(
  message: MailpitMessageSummary,
  normalizedEmail: string
): boolean {
  return (message.To ?? []).some(
    (recipient) => recipient.Address?.trim().toLowerCase() === normalizedEmail
  )
}

async function fetchMessagesForEmail(
  normalizedEmail: string
): Promise<MailpitMessageSummary[]> {
  const response = await fetch(
    `${getMailpitBaseUrl()}/api/v1/messages?limit=50`
  )
  if (!response.ok) {
    throw new Error(`Mailpit messages request failed (${response.status})`)
  }
  const payload = (await response.json()) as MailpitMessagesResponse
  return (payload.messages ?? []).filter((msg) =>
    matchesRecipient(msg, normalizedEmail)
  )
}

function extractOtpFromDetail(detail: MailpitMessageDetail): string | null {
  const textBody = detail.Text?.trim() ?? ""
  if (textBody) {
    const match = OTP_REGEX.exec(textBody)
    if (match?.[1]) {
      return match[1]
    }
  }

  const htmlBody = detail.HTML?.replace(/<[^>]+>/g, " ").trim() ?? ""
  if (htmlBody) {
    const match = OTP_REGEX.exec(htmlBody)
    if (match?.[1]) {
      return match[1]
    }
  }

  return null
}

/**
 * Returns the current set of Mailpit message IDs for `email`, useful to snapshot
 * prior OTP emails before triggering a fresh login request.
 */
export async function getMailpitMessageIdsForEmail(
  email: string
): Promise<Set<string>> {
  const normalizedEmail = email.trim().toLowerCase()
  const messages = await fetchMessagesForEmail(normalizedEmail)
  return new Set(messages.map((msg) => msg.ID))
}

/**
 * Polls the local Mailpit HTTP API and extracts the latest 6-digit OTP token
 * from the Spanish OTP email addressed to `email`.
 */
export async function getLatestOtpForEmail(
  email: string,
  options: GetLatestOtpOptions = {}
): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase()
  const excludeIds = options.excludeIds ?? new Set<string>()
  const timeoutMs = options.timeoutMs ?? 15_000
  const pollIntervalMs = options.pollIntervalMs ?? 250
  const deadline = Date.now() + timeoutMs

  while (Date.now() <= deadline) {
    const messages = await fetchMessagesForEmail(normalizedEmail)
    const candidate = messages.find((msg) => !excludeIds.has(msg.ID))

    if (candidate) {
      const detailResponse = await fetch(
        `${getMailpitBaseUrl()}/api/v1/message/${encodeURIComponent(candidate.ID)}`
      )
      if (detailResponse.ok) {
        const detail = (await detailResponse.json()) as MailpitMessageDetail
        const token = extractOtpFromDetail(detail)
        if (token) {
          return token
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs))
  }

  throw new Error(
    `Timed out waiting for OTP email for "${normalizedEmail}" in Mailpit`
  )
}
