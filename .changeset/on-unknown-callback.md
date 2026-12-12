---
'@real-enums/core': minor
---

Add `setOnUnknown(callback)`: one opt-in callback that every enum calls when a lookup (`valueFor`, `codec().parse`, `mapFields`, `realEnum`) meets a value that is not a member. It gets `{ name, key, operation }` and, as a separate argument, the raw value. What the lookup returns does not change, and with no callback set nothing changes.
