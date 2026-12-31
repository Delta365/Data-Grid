import type { GridWords } from './types'

/** There are no rows yet, they did not load, or there are older rows and a refresh failed. */
export type MessageKind = 'empty' | 'error' | 'refresh'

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
    refresh: {
      title: `The ${rowsAreCalled} did not refresh`,
      text: `What you see may be old.${canTryAgain ? '' : ' Reload the page to try again.'}`,
    },
  }
  return { ...words[kind], ...own?.[kind] }
}
