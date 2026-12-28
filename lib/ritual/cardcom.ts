// Cardcom API v11, for the Daily English Ritual checkout. Server only.
const API = 'https://secure.cardcom.solutions/api/v11/LowProfile'
const PREFIX = 'RITUAL|'

async function post(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${API}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      TerminalNumber: Number(process.env.CARDCOM_TERMINAL),
      ApiName: process.env.CARDCOM_API_NAME,
      ...body,
    }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`cardcom: ${path} failed with ${res.status}`)
  return res.json()
}

export async function createPayment(o: { order: string; name: string; email: string; amount: number; base: string }) {
  const data = await post('Create', {
    Operation: 'ChargeOnly',
    Amount: o.amount,
    ISOCoinId: 1,
    MaxNumOfPayments: 1,
    Language: 'he',
    SuccessRedirectUrl: `${o.base}/daily-ritual/success`,
    FailedRedirectUrl: `${o.base}/daily-ritual?error=payment_failed`,
    // Cardcom also calls the server directly, so a buyer who closes the tab still gets access.
    WebHookUrl: `${o.base}/api/ritual-payment/complete`,
    ReturnValue: PREFIX + o.order,
    Document: {
      DocumentTypeToCreate: 'TaxInvoiceAndReceipt',
      Name: o.name,
      Email: o.email,
      IsSendByEmail: true,
      Language: 'he',
      Products: [{ Description: 'Free & Clear English - Daily English Ritual 2027', UnitCost: o.amount, Quantity: 1 }],
    },
  })
  if (data.ResponseCode !== 0 || !data.Url || !data.LowProfileId) {
    throw new Error(`cardcom: no payment page (${data.ResponseCode} ${data.Description ?? ''})`)
  }
  return { url: data.Url as string, lowProfileId: String(data.LowProfileId).toLowerCase() }
}

// Asks Cardcom what really happened. Nothing from the browser or the webhook body is
// trusted except the payment id. Returns null unless it is a real, approved shekel
// charge on our terminal, for this product.
export async function verifyPayment(lowProfileId: string): Promise<{ order: string; amount: number } | null> {
  const v = await post('GetLpResult', { LowProfileId: lowProfileId })
  const t = v.TranzactionInfo
  const terminal = Number(process.env.CARDCOM_TERMINAL)
  const order = String(v.ReturnValue ?? '')
  const approved =
    v.ResponseCode === 0 &&
    t?.ResponseCode === 0 &&
    String(v.LowProfileId).toLowerCase() === lowProfileId.toLowerCase() &&
    Number(v.TerminalNumber) === terminal &&
    t.CoinId === 1 &&
    t.IsRefund !== true &&
    typeof t.Amount === 'number' &&
    order.startsWith(PREFIX)
  return approved ? { order: order.slice(PREFIX.length), amount: t.Amount } : null
}
