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

const NO_ANSWERS = {
  contact: null,
  email: null,
  owner: null,
  priority: null,
  amount: null,
  winChance: null,
  change: null,
  tags: [],
  expectedClose: null,
}

/** The awkward ones: very long names, words without spaces, huge numbers and hardly anything filled in. */
export const hardDeals: Deal[] = [
  deals[2]!,
  {
    ...deals[0]!,
    id: 'DL-2001',
    deal: 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft',
    company: 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch Rail & Freight',
    contact: 'Wolfeschlegelsteinhausenbergerdorff Hubert',
    email: 'hubert.wolfeschlegelsteinhausenbergerdorff@a-very-long-company-name.example',
    owner: 'Maximiliana Wolfeschlegel-Montgomery',
  },
  {
    ...deals[1]!,
    id: 'DL-2002',
    amount: 1284000000.55,
    change: 1250.5,
    winChance: 100,
    tags: ['Waiting for the legal department to answer', 'Renewal', 'Key account'],
  },
  { ...deals[3]!, id: 'DL-2003', amount: -98765432.1, change: -100, tags: ['Internationalisation and localisation'] },
  { ...deals[4]!, ...NO_ANSWERS, id: 'DL-2004', deal: 'Only a name', company: '', stage: 'New' },
  { ...deals[4]!, ...NO_ANSWERS, id: 'DL-2005', deal: '', company: 'Only a company', stage: 'New' },
  { ...deals[4]!, ...NO_ANSWERS, id: 'DL-2006', deal: '', company: '', stage: '' },
  {
    ...deals[5]!,
    ...NO_ANSWERS,
    id: 'DL-2007',
    deal: 'An email but no contact',
    email: 'info@brightwell.example',
    change: 4.2,
  },
  {
    ...deals[6]!,
    id: 'DL-2008',
    deal: 'مشروع تحديث أنظمة المستودعات في جميع الفروع الإقليمية',
    company: 'شركة النور للتجارة والخدمات اللوجستية',
    contact: 'ليلى حداد',
  },
  {
    ...deals[7]!,
    id: 'DL-2009',
    deal: '東京都内の全店舗における在庫管理システムの刷新および保守契約の更新',
    company: '港北物流株式会社 東日本営業本部',
  },
  {
    ...deals[8]!,
    id: 'DL-2010',
    amount: 0.5,
    change: -0.1,
    winChance: 1,
    tags: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  },
  { ...deals[9]!, id: 'DL-2011', deal: 'x', company: 'Q', contact: 'Cher', owner: 'Cher', amount: 999999.99 },
]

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
