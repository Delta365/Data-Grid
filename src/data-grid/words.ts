import type { GridWords } from './types'

/** What people read when there are no rows: they did not load, or there are none yet. */
export type MessageKind = 'empty' | 'error'

type MessageWordsOptions = {
  rowsAreCalled: string
  canTryAgain: boolean
  /** The developer's own words. Anything left out uses the words below. */
  own?: Partial<Record<MessageKind, GridWords>>
}

export function messageWords(kind: MessageKind, { rowsAreCalled, canTryAgain, own }: MessageWordsOptions) {
  const words = {
    empty: { title: `No ${rowsAreCalled} yet`, text: `New ${rowsAreCalled} will show up here.` },
    error: {
      title: `The ${rowsAreCalled} did not load`,
      text: `Check your connection, then ${canTryAgain ? 'try again' : 'reload the page'}.`,
    },
  }
  return { ...words[kind], ...own?.[kind] }
}
