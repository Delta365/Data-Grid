import saved from './deals.json'

/** A made-up deal. None of these people or companies exist. */
export type Deal = {
  id: string
  deal: string
  company: string
  contact: string | null
  email: string | null
  owner: string | null
  stage: string
  priority: string | null
  amount: number | null
  winChance: number | null
  change: number | null
  tags: string[]
  /** Written as 2027-01-14. */
  expectedClose: string | null
  signed: boolean
}

export const deals: Deal[] = saved

/** Repeats the 200 deals with new numbers, to test how the grid copes with a lot of rows. */
export function makeManyDeals(count: number): Deal[] {
  let seed = 7
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  return Array.from({ length: count }, (_, index) => {
    const deal = deals[index % deals.length]!
    if (index < deals.length) return deal
    return {
      ...deal,
      id: `DL-${1042 + index}`,
      amount: Math.round(8 + chance() * 1800) * 100,
      change: Math.round(chance() * 500 - 200) / 10,
    }
  })
}
