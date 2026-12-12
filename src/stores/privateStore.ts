import { createContext, useContext } from 'react';
import { useStore, type StoreApi } from 'zustand';

export type Owner = Readonly<{ namespace: string }>;
export const OwnerContext = createContext<Owner | null>(null);

// An immutable store per mounted owner. Even a late recording callback or
// asynchronous hydration can only update the store that started the work.
export function privateStore<T>(factory: (namespace: string) => StoreApi<T>) {
  const stores = new WeakMap<Owner, StoreApi<T>>();
  function useApi() {
    const owner = useContext(OwnerContext);
    if (!owner) throw new Error('Missing AphaSay owner');
    let api = stores.get(owner);
    if (!api) {
      api = factory(owner.namespace);
      stores.set(owner, api);
    }
    return api;
  }
  function usePrivate(): T;
  function usePrivate<U>(selector: (state: T) => U): U;
  function usePrivate<U>(selector?: (state: T) => U) {
    return useStore<StoreApi<T>, T | U>(
      useApi(), selector ?? ((state: T) => state),
    );
  }
  return Object.assign(usePrivate, { useApi });
}
