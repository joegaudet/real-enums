# real-enums

Enums that are real classes: a label, an icon, a CSS class or "what comes next" lives on the
value, not in an `if`/`else` ladder in every template that shows it. With adapters that turn
the strings your API sends into enum instances, for Ember (WarpDrive and ember-data) and for
React's data libraries.

**Site, docs and live examples: https://joegaudet.com/real-enums/**

| Package                                                 | For                                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`@real-enums/core`](packages/real-enums)               | The `Enum` class, `@is()`, exhaustive `match`, codecs, `mapFields`, Standard Schema |
| [`@real-enums/warp-drive`](packages/warp-drive)         | WarpDrive schema records and ember-data Models                                      |
| [`@real-enums/tanstack-query`](packages/tanstack-query) | TanStack Query `select`                                                             |
| [`@real-enums/swr`](packages/swr)                       | SWR fetchers                                                                        |
| [`@real-enums/rtk-query`](packages/rtk-query)           | RTK Query `transformResponse` and the serializable check                            |
| [`@real-enums/apollo`](packages/apollo)                 | Apollo Client field policies                                                        |
| [`@real-enums/urql`](packages/urql)                     | urql Graphcache resolvers                                                           |

Runnable apps, one per data layer, are in [`examples/`](examples).

Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).

## With or without Veneer

Veneer is a downstream distribution of Ember. It is optional. real-enums does not depend on
Veneer, and it works the same in a stock Ember app. [Veneer](https://joegaudet.com/veneer/) is
not released yet, so no Veneer package is on npm, RubyGems or PyPI.

### An enum as a query param

Without Veneer (stock Ember), the controller gets the raw string. A getter finds the member:

```ts
// app/controllers/orders.ts
export default class OrdersController extends Controller {
  queryParams = ['state']
  state = ''

  get stateFilter(): OrderState | undefined {
    return OrderState.valueFor(this.state)
  }
}
```

With Veneer, a codec of `@veneer-ts/query-params` reads the member from the URL:

```ts
// app/query-params/orders.ts
import { createCodec, defineQueryParams } from '@veneer-ts/query-params'

const orderState = createCodec(
  raw => OrderState.valueFor(raw),
  (state: OrderState) => state.value,
)
export const ordersParams = defineQueryParams({ state: orderState })

// app/routes/orders.ts
import { routeQueryParams } from '@veneer-ts/query-params'

export default class OrdersRoute extends Route {
  queryParams = routeQueryParams(ordersParams)
}
```

`ordersParams.parse(params).state` is `OrderState.Shipped` for `?state=shipped`. It is
`undefined` for an unknown value. The app needs no controller. A component reads the member with
`queryParamsFor(this.router, ordersParams).values.state`.

### A list of members in a template

Without Veneer (stock Ember):

```handlebars
{{#each (array OrderState.Pending OrderState.Shipped) as |state|}}
  <option value={{state.value}}>{{state.label}}</option>
{{/each}}
```

With Veneer:

```handlebars
{{#each [OrderState.Pending, OrderState.Shipped] as |state|}}
  <option value={{state.value}}>{{state.label}}</option>
{{/each}}
```

The Veneer compiler writes the stock template before Ember compiles it. To go back to stock
Ember, run `npx veneer-literals rollback app`. It writes the stock form into your files.

## License

MIT
