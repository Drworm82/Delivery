export interface RequestUser {
  id: string
  email: string
  name: string
  role: string
  storeId: string | null
  vehicle: string | null
  isAvailable: boolean
  maxWeightKg?: number | null
}
