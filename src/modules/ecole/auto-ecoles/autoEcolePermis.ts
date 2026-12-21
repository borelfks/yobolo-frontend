import { Bus, Car, Caravan, Motorbike, Truck, type LucideIcon } from 'lucide-react'
import type { PermisCode } from '@/shared/types'

/** L'icône de chaque permis (maquette, page 34 : moto, voiture, camion, bus, remorque). */
export const ICONES_PERMIS: Record<PermisCode, LucideIcon> = { A: Motorbike, B: Car, C: Truck, D: Bus, E: Caravan }
