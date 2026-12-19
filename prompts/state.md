Module type: state.
Generate a React Context, its provider component and its hook, following this structure:

export interface StoreType { ... }
const StoreContext = createContext<StoreType | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }): React.ReactNode { ... }
export function useStore(): StoreType { ... }

Replace the names with those of the public contract. The store type must be exported. The context stays private.
The hook reads the context with `useContext` and throws an Error when it is used outside the provider.
Initialize persisted state with a lazy `useState` initializer. Persist changes in a `useEffect`.
Update state with the functional form of the state setter.
Data parsed from storage is `unknown`. Narrow it with a private type guard function before use.
Start the file by copying every import statement listed under "Imported public contracts", including those that import types.
