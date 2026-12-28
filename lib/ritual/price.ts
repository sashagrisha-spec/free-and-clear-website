// The ONE place for the price: the page, the charge and the receipt all read it from here.
export const LAUNCH_PRICE = 37
export const REGULAR_PRICE = 97
// The launch price includes all of January 1 and ends when January 2 begins in Israel (UTC+2 in winter).
export const PRICE_RISES_AT = '2027-01-02T00:00:00+02:00'

export const isLaunch = (now: Date = new Date()) => now.getTime() < Date.parse(PRICE_RISES_AT)
export const ritualPrice = (now: Date = new Date()) => (isLaunch(now) ? LAUNCH_PRICE : REGULAR_PRICE)
