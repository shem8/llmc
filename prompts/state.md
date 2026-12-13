Module type: state.
Generate a React Context, its provider component and its hook.
Put `export` in front of every name in the public contract. Declare the store type as an `export interface`.
Create the context with `createContext<StoreType | null>(null)` and keep it private to the module.
The hook reads the context with `useContext` and throws an Error when it is used outside the provider.
Initialize persisted state with a lazy `useState` initializer. Persist changes in a `useEffect`.
Update state with the functional form of the state setter.
Data parsed from storage is `unknown`. Narrow it with a private type guard function before use.
