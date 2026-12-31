# Data Grid

A reusable data grid with the look of [shadcn/ui](https://ui.shadcn.com), in three sizes, light and dark. It is a hobby project and still in progress.

## What works now

These are stages 1 and 2 of 7: the table itself, and how it looks when things are not perfect.

- **Three sizes:** Compact, Standard and Roomy. People can switch, and the grid remembers it.
- **Light and dark:** the same as your app, or fixed to one of the two.
- **Sorting:** click a heading for low to high, again for high to low, and once more to go back. Empty cells always go last.
- **Long tables:** one long scroll or pages. You choose, or you let people choose. Only the rows in view are drawn, so 10,000 rows are no problem.
- **Loading and messages:** grey bars while the rows load, and clear words when there are no rows yet or when they did not load.
- **Long and empty values:** long text is cut off at the end and shows in full when people point at it. A number that does not fit is shortened as a whole, such as $1.28B, and never cut in the middle.
- **Every screen width:** columns share the spare room on a wide screen. On a narrow one the table slides sideways and the main columns stay in view.
- **Tick boxes and totals.**
- **Keyboard and screen readers:** it is a real HTML table, checked with axe.

Still to come: search and filters, arranging and grouping columns, editing, copy and paste, export, and cards on a phone.

## Try it

```bash
npm install
npm run dev
```

## Use it

Copy `src/data-grid` into a React app that has Tailwind CSS 4, and install what it builds on:

```bash
npm install @tanstack/react-table @tanstack/react-virtual radix-ui lucide-react clsx tailwind-merge
```

Load the colours in your main CSS file, after Tailwind:

```css
@import 'tailwindcss';
@import './data-grid/theme.css';
```

Then describe your columns and hand over your rows:

```tsx
import { DataGrid, type GridColumn } from './data-grid'

type Product = { id: string; name: string; price: number | null; inStock: boolean }

// Keep this outside your component, so the grid does not start over on every change.
const columns: GridColumn<Product>[] = [
  { id: 'name', header: 'Name', kind: 'text', look: 'strong', width: 240, keepInView: true },
  { id: 'price', header: 'Price', kind: 'money', currency: 'USD', width: 120, total: 'sum' },
  { id: 'inStock', header: 'In stock', kind: 'yesNo', width: 100 },
]

export function Products({ products }: { products: Product[] }) {
  return <DataGrid name="Products" rowsAreCalled="products" rows={products} columns={columns} rowId={(row) => row.id} />
}
```

### Loading and messages

Tell the grid how the rows are doing with `status`, and it shows the right thing:

```tsx
<DataGrid
  name="Products"
  rowsAreCalled="products"
  rows={products ?? []}
  columns={columns}
  rowId={(row) => row.id}
  status={isLoading ? 'loading' : failed ? 'error' : 'ready'}
  onTryAgain={loadProducts}
  emptyButton={{ label: 'Add product', onClick: addProduct }}
/>
```

Rows you already have stay on screen while new ones load. If that goes wrong, the grid keeps them, says that they may be old, and offers the same "Try again" button. The message stays until a new try works.

### Options for the grid

| Option                 | What it does                                                                         | To start with              |
| ---------------------- | ------------------------------------------------------------------------------------ | -------------------------- |
| `status`               | `'ready'`, `'loading'` or `'error'`                                                  | `'ready'`                  |
| `onTryAgain`           | What the "Try again" button does when the rows did not load or refresh               | No button                  |
| `emptyButton`          | A button for when there are no rows yet                                              | No button                  |
| `messages`             | Your own words, each with a `title` and a `text`: `{ empty, error, refresh }`        | The grid's own words       |
| `startingSize`         | The size people see first                                                            | `'standard'`               |
| `showSizeButton`       | Lets people switch size                                                              | `true`                     |
| `longTables`           | `'scroll'` for one long scroll, or `'pages'`. A phone always scrolls                 | `'scroll'`                 |
| `rowsOnPage`           | How many rows a page has                                                             | `25`                       |
| `rowsOnPageChoices`    | The numbers of rows people can pick from                                             | `[10, 25, 50, 100]`        |
| `showLongTablesChoice` | Lets people choose between one long scroll and pages, in the Size list               | `false`                    |
| `rememberAs`           | Remembers what each person picks in the Size list and at the bottom, under this name | Not remembered             |
| `startingOrder`        | The order people see first                                                           | The order the rows come in |
| `showSortLabel`        | Says in words how the table is sorted                                                | `true`                     |
| `tickBoxes`            | Adds a box to every row                                                              | `false`                    |
| `theme`                | `'app'`, `'light'` or `'dark'`                                                       | `'app'`                    |
| `maxHeight`            | The tallest the grid may get, as any CSS size                                        | `'min(800px, 85dvh)'`      |

With `theme="app"`, the grid is dark when the `<html>` element has the class `dark`, which is how shadcn does it.

### Options for a column

| Option       | What it does                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| `kind`       | What it holds: `text`, `number`, `money`, `change`, `progress`, `date`, `person`, `choice`, `tags` or `yesNo`      |
| `width`      | How wide it starts. Columns grow in proportion when there is room                                                  |
| `value`      | Where the value comes from, if it is not the field with the same name as `id`                                      |
| `sortable`   | Whether people can sort by it. On to start with                                                                    |
| `orderWords` | Other words for the two orders, such as `['Oldest first', 'Newest first']`, when "A to Z" does not suit the column |
| `keepInView` | Keeps it on the left when the table slides. Use it for the first columns                                           |
| `total`      | `'sum'` adds the column up in the row at the bottom                                                                |
| `emptyText`  | What Roomy says when there is no value, such as "No owner"                                                         |
| `hidden`     | Leaves it out of the table                                                                                         |
| `roomy`      | What changes in Roomy: another `width`, the columns that sit under this one (`pairs`), or a second line (`detail`) |

### Colours

Every colour is in `src/data-grid/theme.css`, with its light and dark value on one line.

## Check it

```bash
npm run check
```

This runs everything below, one after the other. Run it before every commit.

- `npm run typecheck` finds code that does not fit together, and names that are never used.
- `npm run unused` finds files, exports and packages that nothing uses.
- `npm test` checks the rules, such as the order of values.
- `npm run test:browser` opens the grid in a real browser and checks measurements, sorting, pages, messages, screen widths and accessibility.
- It also checks that every file is formatted the same way. `npm run format` fixes that.
