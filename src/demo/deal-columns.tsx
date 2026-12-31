import { Signal, SignalHigh, SignalLow, SignalMedium, SquareExclamationPoint, type LucideIcon } from 'lucide-react'
import type { Detail, GridColumn } from '../data-grid'
import type { Deal } from './deals'

/** The made-up deals were written on this day, so "late" is always counted from here. */
const TODAY = Date.UTC(2026, 11, 30)
const DAY = 24 * 60 * 60 * 1000

const isClosed = (deal: Deal) => deal.stage === 'Won' || deal.stage === 'Lost'
const daysLeft = (deal: Deal) =>
  deal.expectedClose ? Math.round((Date.parse(`${deal.expectedClose}T00:00:00Z`) - TODAY) / DAY) : 0
const isLate = (deal: Deal) => !isClosed(deal) && daysLeft(deal) < 0
const isWonButNotSigned = (deal: Deal) => deal.stage === 'Won' && !deal.signed

function closeDetail(deal: Deal): Detail | undefined {
  if (deal.signed) return { text: 'Signed', tone: 'success' }
  if (isWonButNotSigned(deal)) return { text: 'Not signed yet', tone: 'warning' }
  if (isClosed(deal) || !deal.expectedClose) return undefined
  const days = Math.abs(daysLeft(deal))
  if (days === 0) return { text: 'today' }
  const words = days === 1 ? '1 day' : `${days} days`
  return isLate(deal) ? { text: `${words} late`, tone: 'error' } : { text: `in ${words}` }
}

/** Bars in front of a priority: the full set in grey, with the ones that count on top. */
function Bars({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden className="relative size-4 shrink-0">
      <Signal className="absolute inset-0 size-4 text-dg-action-field-border-rest" strokeWidth={2.5} />
      <Icon className="absolute inset-0 size-4" strokeWidth={2.5} />
    </span>
  )
}

export const dealColumns: GridColumn<Deal>[] = [
  {
    id: 'id',
    header: 'Deal ID',
    kind: 'text',
    look: 'quiet',
    width: 96,
    keepInView: true,
    orderWords: ['low to high', 'high to low'],
  },
  {
    id: 'deal',
    header: 'Deal',
    kind: 'text',
    look: 'strong',
    width: 246,
    emptyText: 'No name',
    keepInView: true,
    roomy: { width: 380, pairs: ['company', 'id'] },
  },
  { id: 'company', header: 'Company', kind: 'text', width: 206 },
  {
    id: 'contact',
    header: 'Contact',
    kind: 'text',
    width: 180,
    emptyText: 'No contact',
    roomy: { width: 300, pairs: ['email'] },
  },
  { id: 'email', header: 'Email', kind: 'text', width: 240, hidden: true },
  { id: 'owner', header: 'Owner', kind: 'person', width: 154, emptyText: 'No owner', roomy: { width: 160 } },
  {
    id: 'stage',
    header: 'Stage',
    kind: 'choice',
    width: 130,
    roomy: { width: 140 },
    choices: [
      { value: 'New', tone: 'neutral' },
      { value: 'Qualified', tone: 'info' },
      { value: 'Proposal', tone: 'info' },
      { value: 'Negotiation', tone: 'warning' },
      { value: 'Won', tone: 'success' },
      { value: 'Lost', tone: 'error' },
    ],
  },
  {
    id: 'priority',
    header: 'Priority',
    kind: 'choice',
    width: 104,
    roomy: { width: 110 },
    choices: [
      { value: 'Low', icon: <Bars icon={SignalLow} /> },
      { value: 'Medium', icon: <Bars icon={SignalMedium} /> },
      { value: 'High', icon: <Bars icon={SignalHigh} /> },
      {
        value: 'Urgent',
        tone: 'error',
        strong: true,
        icon: <SquareExclamationPoint aria-hidden className="size-4 shrink-0 text-dg-action-destructive-text-rest" />,
      },
    ],
  },
  {
    id: 'amount',
    header: 'Amount',
    kind: 'money',
    currency: 'USD',
    width: 116,
    total: 'sum',
    emptyText: 'No amount',
    roomy: { width: 130, pairs: ['change'] },
  },
  { id: 'winChance', header: 'Win chance', kind: 'progress', width: 108, roomy: { width: 150 } },
  { id: 'change', header: 'Change', kind: 'change', width: 80 },
  { id: 'tags', header: 'Tags', kind: 'tags', width: 200, emptyText: 'No tags', roomy: { width: 270 } },
  {
    id: 'expectedClose',
    header: 'Expected close',
    kind: 'date',
    isLate,
    width: 140,
    emptyText: 'No date',
    roomy: { width: 194, detail: closeDetail },
  },
  {
    id: 'signed',
    header: 'Signed',
    kind: 'yesNo',
    needsAttention: isWonButNotSigned,
    width: 82,
    roomy: { hidden: true },
  },
]
