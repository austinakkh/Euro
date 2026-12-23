import { createContext, useContext } from "react";
import type { IdentitySession } from "../types/identity";

export const IdentityContext = createContext<IdentitySession | null>(null);
export function useIdentity() { return useContext(IdentityContext); }
